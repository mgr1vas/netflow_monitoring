# fprobe | Libpcap-Based NetFlow Exporter

## Overview
`fprobe` is a lightweight `libpcap`-based NetFlow exporter daemon that captures packets from a network interface and exports aggregated NetFlow records (such as NetFlow v1, v5, or v7 depending on configuration) over UDP to a collector such as `nfcapd`.

## Key Capabilities
- **Interface Packet Capture:** Listens on a specified network interface (`-i <iface>`) using `libpcap` without requiring router/switch flow export support.
- **UDP Collector Export:** Sends NetFlow datagrams to `<collector_ip>:<port>` (for example `127.0.0.1:9995`).
- **Flow Timeout & Aggregation Controls:** Tunes active/inactive flow expiration and export behavior via command-line parameters and configuration options.

## Typical Lab & Research Role
- Acting as an alternative software NetFlow sensor on a Linux host or VM to export flow telemetry into `nfcapd` for comparison against `softflowd` or synthetic flow generators.
- Generating NetFlow streams from virtual lab interfaces (`vboxnet0`) during normal and anomalous traffic experiments.

## Core Commands
- Export flows from a live interface to a local `nfcapd` collector on UDP port `9995`:
  ```bash
  sudo fprobe -i <IFACE> 127.0.0.1:9995
  ```
  - Run a timed capture in a lab experiment using timeout: `sudo timeout 300 fprobe -i <IFACE> 127.0.0.1:9995`
