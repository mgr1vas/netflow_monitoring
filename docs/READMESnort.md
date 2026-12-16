# Snort | Network Intrusion Detection & Prevention Engine

## Overview
Snort is an open-source network intrusion detection system (NIDS) and intrusion prevention system (IPS) engine that inspects live network traffic or PCAP files against rule definitions, protocol decoders, and preprocessors to generate alerts or drop matching traffic.

## Key Capabilities
- **IDS & IPS Inspection:** Monitors interfaces (`-i <iface>`) or reads offline packet captures (`-r <file.pcap>`) and can run inline (`-Q`) when configured for prevention.
- **Rule-Based Detection:** Evaluates traffic using header fields, protocol options, and content/regex rules defined in configuration/rule files (`-c <config>`).
- **Alert & Packet Logging:** Outputs alerts and logged packets to console (`-A console`), fast/unified logs, or a designated log directory (`-l <dir>`).

## Typical Lab & Research Role
- Generating signature-based alerts and packet logs alongside flow captures during controlled testbed runs (such as scans, floods, or service probes) to compare rule-based detection against flow-based anomaly models.
- Replaying saved PCAP files from the testbed to verify detection coverage across scenarios.

## Core Commands
- Run Snort in packet dump / console alert mode against a PCAP file:
  ```bash
  sudo snort -c /etc/snort/snort.conf -r capture.pcap -A console
  ```
- Run Snort on a live lab interface and write logs to a target directory: `sudo snort -c /etc/snort/snort.conf -i <IFACE> -l /tmp/snort_logs`
- Validate configuration syntax before starting a capture run: `sudo snort -T -c /etc/snort/snort.conf`
