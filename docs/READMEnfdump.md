# nfdump | NetFlow / IPFIX / sFlow Query & Analysis CLI

## Overview
`nfdump` is a command-line flow processing and analysis utility part of the `nfdump` NetFlow toolkit. It reads binary flow files produced by collectors such as `nfcapd` (or converters such as `nfpcapd`), applies flow filters, aggregates records, computes statistics, and exports results to formats such as CSV or JSON.

## Key Capabilities
- **Binary Flow Reading:** Reads rotated binary flow files and directories (`-R`).
- **Filtering & Time Windows:** Filters by IP address, subnet, port, protocol, flow flags, or time ranges (`-t`).
- **Aggregation & Top-N Statistics:** Summarizes flows, packets, and bytes by source/destination IP, port, protocol, or custom aggregation keys (`-s`, `-A`).
- **Export & Enrichment:** Exports flow records to CSV/JSON/custom formats (`-o`) and supports optional enrichment tools in the suite (such as IP anonymization via `nfanon` or geo/Tor lookups where configured).

## Typical Lab & Research Role
- Querying captured normal and attack NetFlow windows to inspect flow counts, packet/byte totals, port distributions, and source/destination behavior.
- Exporting raw flow tables to CSV for downstream preprocessing, feature extraction, and machine learning experiments.

## Core Commands
- Inspect flows in a capture directory:
  ```bash
  nfdump -R /home/user/Desktop/testbed/
  ```
- Top source IPs by flow count: `nfdump -R /home/osboxes/Desktop/thesis/testbed/captures/nf_5min -s srcip/flows -n 20`
- Export flows to CSV: `nfdump -R /home/osboxes/Desktop/thesis/testbed/captures/nf_5min -o csv > /home/osboxes/Desktop/thesis/benchmarks/results/nf_5min_raw.csv`
