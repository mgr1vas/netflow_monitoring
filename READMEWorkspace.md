<img width="929" height="700" alt="εικόνα" src="https://github.com/user-attachments/assets/739ebe31-2f61-4bf2-a1d0-4791276f3076" /># Project Roadmap & Checklist

## Phase 1: Repository & VirtualBox Lab Setup

- [x] **2026-12-09** — Set up VirtualBox Host-Only network (`vboxnet0`) and provision 3 lightweight Alpine Linux VMs plus 1 Metasploitable 2 target VM.
- [x] **2026-12-10** — Configure basic VM networking, verify connectivity across the virtual lab nodes, and align repository documentation (`README.md`, `steps_bash.txt`, tool guides) with thesis scope.
- [x] **2026-12-15** — Organize the local workspace under `/home/osboxes/Desktop/thesis/` (`assets/`, `testbed/datasets/`, `testbed/captures/`, `ml_engine/saved_models/`, `benchmarks/results/`).
- [x] **2026-12-15** — Install `softflowd` and `nfdump` (`nfcapd`, `nfdump`), verify active network interface naming (`ip -br addr`), and configure `nfcapd -w <dir> -t 60 -p 9995 -D`.
- [x] **2026-12-15** — Run a 5-minute (`300`s) baseline normal traffic capture via `softflowd` into `/home/osboxes/Desktop/thesis/testbed/captures/nf_5min` and export records to `/home/osboxes/Desktop/thesis/benchmarks/results/nf_5min_raw.csv`.
- [X] **2026-12-16** — Write and commit dedicated tool reference READMEs on GitHub (`READMEhping3.md`, plus additional flooding/stress, IDS/NSM, and telemetry reference docs) and link them in `docs/`.
---

## Trial and Error

- **Initial Alpine Linux Setup:** Initially provisioned 3 Alpine Linux VMs alongside the Metasploitable 2 target to keep the virtual testbed lightweight and minimal on host resources.
- **Package & Compatibility Issues:** During setup, `apk` was locked to the installation media (`/media/cdrom/apks`), mirror updates failed, and required NetFlow capture/export tools (`softflowd` and `nfdump`) proved incompatible or unavailable in that minimal setup.
- **Migration to Ubuntu Linux:** Transitioned the NetFlow probe/collector environment to Ubuntu Linux, where `softflowd` and `nfdump` installed cleanly from standard repositories (`apt` / `universe`) and captured live baseline flows reliably.

---

## NetFlow Capture Commands

## 1. Check active network interface name (e.g., enp0s3 / enp0s8)
`ip -br addr`

## 2. Start nfcapd collector daemon (60s file rotation on UDP port 9995)
- `mkdir -p /home/osboxes/Desktop/thesis/testbed/captures/nf_5min`
- `nfcapd -w /home/osboxes/Desktop/thesis/testbed/captures/nf_5min -t 60 -p 9995 -D`

## 3. Export NetFlow v9 packets from the interface for 5 minutes (300s)
`sudo timeout 300 softflowd -i <IFACE> -n 127.0.0.1:9995 -v 9 -t maxlife=30`

## 4. Flush, stop nfcapd, inspect flows, and export to CSV
- `sleep 5`
- `pkill nfcapd`
- `nfdump -R /home/osboxes/Desktop/thesis/testbed/captures/nf_5min`
- `nfdump -R /home/osboxes/Desktop/thesis/testbed/captures/nf_5min -o csv > /home/osboxes/Desktop/thesis/nf_5min_raw.csv`
- Added Sanitized Version of nt_5min_raw.csv at -> netflow_monitoring/docs/nf_5min_sample_sanitized.csv
![5-minute NetFlow capture output](screenshots/nfcapd_capture.png)

*Being updated Regularly\**
