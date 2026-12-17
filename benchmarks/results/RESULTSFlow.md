# Network Flow Collection and TCP SYN Traffic Pentesting

## Overview
This experiment is part of a thesis project focused on network-flow monitoring, traffic visualization and anomaly analysis. The objective is to collect and compare normal and controlled TCP SYN traffic from a virtual machine using the nfdump toolset and the custom Flow Observatory dashboard.

Three experimental scenarios were conducted: baseline traffic, TCP SYN test traffic, and a multiple-TCP-SYN scenario. The tests were performed on an authorized virtual-machine environment.

## Experimental Environment
| Parameter | Configuration |
| --- | --- |
| Target | Linux Virtual Machine |
| Target IP address | `192.168.X.X` |
| Network interface | `enp0s3` |
| Capture duration | 300 seconds per run (configured) |
| Flow collector | `nfpcapd` 1.7.6 |
| Flow processing | `nfdump` 1.7.6 |
| Available NetFlow collector | `nfcapd` 1.7.6 |
| Test traffic generator | `hping3` |
| Capture script | `capture.sh` |
| Data directory | `/home/user/Desktop/thesis` Ubuntu Machine |
| Output format | Native flow records and CSV |
| Visualization | Flow Observatory (HTML, CSS, JavaScript) |

## Experimental Scenarios | Kali Linux Virtual Machine
| ID | Scenario | Description |
| --- | --- | --- |
| E01 | Baseline | Ordinary network activity without deliberately generated TCP SYN test traffic. |
| E02 | TCP SYN | Normal traffic combined with controlled TCP SYN test traffic directed at the target VM. |
| E03 | Multiple TCP SYN | Normal traffic combined with multiple TCP SYN test activities, intended to examine a more complex traffic pattern than E02. |
- Baseline Flow

  ![Baseline Flow](../../assets/baseline_flow.png)

  ---

- TCP_SYN Flow

  ![TCP_SYN Flow](../../assets/tcp_syn_dashboard.png)

  ---

- Multiple TCP_SYN Flow

  ![Multiple TCP_SYN Flow](../../assets/multiple_tcp_syn_dashboard.png)

The planned periodic test configuration uses 10-second test windows starting every 30 seconds, with 2 seconds between windows. This corresponds to ten windows over a five-minute capture if the schedule is followed exactly. Actual timing, packet rates, and the number and concurrency of streams in E03 should be recorded from the traffic-generation script or experiment logs rather than inferred from the dataset names.

## Data Collection Procedure
The capture script monitors traffic involving the target IPv4 address, stores native flow records, and exports them to CSV. Run each scenario independently:

```bash
cd /home/user/Desktop/thesis
./capture.sh baseline 300
./capture.sh tcp_syn 300
./capture.sh multiple_tcp_syn 300
```

These are example capture commands. Run the corresponding existing traffic-generation script separately during E02 and E03. The arguments to `capture.sh` label the datasets and do not generate or filter for attack traffic by themselves. Keep ordinary background activity, capture settings and duration as consistent as possible across runs.

## Dataset Structure
Each CSV is designed to contain the following header:

```csv
firstSeen,duration,proto,srcAddr,srcPort,dstAddr,dstPort,packets,bytes,flows
```

| Field | Description |
| --- | --- |
| `firstSeen` | First observed timestamp of the flow, intended to be UTC. |
| `duration` | Flow duration, intended to be in seconds. |
| `proto` | Network protocol. |
| `srcAddr` / `dstAddr` | Source and destination IP addresses. |
| `srcPort` / `dstPort` | Source and destination transport ports, where applicable. |
| `packets` | Number of packets represented by the record. |
| `bytes` | Number of bytes represented by the record. |
| `flows` | Number of flows represented by the record. |

Example output filenames: `baseline_<timestamp>.csv`, `tcp_syn_<timestamp>.csv`, and `multiple_tcp_syn_<timestamp>.csv`. Actual names depend on the arguments and time of execution. Retain the native flow files alongside the CSVs for reproducibility.

## Visualization and Analysis

The CSV datasets can be imported into Flow Observatory using the Data Sources page. The Overview, Flow Explorer and Compare Datasets pages support analysis of:

- Total flows, packets and bytes.
- Traffic rates and temporal variations.
- Protocol distribution and source/destination IP addresses and ports.
- Differences between baseline, TCP SYN and multiple-TCP-SYN scenarios.

Compare E01 with E02, E01 with E03, and E02 with E03 to examine the effect of the controlled traffic on the observed flow statistics.

## Expected Observations and Limitations

TCP SYN test windows may produce changes in TCP flow counts, packet rates, or other traffic characteristics relative to the baseline. Multiple test activities may produce a different or more pronounced pattern, depending on their actual configuration. These are hypotheses, not measured results.

The current ten-column CSV schema does not include TCP flags. Consequently, the dashboard cannot independently confirm whether an individual TCP flow contains SYN packets. Flow aggregation and timeout settings also affect temporal resolution. Validate timestamps, durations, record counts and numeric fields before analysis, and use the traffic-generation logs as ground truth where available.

## Results

The three scenarios have been conducted. Quantitative results are not included here because the captured CSV files and experiment logs have not yet been reviewed for this README. Findings should be added after importing and comparing the datasets in Flow Observatory.
