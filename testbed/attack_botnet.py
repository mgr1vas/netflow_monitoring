# Simple botnet C2 beaconing and slow lateral probe simulator

import random
import socket
import time

# --- Parameters (edit as needed) ---
C2_HOST = "127.0.0.1"
C2_PORT = 8443
INTERVAL = 5.0                      # Seconds between heartbeats
JITTER = 0.2                        # Random +/- delay in seconds
DURATION = 60                       # Total run time in seconds
PAYLOAD = b"BOT01|HEARTBEAT|" + (b"X" * 200)

LATERAL_TARGETS = ["127.0.0.1"]     # Set to [] to disable lateral probes
LATERAL_PORTS = [22, 80, 445, 3389]
LATERAL_EVERY = 5                   # Run 1 probe every N beacons
LOG_FILE = "attack_log.csv"         # Set to "" to disable logging
# -----------------------------------

start_ts = int(time.time())
end_time = time.time() + DURATION
count = 0

print("[*] Bot started -> %s:%d for %ds" % (C2_HOST, C2_PORT, DURATION))

try:
    while time.time() < end_time:
        count += 1

        # Send heartbeat to C2
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(3.0)
        try:
            s.connect((C2_HOST, C2_PORT))
            s.sendall(PAYLOAD)
            s.recv(128)
            print("[+] Beacon #%d -> %s:%d" % (count, C2_HOST, C2_PORT))
        except socket.error as err:
            print("[!] Beacon #%d failed: %s" % (count, err))
        finally:
            s.close()

        # Slow lateral probe every N beacons
        if LATERAL_TARGETS and (count % LATERAL_EVERY == 0):
            ip = random.choice(LATERAL_TARGETS)
            port = random.choice(LATERAL_PORTS)
            p = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            p.settimeout(0.5)
            try:
                p.connect((ip, port))
                print("[+] Probe -> %s:%d (open)" % (ip, port))
            except socket.error:
                print("[+] Probe -> %s:%d (closed)" % (ip, port))
            finally:
                p.close()

        # Wait for next beacon with small jitter
        delay = INTERVAL + random.uniform(-JITTER, JITTER)
        if delay > 0:
            time.sleep(delay)

except KeyboardInterrupt:
    print("\n[!] Stopped by user.")

# Save timestamps for ML ground-truth labeling
if LOG_FILE:
    end_ts = int(time.time())
    with open(LOG_FILE, "a") as f:
        f.write("%d,%d,botnet_beacon,attack_botnet_beacon.py,%s,%d,beacons=%d\n"
                % (start_ts, end_ts, C2_HOST, C2_PORT, count))

print("[*] Done. Total beacons: %d" % count)
