# hping3 | TCP/IP Packet Assembler & Network Testing CLI

## Overview
`hping3` is a command-line packet generator and analyzer for TCP/IP networks. It crafts custom TCP, UDP, ICMP, and raw IP packets, sets arbitrary header flags, ports, TTLs, and payload sizes, and prints detailed response metrics such as flags, sequence numbers, and round-trip time (RTT).

## Key Capabilities
- **Protocol Modes:** Defaults to TCP; supports ICMP mode (`-1` / `--icmp`), UDP mode (`-2` / `--udp`), raw IP mode (`-0` / `--rawip`), and port scan mode (`-8` / `--scan`).
- **TCP Flag & Port Control:** Sets TCP flags such as `-S` (SYN), `-A` (ACK), `-F` (FIN), `-R` (RST), `-P` (PUSH), and `-U` (URG), with configurable destination (`-p`, including `++N` port increment) and source (`-s`, `-k`) ports.
- **Rate & Count Controls:** Limits packet count (`-c <N>`), sets inter-packet delay (`-i <sec>` or `-i u<usec>`), or sends packets rapidly (`--flood`).
- **Path & Firewall Probing:** Supports TTL tuning (`--ttl`), traceroute-style probing (`--traceroute` / `-T`), payload sizing (`-d <bytes>`), and numeric output (`-n`).

## Typical Lab & Research Role
- Generating controlled, timestamped anomalous traffic patterns—such as SYN floods, port sweeps, ICMP/UDP bursts, or custom-flagged probes in an isolated virtual lab (`vboxnet0`) against a target VM.
- Producing distinct NetFlow signatures exported via `softflowd` and collected via `nfcapd` for ground-truth labeling and anomaly detection experiments.

## Core Commands
- Send a bounded TCP SYN probe to a target port without reverse DNS lookups:
  ```bash
  sudo hping3 -n -S -p 80 -c 5 <TARGET_IP>
  ```
- Run a bounded TCP SYN flood test for traffic generation (use -c or timeout to keep runs controlled and reproducible): `sudo timeout 15 hping3 -n -S -p 80 --flood <TARGET_IP>`
- Run a UDP probe against a target port: `sudo hping3 -n -2 -p 53 -c 5 <TARGET_IP>`
- Run an ICMP echo probe with a custom payload size: `sudo hping3 -n -1 -d 64 -c 5 <TARGET_IP>`

## WARNING | Safety & Lab Usage Notes
- Run hping3 only inside an isolated, authorized lab environment (such as a local VirtualBox Host-Only network) targeting systems you control.
