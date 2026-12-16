# SlowHTTPTest | Application-Layer Slow HTTP Testing Tool

## Overview
`SlowHTTPTest` is a command-line HTTP testing utility that simulates slow application-layer client behavior—such as slow request headers (`Slowloris`), slow request bodies (`Slow POST`), and slow response reading (`Slow Read`)—to evaluate how web servers and proxies handle prolonged connections under constrained concurrency.

## Key Capabilities
- **Multiple Slow Attack Modes:** Supports Slowloris (`-c` with slow headers), slow body (`-B`), and slow read (`-R`) testing against HTTP/HTTPS targets.
- **Connection & Rate Controls:** Configures total connections (`-c`), connection rate per second (`-r`), test duration (`-d`), and interval timing (`-i`).
- **Reporting & Metrics:** Outputs test progress and can generate CSV/HTML summary reports (`-g` / `-o`) showing connection states over time.

## Typical Lab & Research Role
- Simulating low-bandwidth, long-duration application-layer DoS/connection-exhaustion patterns against a lab web service (such as on a target VM) to observe how connection duration and byte/packet flow features appear in NetFlow records.
- Contrasting high-packet-rate volumetric floods against slow, persistent connection behavior in anomaly detection experiments.

## Core Commands
- Run a bounded Slowloris-style test against a lab HTTP target for `30` seconds:
  ```bash
  slowhttptest -c 200 -H -i 10 -r 50 -t GET -u http://<TARGET_IP>/ -d 30
  ```
  - Run a bounded Slow Read test against a lab HTTP target: `slowhttptest -c 200 -R -i 10 -r 50 -u http://<TARGET_IP>/ -d 30`
 
## WARNING | Safety & Lab Usage Notes
- Target only lab web services inside an isolated, authorized virtual network (vboxnet0).
