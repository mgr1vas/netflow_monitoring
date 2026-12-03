# Synthetic NetFlow v5 UDP packet generator for isolated SOC and ML benchmarking.
# Supports high-rate ingestion stress testing (GoFlow2 UDP 2055 / nfcapd UDP 9995),
# normal baseline traffic, 4 attack profiles (port_scan, dos_ddos, brute_force, botnet),
# and mixed imbalanced workloads with optional ground-truth CSV export.

import argparse
import csv
import random
import socket
import struct
import sys
import time

# NetFlow v5 constants
NETFLOW_V5_VERSION = 5
MAX_RECORDS_PER_PACKET = 30  # 24 + (30 * 48) = 1464 bytes (< 1472 UDP MTU)
HEADER_FORMAT = "!HHIIIIBBH"
RECORD_FORMAT = "!4s4s4sHHIIIIHHBBBBHHBBH"

# IP protocol numbers
PROTO_ICMP = 1
PROTO_TCP = 6
PROTO_UDP = 17

# TCP flag bitmasks
FLAG_FIN = 0x01
FLAG_SYN = 0x02
FLAG_RST = 0x04
FLAG_PSH = 0x08
FLAG_ACK = 0x10

# Simulated lab IP pools (RFC 1918 and RFC 5737 ranges - safe for isolated labs)
NORMAL_CLIENTS = ["10.10.1." + str(i) for i in range(10, 60)]
INTERNAL_SERVERS = ["10.10.2.10", "10.10.2.20", "10.10.2.30", "10.10.2.53"]
EXTERNAL_SERVICES = ["198.51.100." + str(i) for i in range(10, 40)]

ATTACKER_SCAN_IPS = ["10.10.99.10", "10.10.99.11"]
ATTACKER_DOS_IPS = ["203.0.113." + str(i) for i in range(1, 200)]  # Multi-source DDoS pool
ATTACKER_BRUTE_IPS = ["10.10.99.20", "10.10.99.21"]
BOTNET_HOSTS = ["10.10.1.77", "10.10.1.78", "10.10.1.79"]
BOTNET_C2_SERVERS = ["198.51.100.200", "198.51.100.201"]

TARGET_VICTIM_IP = "10.10.2.10"

_IP_BYTES_CACHE = {}
ZERO_IP = b"\x00\x00\x00\x00"


# Convert IPv4 string to 4-byte packed form with caching for high throughput
def ip_to_bytes(ip_str):
    packed = _IP_BYTES_CACHE.get(ip_str)
    if packed is None:
        packed = socket.inet_aton(ip_str)
        _IP_BYTES_CACHE[ip_str] = packed
    return packed


# Simple container for a single NetFlow record
class FlowSpec:
    def __init__(self, src_addr, dst_addr, src_port, dst_port, proto,
                 packets, octets, tcp_flags, duration_ms, label):
        self.src_addr = src_addr
        self.dst_addr = dst_addr
        self.src_port = src_port
        self.dst_port = dst_port
        self.proto = proto
        self.packets = packets
        self.octets = octets
        self.tcp_flags = tcp_flags
        self.duration_ms = duration_ms
        self.label = label


# Generates FlowSpec records matching normal and malicious NetFlow signatures
class TrafficProfileGenerator:
    def __init__(self, seed=None):
        self.rng = random.Random(seed)
        self._scan_port_cursor = 1
        self._botnet_step = 0

    def generate_normal(self):
        choice = self.rng.random()
        src_ip = self.rng.choice(NORMAL_CLIENTS)

        if choice < 0.55:
            # HTTPS / HTTP browsing
            dst_ip = self.rng.choice(EXTERNAL_SERVICES + INTERNAL_SERVERS[:2])
            dst_port = 443 if self.rng.random() < 0.8 else 80
            packets = self.rng.randint(6, 180)
            octets = packets * self.rng.randint(350, 1250)
            return FlowSpec(
                src_ip,
                dst_ip,
                self.rng.randint(32768, 60999),
                dst_port,
                PROTO_TCP,
                packets,
                octets,
                FLAG_SYN | FLAG_ACK | FLAG_PSH | FLAG_FIN,
                self.rng.randint(120, 15000),
                "normal",
            )

        if choice < 0.80:
            # DNS query
            packets = self.rng.randint(1, 3)
            octets = packets * self.rng.randint(65, 160)
            return FlowSpec(
                src_ip,
                "10.10.2.53",
                self.rng.randint(32768, 60999),
                53,
                PROTO_UDP,
                packets,
                octets,
                0,
                self.rng.randint(5, 80),
                "normal",
            )

        if choice < 0.92:
            # Legitimate SSH / admin session
            packets = self.rng.randint(20, 400)
            octets = packets * self.rng.randint(120, 600)
            return FlowSpec(
                src_ip,
                self.rng.choice(INTERNAL_SERVERS[:3]),
                self.rng.randint(32768, 60999),
                22,
                PROTO_TCP,
                packets,
                octets,
                FLAG_SYN | FLAG_ACK | FLAG_PSH | FLAG_FIN,
                self.rng.randint(5000, 60000),
                "normal",
            )

        # NTP / small background UDP telemetry
        return FlowSpec(
            src_ip,
            self.rng.choice(INTERNAL_SERVERS),
            self.rng.randint(32768, 60999),
            123,
            PROTO_UDP,
            1,
            76,
            0,
            self.rng.randint(2, 20),
            "normal",
        )

    # Vertical TCP SYN sweep: 1 attacker IP -> high unique_dst_ports, tiny SYN packets
    def generate_port_scan(self):
        src_ip = self.rng.choice(ATTACKER_SCAN_IPS)
        dst_port = self._scan_port_cursor
        self._scan_port_cursor = (self._scan_port_cursor % 65535) + 1
        packets = self.rng.randint(1, 2)
        return FlowSpec(
            src_ip,
            TARGET_VICTIM_IP,
            self.rng.randint(40000, 65000),
            dst_port,
            PROTO_TCP,
            packets,
            packets * self.rng.choice([40, 44, 60]),
            FLAG_SYN,
            self.rng.randint(0, 15),
            "port_scan",
        )

    # High-rate SYN or UDP flood targeting a single victim IP and service port
    def generate_dos_ddos(self):
        is_syn_flood = self.rng.random() < 0.7
        src_ip = self.rng.choice(ATTACKER_DOS_IPS)
        if is_syn_flood:
            packets = self.rng.randint(1, 5)
            return FlowSpec(
                src_ip,
                TARGET_VICTIM_IP,
                self.rng.randint(1024, 65535),
                80,
                PROTO_TCP,
                packets,
                packets * 40,
                FLAG_SYN,
                self.rng.randint(0, 5),
                "dos_ddos",
            )

        # UDP volumetric burst
        packets = self.rng.randint(10, 80)
        return FlowSpec(
            src_ip,
            TARGET_VICTIM_IP,
            self.rng.randint(1024, 65535),
            self.rng.choice([53, 80, 443]),
            PROTO_UDP,
            packets,
            packets * self.rng.randint(512, 1400),
            0,
            self.rng.randint(1, 50),
            "dos_ddos",
        )

    # Repeated short, uniform TCP login attempts to SSH (22) or HTTP (80/8080)
    def generate_brute_force(self):
        src_ip = self.rng.choice(ATTACKER_BRUTE_IPS)
        dst_port = self.rng.choice([22, 80, 8080])
        packets = self.rng.randint(4, 9)
        octets = packets * self.rng.randint(70, 150)
        return FlowSpec(
            src_ip,
            TARGET_VICTIM_IP,
            self.rng.randint(35000, 60000),
            dst_port,
            PROTO_TCP,
            packets,
            octets,
            FLAG_SYN | FLAG_ACK | FLAG_PSH | FLAG_RST,
            self.rng.randint(40, 250),
            "brute_force",
        )

    # Periodic low-jitter C2 beaconing + occasional internal lateral reconnaissance
    def generate_botnet(self):
        src_ip = self.rng.choice(BOTNET_HOSTS)
        self._botnet_step += 1

        if self._botnet_step % 15 == 0:
            # Slow lateral SMB/SSH probe across internal subnet
            return FlowSpec(
                src_ip,
                self.rng.choice(NORMAL_CLIENTS),
                self.rng.randint(45000, 65000),
                self.rng.choice([22, 445, 3389]),
                PROTO_TCP,
                2,
                120,
                FLAG_SYN | FLAG_RST,
                self.rng.randint(5, 20),
                "botnet",
            )

        # Low-variance C2 heartbeat beacon
        return FlowSpec(
            src_ip,
            self.rng.choice(BOTNET_C2_SERVERS),
            self.rng.randint(49152, 65535),
            8443,
            PROTO_TCP,
            self.rng.randint(3, 5),
            self.rng.randint(220, 290),
            FLAG_SYN | FLAG_ACK | FLAG_PSH | FLAG_FIN,
            self.rng.randint(95, 115),
            "botnet",
        )

    # Select next flow based on profile and elapsed time
    def next_flow(self, profile, attack_ratio, elapsed_sec):
        if profile == "normal":
            return self.generate_normal()
        if profile == "port_scan":
            return self.generate_port_scan()
        if profile == "dos_ddos":
            return self.generate_dos_ddos()
        if profile == "brute_force":
            return self.generate_brute_force()
        if profile == "botnet":
            return self.generate_botnet()

        # Mixed profile: continuous normal traffic + rotating 30-second attack phases
        if self.rng.random() >= attack_ratio:
            return self.generate_normal()

        phase = int(elapsed_sec // 30) % 4
        if phase == 0:
            return self.generate_port_scan()
        if phase == 1:
            return self.generate_dos_ddos()
        if phase == 2:
            return self.generate_brute_force()
        return self.generate_botnet()


# Pack up to 30 FlowSpec objects into a single NetFlow v5 binary UDP payload
def build_netflow_v5_packet(flows, sys_uptime_ms, unix_secs, unix_nsecs, flow_sequence):
    header = struct.pack(
        HEADER_FORMAT,
        NETFLOW_V5_VERSION,
        len(flows),
        sys_uptime_ms & 0xFFFFFFFF,
        unix_secs & 0xFFFFFFFF,
        unix_nsecs & 0xFFFFFFFF,
        flow_sequence & 0xFFFFFFFF,
        0,  # engine_type
        0,  # engine_id
        0,  # sampling_interval
    )

    records = []
    for flow in flows:
        first_ms = max(0, sys_uptime_ms - flow.duration_ms) & 0xFFFFFFFF
        last_ms = sys_uptime_ms & 0xFFFFFFFF
        records.append(
            struct.pack(
                RECORD_FORMAT,
                ip_to_bytes(flow.src_addr),
                ip_to_bytes(flow.dst_addr),
                ZERO_IP,        # nexthop
                1,              # input SNMP ifIndex
                2,              # output SNMP ifIndex
                flow.packets,
                flow.octets,
                first_ms,
                last_ms,
                flow.src_port,
                flow.dst_port,
                0,              # pad1
                flow.tcp_flags,
                flow.proto,
                0,              # tos
                65001,          # src_as
                65002,          # dst_as
                24,             # src_mask
                24,             # dst_mask
                0,              # pad2
            )
        )

    return header + b"".join(records)


# Main UDP packet sending and pacing loop
def run_generator(args):
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    target = (args.host, args.port)
    gen = TrafficProfileGenerator(seed=args.seed)

    csv_file = None
    csv_writer = None
    if args.export_csv:
        csv_file = open(args.export_csv, "w", newline="", encoding="utf-8")
        csv_writer = csv.writer(csv_file)
        csv_writer.writerow(
            [
                "timestamp",
                "src_addr",
                "dst_addr",
                "src_port",
                "dst_port",
                "proto",
                "packets",
                "bytes",
                "tcp_flags",
                "duration_ms",
                "label",
            ]
        )

    start_mono = time.monotonic()
    end_mono = start_mono + args.duration if args.duration > 0 else float("inf")
    batch_size = min(MAX_RECORDS_PER_PACKET, max(1, args.batch_size))
    packet_interval = batch_size / float(args.rate)

    flow_seq = 0
    total_flows = 0
    total_packets = 0
    label_counts = {}
    next_send_time = start_mono
    last_report_time = start_mono

    print(
        "[*] Sending NetFlow v5 -> %s:%d | profile=%s | rate=%d flows/s | duration=%ds | batch=%d"
        % (args.host, args.port, args.profile, args.rate, args.duration, batch_size)
    )

    try:
        while True:
            now_mono = time.monotonic()
            if now_mono >= end_mono:
                break

            elapsed = now_mono - start_mono
            now_epoch = time.time()
            unix_secs = int(now_epoch)
            unix_nsecs = int((now_epoch - unix_secs) * 1000000000)
            sys_uptime_ms = int(elapsed * 1000) + 60000  # offset to avoid underflow

            batch = []
            for _ in range(batch_size):
                batch.append(gen.next_flow(args.profile, args.attack_ratio, elapsed))

            payload = build_netflow_v5_packet(
                batch, sys_uptime_ms, unix_secs, unix_nsecs, flow_seq
            )
            sock.sendto(payload, target)

            flow_seq = (flow_seq + batch_size) & 0xFFFFFFFF
            total_flows += batch_size
            total_packets += 1

            for flow in batch:
                label_counts[flow.label] = label_counts.get(flow.label, 0) + 1
                if csv_writer is not None:
                    csv_writer.writerow(
                        [
                            unix_secs,
                            flow.src_addr,
                            flow.dst_addr,
                            flow.src_port,
                            flow.dst_port,
                            flow.proto,
                            flow.packets,
                            flow.octets,
                            flow.tcp_flags,
                            flow.duration_ms,
                            flow.label,
                        ]
                    )

            # Pacing loop
            next_send_time += packet_interval
            sleep_for = next_send_time - time.monotonic()
            if sleep_for > 0:
                time.sleep(sleep_for)
            elif sleep_for < -1.0:
                # Re-sync if generator fell behind target rate
                next_send_time = time.monotonic()

            # Periodic status line every 5 seconds
            if now_mono - last_report_time >= 5.0:
                actual_rate = total_flows / max(elapsed, 0.001)
                print(
                    "[+] elapsed=%6.1fs | flows=%10d | udp_pkts=%8d | actual_rate=%9.1f flows/s"
                    % (elapsed, total_flows, total_packets, actual_rate)
                )
                last_report_time = now_mono

    except KeyboardInterrupt:
        print("\n[!] Interrupted by user.")
    finally:
        sock.close()
        if csv_file is not None:
            csv_file.close()

    total_elapsed = max(time.monotonic() - start_mono, 0.001)
    print("\n--- Summary ---")
    print("Duration:     %.2f s" % total_elapsed)
    print("Total Flows:  %d" % total_flows)
    print("UDP Packets:  %d" % total_packets)
    print("Avg Rate:     %.1f flows/s" % (total_flows / total_elapsed))
    print("Label Split:  %s" % str(label_counts))
    if args.export_csv:
        print("Ground Truth: %s" % args.export_csv)


# Parse command-line arguments
def parse_args(argv):
    parser = argparse.ArgumentParser(
        description="Synthetic NetFlow v5 generator for SOC stress-testing and ML datasets."
    )
    parser.add_argument("--host", default="127.0.0.1", help="Collector IP (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=2055, help="Collector UDP port (2055 GoFlow2 / 9995 nfcapd)")
    parser.add_argument(
        "--profile",
        choices=["normal", "port_scan", "dos_ddos", "brute_force", "botnet", "mixed"],
        default="mixed",
        help="Traffic profile to generate (default: mixed)",
    )
    parser.add_argument("--rate", type=int, default=1000, help="Target flows per second (default: 1000)")
    parser.add_argument("--duration", type=int, default=60, help="Duration in seconds; 0 for infinite (default: 60)")
    parser.add_argument("--batch-size", type=int, default=30, help="Flows per UDP packet, 1-30 (default: 30)")
    parser.add_argument(
        "--attack-ratio",
        type=float,
        default=0.10,
        help="Fraction of malicious flows in 'mixed' mode (default: 0.10)",
    )
    parser.add_argument(
        "--export-csv",
        default="",
        help="Optional output path to save ground-truth labeled flows as CSV",
    )
    parser.add_argument("--seed", type=int, default=42, help="Random seed for reproducible runs (default: 42)")
    return parser.parse_args(argv)


if __name__ == "__main__":
    run_generator(parse_args(sys.argv[1:]))