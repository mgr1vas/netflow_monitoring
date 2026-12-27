# Project Roadmap & Checklist

## Phase 1: Repository & VirtualBox Lab Setup

- [x] **09-12-2026** — Set up VirtualBox Host-Only network (`vboxnet0`) and provision 3 lightweight Alpine Linux VMs plus 1 Metasploitable 2 target VM.
- [x] **10-12-2026** — Configure basic VM networking, verify connectivity across the virtual lab nodes, and align repository documentation (`README.md`, `steps_bash.txt`, tool guides) with thesis scope.
- [x] **15-12-2026** — Organize the local workspace under `/home/osboxes/Desktop/thesis/` (`assets/`, `testbed/datasets/`, `testbed/captures/`, `ml_engine/saved_models/`, `benchmarks/results/`).
- [x] **15-12-2026** — Install `softflowd` and `nfdump` (`nfcapd`, `nfdump`), verify active network interface naming (`ip -br addr`), and configure `nfcapd -w <dir> -t 60 -p 9995 -D`.
- [x] **15-12-2026** — Run a 5-minute (300s) baseline normal traffic capture via `softflowd` into `/home/osboxes/Desktop/thesis/testbed/captures/nf_5min` and export records to `/home/osboxes/Desktop/thesis/benchmarks/results/nf_5min_raw.csv`.
- [x] **16-12-2026** — Write and commit dedicated tool reference READMEs on GitHub (`READMEhping3.md`, plus additional flooding/stress, IDS/NSM, and telemetry reference docs) and link them in `docs/`.

## Phase 2: Flow Capture, CSV Datasets & Offline Dashboard

- [x] **Before 25-12-2026** — Configure the updated VirtualBox testbed with Bridged networking and interface `enp0s3`.
- [x] **Before 25-12-2026** — Use `nfpcapd`, `nfcapd` and `nfdump` version 1.7.6 for NetFlow capture and analysis.
- [x] **Before 25-12-2026** — Collect five-minute datasets for baseline, TCP SYN and multiple TCP SYN experiments in the lab environment.
- [x] **Before 25-12-2026** — Export the resulting flow records as CSV and document the experiments.
- [x] **Before 25-12-2026** — Develop a standalone HTML/CSS/JavaScript dashboard for CSV import, flow inspection, filtering and experiment comparison.
- [x] **Before 25-12-2026** — Restructure the dashboard source code for readability and maintenance.

## Phase 3: Central Database & Grafana Integration

- [x] **25-12-2026** — Install ClickHouse Server and Client on the central Linux collector VM (HOST).
- [x] **25-12-2026** — Create the ClickHouse flow storage schema using the `MergeTree` engine.
- [x] **25-12-2026** — Prepare the Python CSV importer with `clickhouse-connect`, map the existing NetFlow columns and associate records with their experiment, exporter and location.
- [x] **25-12-2026** — Import historical CSV datasets and resolve the initial SQL query error.
- [x] **25-12-2026** — Establish SSH access from Windows to the HOST VM and configure local port forwarding to the ClickHouse native TCP port.
- [x] **25-12-2026** — Configure the dedicated ClickHouse account `grafana_reader` with read access to the flow database.
- [x] **25-12-2026** — Connect the Windows Grafana instance to ClickHouse through the SSH tunnel.
- [x] **25-12-2026** — Resolve connection, authentication and Grafana SQL syntax errors.
- [x] **25-12-2026** — Verify the total-packets Stat panel, packet time-series query and Grafana time-filter macro.
- [x] **25-12-2026** — Prepare SQL queries and a proposed layout for further dashboard panels.
- [ ] Complete and verify the remaining panels: total flows, total traffic, traffic over time, protocol distribution, top source IPs and historical experiment comparison.
- [ ] Add dashboard filters for experiment, exporter and location.
- [ ] Verify the final dashboard against the imported CSV datasets.

### Current testbed configuration

| Component | Configuration |
| --- | --- |
| Central collector (HOST) | `192.168.2.12` |
| HOST interface | `enp0s3` |
| HOST Linux user | `osboxes` |
| Monitored test VM | `192.168.2.5` |
| Test traffic VM | `192.168.2.4` |
| ClickHouse native TCP port | `9000` on HOST |
| Grafana host | Windows physical machine |
| Grafana data source | ClickHouse, Native protocol |
| Grafana connection endpoint | `127.0.0.1:19000` via SSH |
| Grafana database user | `grafana_reader` |
| Database name (canonical) | `netflow_monitoring` |
| Flow table | `netflow_monitoring.network_flows` |

> Naming convention (25-12-2026): use `netflow_monitoring` in all new repository documentation, Python scripts, SQL queries and Grafana configurations. This naming update does not itself rename an existing ClickHouse database; verify the deployed name before running the examples below.

### ClickHouse data model

| Field | Type | Purpose |
| --- | --- | --- |
| `first_seen` | `DateTime64(3, 'UTC')` | Flow start timestamp |
| `duration` | `Float64` | Flow duration in seconds |
| `protocol` | `LowCardinality(String)` | Network protocol |
| `src_ip`, `dst_ip` | `IPv4` | Source and destination IP addresses |
| `src_port`, `dst_port` | `Nullable(UInt16)` | Source and destination ports |
| `packets`, `bytes`, `flows` | `UInt64` | Flow counters |
| `experiment` | `LowCardinality(String)` | Historical experiment label |
| `exporter_id` | `LowCardinality(String)` | Monitoring machine identity |
| `location` | `LowCardinality(String)` | Configured collection location |
| `ingested_at` | `DateTime64(3, 'UTC')` | Database ingestion timestamp |

Storage engine: `MergeTree()`  
Sorting key: `(first_seen, exporter_id)`
