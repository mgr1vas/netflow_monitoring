> **Academic Thesis Notice**  
> This repository contains the implementation and benchmarking suite of an undergraduate thesis by **Marios Grivas**, conducted under the supervision of **Christos Gogos** at University of Ioannina, dept Informatics & Telecommunications..
Project Overview
This thesis focuses on upgrading a university network flow monitoring pipeline from a file-based prototype to a real-time, database-backed Security Operations Center (SOC) architecture, followed by a comprehensive Before vs. After stress test.
Legacy Prototype (Before): `Router / softflowd` → `nfcapd` (UDP 9995, 5-min rotation) → `nfdump` + Python HTTP JSON bridge (`flow_bridge.py`) → `Grafana` (Infinity Plugin).
Modern Prototype (After): `Router / softflowd / NFStream` → `GoFlow2` (UDP 2055 / 6343) → `ClickHouse` (`flows_db.flows`, columnar OLAP storage) → `Grafana` (ClickHouse Data Source & SOC Dashboards).
---
![Project Preview](assets/uoi_logo.jpg)

# NetFlow Anomaly Detection with Machine Learning & SOC Dashboard Upgrade

> **Undergraduate Thesis**  
> **Title (EN):** Anomaly Detection in NetFlow Network Traffic Using Machine Learning  
> **Title (GR):** Εντοπισμός ανώμαλης δικτυακής συμπεριφοράς σε ροές NetFlow με μηχανική μάθηση  
> **Author:** Marios Grivas  
> **Supervisor:** Christos Gogos

![SOC Dashboard and Architecture Preview](docs/soc_dashboard_preview.png)

## Overview

This undergraduate thesis project designs and implements an automated anomaly detection mechanism for NetFlow traffic using Machine Learning algorithms—with a primary focus on **false positive reduction**—alongside an upgraded real-time Security Operations Center (SOC) monitoring dashboard.

To evaluate detection performance objectively, the repository also provides an isolated attack simulation testbed that generates both normal baseline traffic and malicious synthetic/live NetFlow workloads (**port scanning**, **DoS/DDoS**, **brute-force**, and **botnet-like traffic**). Detection quality is measured using **Precision**, **Recall**, **False Positive Rate (FPR)**, **F1-Score**, and **PR-AUC**, complemented by Before vs. After system stress benchmarks comparing the legacy `nfcapd + nfdump` setup against the modern `GoFlow2 + ClickHouse + Grafana + ML` pipeline.

## Core Components

- **Legacy Prototype (`legacy_prototype/`):** Baseline monitoring setup (`nfcapd`, `nfdump`, Python HTTP JSON bridge, and Grafana Infinity dashboard).
- **Modern SOC Stack (`modern_prototype/`):** Real-time pipeline (`GoFlow2` collector, `ClickHouse` columnar OLAP storage with `flows_db.flows` and `flows_db.ml_alerts`, `Grafana` auto-provisioned SOC dashboards, and the real-time ML inference service).
- **Machine Learning Engine (`ml_engine/`):** Windowed NetFlow feature extraction, unsupervised and supervised anomaly detection models, dedicated false-positive reduction techniques (threshold optimization, temporal sliding-window persistence, ensemble voting, whitelisting), and metric evaluation.
- **Isolated Simulation Testbed (`testbed/`):** Isolated Docker network (`internal: true`) generating labeled normal baseline traffic and four attack categories (port scanning, DoS/DDoS, brute-force, and botnet-like C2 beaconing).
- **Benchmarks & Results (`benchmarks/`):** Load tests, system resource monitoring scripts, structured CSV templates, and plotting scripts for thesis figures.

## Repository Structure

```text
netflow_ml_anomaly_soc/
├── README.md
├── .gitignore
├── .env.example
├── legacy_prototype/
│   ├── start_collector.sh
│   ├── flow_bridge.py
│   └── grafana/
│       └── grafana_infinity_dashboard.json
├── modern_prototype/
│   ├── docker-compose.yml
│   ├── clickhouse/
│   │   ├── clickhouse_init.sql
│   │   └── clickhouse_soc_queries.sql
│   └── grafana/
│       ├── provisioning/
│       │   ├── datasources/
│       │   │   └── grafana_clickhouse_datasource.yml
│       │   └── dashboards/
│       │       └── grafana_dashboards_config.yml
│       └── dashboards/
│           └── grafana_soc_overview.json
├── ml_engine/
│   ├── requirements.txt
│   ├── feature_extractor.py
│   ├── train_models.py
│   ├── fp_reduction.py
│   ├── realtime_detector.py
│   ├── evaluate_models.py
│   └── saved_models/
│       └── .gitkeep
├── testbed/
│   ├── docker-compose.testbed.yml
│   ├── normal_traffic_gen.py
│   ├── synthetic_netflow.py
│   ├── replay_flows.sh
│   ├── attack_port_scan.sh
│   ├── attack_dos.sh
│   ├── attack_bruteforce.sh
│   ├── attack_botnet_beacon.py
│   ├── label_flows.py
│   └── datasets/
│       └── .gitkeep
├── benchmarks/
│   ├── load_tests/
│   │   ├── test_legacy_api.sh
│   │   └── test_clickhouse.sh
│   ├── monitoring/
│   │   └── collect_metrics.sh
│   └── results/
│       ├── benchmark_ingestion_metrics.csv
│       ├── benchmark_query_latency.csv
│       ├── benchmark_system_resources.csv
│       ├── benchmark_storage_footprint.csv
│       ├── benchmark_ml_evaluation.csv
│       └── plot_results.py
└── docs/
    └── .gitkeep
```
