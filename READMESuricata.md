# Suricata | Network IDS / IPS / NSM Engine

## Overview
Suricata is an open-source network threat detection engine developed by the Open Information Security Foundation (OISF) supporting Intrusion Detection System (IDS), Intrusion Prevention System (IPS), and Network Security Monitoring (NSM) workflows. It inspects live network traffic or PCAP files using multi-threaded processing, signature rulesets, protocol parsers, and JSON event logging (EVE).

## Key Capabilities
- **IDS & IPS Modes:** Passively alerts on matching signatures in IDS mode or inline packet inspection/blocking via `NFQUEUE` in IPS mode.
- **Protocol Parsing & Logging:** Generates structured JSON logs for network transactions (HTTP, DNS, TLS, SSH, SMB, etc.) and alert events.
- **File Extraction & PCAP Capture:** Supports file extraction/hashing and full or conditional PCAP capture.
- **Multi-Threading:** Scales packet inspection across CPU cores.

## Typical Lab & Research Role
- Generating ground-truth signature alerts and protocol metadata alongside flow telemetry for comparative detection or anomaly validation in isolated testbeds.
- Inspecting captured PCAPs or live testbed interfaces (`af-packet`) during attack/normal traffic experiments.

## Core Files & Commands
- Main configuration file: `/etc/suricata/suricata.yaml`
- Custom rules file: `/etc/suricata/rules/local.rules` (path varies by distribution/installation)
- Run against a PCAP file:
  ```bash
  suricata -c /etc/suricata/suricata.yaml -r capture.pcap -l /tmp/suricata_out
  ```
- Run live on a network interface: `suricata -c /etc/suricata/suricata.yaml --af-packet=eth0 -l /tmp/suricata_out`
