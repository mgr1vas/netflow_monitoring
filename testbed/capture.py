import csv
import os
import subprocess
import sys
from datetime import datetime, timezone

os.environ["TZ"] = "UTC"
os.environ["LC_ALL"] = "C"

BASE_DIR = "/home/user/Desktop/thesis"
TARGET_IP = "192.168.X.X"
IFACE = "enp0s3"

prefix = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else "baseline"
duration = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else "300"

stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
run_name = prefix + "_" + stamp
raw_dir = os.path.join(BASE_DIR, run_name)
csv_path = os.path.join(BASE_DIR, run_name + ".csv")

os.makedirs(raw_dir, exist_ok=True)

print("Capturing network flows...")

capture_cmd = [
    "sudo",
    "timeout",
    "-s",
    "INT",
    str(duration),
    "nfpcapd",
    "-i",
    IFACE,
    "-w",
    raw_dir,
    "-t",
    "60",
    "-e",
    "5,5",
    "ip and host " + TARGET_IP,
]

try:
    cap_proc = subprocess.run(capture_cmd, check=False)
except OSError as exc:
    print("Failed to run nfpcapd:", exc, file=sys.stderr)
    sys.exit(1)

if cap_proc.returncode not in (0, 124):
    sys.exit(cap_proc.returncode)

print("Converting to CSV...")

nfdump_cmd = [
    "sudo",
    "nfdump",
    "-R",
    raw_dir,
    "-q",
    "-N",
    "-o",
    "fmt:%ts,%tsr,%ter,%pr,%sa,%sp,%da,%dp,%pkt,%byt,%fl",
    "ip " + TARGET_IP,
]

try:
    dump_proc = subprocess.run(
        nfdump_cmd,
        capture_output=True,
        text=True,
        check=True,
    )
except OSError as exc:
    print("Failed to run nfdump:", exc, file=sys.stderr)
    sys.exit(1)
except subprocess.CalledProcessError as exc:
    if exc.stderr:
        print(exc.stderr.strip(), file=sys.stderr)
    sys.exit(exc.returncode)

headers = [
    "firstSeen",
    "duration",
    "proto",
    "srcAddr",
    "srcPort",
    "dstAddr",
    "dstPort",
    "packets",
    "bytes",
    "flows",
]

rows = []
for line in dump_proc.stdout.splitlines():
    parts = [col.strip() for col in line.split(",")]
    if len(parts) != 11:
        continue

    ts_val = parts[0].replace(" ", "T", 1) + "Z"
    try:
        ts_start = float(parts[1])
        ts_end = float(parts[2])
        dur_str = "%.3f" % (ts_end - ts_start)
    except ValueError:
        dur_str = "0.000"

    rows.append([
        ts_val,
        dur_str,
        parts[3],
        parts[4],
        parts[5],
        parts[6],
        parts[7],
        parts[8],
        parts[9],
        parts[10],
    ])

with open(csv_path, "w", newline="", encoding="utf-8") as out_file:
    writer = csv.writer(out_file)
    writer.writerow(headers)
    writer.writerows(rows)

print("CSV saved:", csv_path)
print("Flow records:", len(rows))
