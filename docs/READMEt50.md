# t50 | Multi-Protocol Network Stress & Packet Generator

## Overview
`t50` is a command-line network stress testing and packet generation tool capable of crafting and sending packets across multiple protocols (including TCP, UDP, and ICMP) to evaluate network stack behavior, firewall/IDS load handling, and high-rate traffic patterns.

## Key Capabilities
- **Multi-Protocol Packet Generation:** Supports protocol-specific stress modes such as TCP, UDP, and ICMP traffic generation.
- **High-Rate Stress Testing:** Designed to stress target hosts, network paths, and monitoring sensors with sustained or bursty packet streams.
- **CLI Parameter Control:** Configures target IP/subnet, protocol options, and flood/rate behavior directly from the command line.

## Typical Lab & Research Role
- Generating high-volume anomalous packet/flow bursts in an isolated virtual testbed to test NetFlow exporter/collector ingestion (`softflowd` / `nfcapd`), drop/latency benchmarks, and anomaly detection sensitivity.
- Providing an alternative stress-traffic generator alongside `hping3` during controlled attack simulation windows.

## Core Commands
- Inspect `t50` usage and supported protocol flags:
  ```bash
  t50 --help
  ```
  - Run a bounded test against a lab target IP using timeout (verify exact protocol flags for your installed t50 version): `sudo timeout 15 t50 <TARGET_IP> --flood`
 
  ## WARNING | Safety & Lab Usage Notes
  - Always run t50 strictly inside an isolated, authorized testbed (vboxnet0) targeting lab VMs you control—never against external or production networks.
