# Project Roadmap & Checklist

## Phase 1: Repository & VirtualBox Lab Setup

- [x] **2026-12-09** — Set up VirtualBox Host-Only network (`vboxnet0`) and provision 3 lightweight Alpine Linux VMs plus 1 Metasploitable 2 target VM.
- [x] **2026-12-10** — Configure basic VM networking, verify connectivity across the virtual lab nodes, and align repository documentation (`README.md`, `steps_bash.txt`, tool guides) with thesis scope.
- [x] **2026-12-15** — Organize the local workspace under `/home/osboxes/Desktop/thesis/` (`assets/`, `testbed/datasets/`, `testbed/captures/`, `ml_engine/saved_models/`, `benchmarks/results/`).
- [x] **2026-12-15** — Install `softflowd` and `nfdump` (`nfcapd`, `nfdump`), verify active network interface naming (`ip -br addr`), and configure `nfcapd -w <dir> -t 60 -p 9995 -D`.
- [x] **2026-12-15** — Run a 5-minute (`300`s) baseline normal traffic capture via `softflowd` into `/home/osboxes/Desktop/thesis/testbed/captures/nf_5min` and export records to `/home/osboxes/Desktop/thesis/benchmarks/results/nf_5min_raw.csv`.
- [ ] **2026-12-17** — Finalize static IP assignments on the Host-Only subnet (`vboxnet0`), enable Promiscuous Mode where needed for packet/flow tapping, and verify end-to-end `ping`/SSH reachability between host and VMs.

---

## Trial and Error

- **Initial Alpine Linux Setup:** Initially provisioned 3 Alpine Linux VMs alongside the Metasploitable 2 target to keep the virtual testbed lightweight and minimal on host resources.
- **Package & Compatibility Issues:** During setup, `apk` was locked to the installation media (`/media/cdrom/apks`), mirror updates failed, and required NetFlow capture/export tools (`softflowd` and `nfdump`) proved incompatible or unavailable in that minimal setup.
- **Migration to Ubuntu Linux:** Transitioned the NetFlow probe/collector environment to Ubuntu Linux, where `softflowd` and `nfdump` installed cleanly from standard repositories (`apt` / `universe`) and captured live baseline flows reliably.

---

*Being updated daily\**
