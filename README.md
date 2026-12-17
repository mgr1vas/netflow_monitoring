# Detecting Anomalous Network Behavior in NetFlow Streams Using Machine Learning

![University of Ioannina](assets/uoi_logo.jpg)

> **Academic Thesis Notice**  
> **Title (EN):** Detecting Anomalous Network Behavior in NetFlow Streams Using Machine Learning  
> **Title (GR):** Εντοπισμός ανώμαλης δικτυακής συμπεριφοράς σε ροές NetFlow με μηχανική μάθηση  
> **Author:** Marios Grivas  
> **Supervisor:** Christos Gogos  
> **Institution:** Department of Informatics and Telecommunications, University of Ioannina

## Project Overview

This repository contains the implementation, attack simulation testbed, and evaluation suite for an undergraduate thesis focused on designing and developing an automated anomaly detection mechanism for NetFlow traffic using Machine Learning algorithms with a primary emphasis on **reducing false positives**, alongside the upgrade of the supervisory monitoring dashboard.

In parallel, the project establishes a controlled, isolated attack simulation environment (**testbed**) capable of generating both normal baseline traffic and malicious synthetic/live NetFlow workloads:

- **Port Scanning** (vertical/horizontal TCP & UDP scans)
- **DoS / DDoS** (paced TCP SYN, UDP volumetric, spoofed multi-source, and L7 HTTP floods)
- **Brute-Force** (repeated short login attempts)
- **Botnet-like Traffic** (periodic low-jitter C2 beaconing and slow lateral reconnaissance)

Detection performance is evaluated objectively using measurable classification metrics (**Precision**, **Recall**, and **False Positive Rate**), complemented by network monitoring and stress-testing benchmarks.

## Core Components

- **Simulation Testbed (`testbed/`):** Scripts for generating synthetic NetFlow v5 traffic, live normal baseline traffic, and controlled attack scenarios with timestamped ground-truth logging (`attack_log.csv`) for labeling captured flows.
- **Benchmarks & Monitoring (`benchmarks/`):** Scripts and structured CSV templates for recording system resource usage, ingestion metrics, query latency, storage footprint, and ML model evaluation results.
- **ML Detection & Dashboard Upgrade *(Work in Progress)*:** Windowed NetFlow feature extraction, anomaly detection models, false-positive reduction mechanisms (threshold tuning, temporal persistence, whitelisting), and integration with the upgraded monitoring dashboard.
- **Tool Guides & References:** Standalone documentation covering traffic generation, scanning, and benchmarking workflows.

## Repository Structure (Being Updated Regularly)

```
netflow_monitoring/
├── assets/                       # Logos, diagrams, and visual assets
├── benchmarks/                   # Monitoring scripts, CSV results, and plotting utilities
├── screenshots/                  # Dashboard and experiment screenshots
├── testbed/                      # Synthetic NetFlow generator and attack simulation scripts
├── README.md                     # Project overview and thesis documentation
├── READMEByob.md                 # BYOB (Build Your Own Botnet) C2 framework reference
├── READMECommands.md             # Command-line workflow cheatsheet
├── READMENikto.md                # Nikto web scanning reference
├── READMENmap.md                 # Nmap port scanning reference
├── READMESuricata.md             # Suricata IDS/IPS/NSM engine reference
├── READMEWorkspace.md            # Project roadmap, checklist, and trial & error log
├── README_BENCHMARK_TESTING.md   # Stress testing and NetFlow benchmarking guide
├── READMEnfdump.md               # nfdump and nfcapd NetFlow toolkit reference
└── READMENfstream.md             # nfstream Python traffic analysis reference
```
