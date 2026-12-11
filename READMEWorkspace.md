# Project Roadmap & Checklist

## Phase 1: Repository & VirtualBox Lab Setup

- [x] **2026-12-09** — Set up VirtualBox Host-Only network (`vboxnet0`) and provision 3 lightweight Alpine Linux VMs plus 1 Metasploitable 2 target VM.
- [x] **2026-12-10** — Configure basic VM networking, verify connectivity across the virtual lab nodes, and align repository documentation (`README.md`, `steps_bash.txt`, tool guides) with thesis scope.
- [ ] **2026-12-13** — Assign static IP addresses on the Host-Only subnet, enable Promiscuous Mode where needed for packet/flow tapping, and verify `ping`/SSH reachability between host and VMs.
- [ ] **2026-12-15** — Install required packages on Alpine nodes (`python3`, `nmap`, `hping3`, `tcpdump`, `softflowd` as needed per node role) and test live `softflowd` NetFlow export to the collector.

## Being updated daily*
