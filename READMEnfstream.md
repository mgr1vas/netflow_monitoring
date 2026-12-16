# nfcapd | NetFlow / IPFIX Collector Daemon

## Overview
`nfcapd` is the background collector daemon in the `nfdump` suite. It listens on a UDP port to receive exported flow datagrams (NetFlow v1/v5/v7/v9 and IPFIX) from routers, switches, or software flow exporters (such as `softflowd`) and writes time-rotated binary flow files to disk.

## Key Capabilities
- **UDP Flow Ingestion:** Listens on a configured port (`-p`) for incoming NetFlow/IPFIX exports.
- **Periodic File Rotation:** Rotates binary capture files on a fixed interval (`-t`, in seconds) so collection can be segmented into time windows.
- **Daemon Execution:** Runs in the background (`-D`) for continuous or scheduled capture runs.
- **Flow Forwarding:** Supports forwarding received flow streams to additional collectors where configured.

## Typical Lab & Research Role
- Acting as the central collector receiving NetFlow exports from `softflowd` on a testbed host or VM.
- Writing time-sliced binary flow files into a dedicated capture directory (`testbed/captures/...`) for subsequent `nfdump` inspection and ML dataset creation.

## Core Commands
- Start `nfcapd` as a daemon writing 60-second rotated files on UDP port `9995`:
  ```bash
  mkdir -p /home/osboxes/Desktop/thesis/testbed/captures/nf_5min
  nfcapd -w /home/osboxes/Desktop/thesis/testbed/captures/nf_5min -t 60 -p 9995 -D
  ```
- Check running nfcapd process and stop it after a capture run: `ps aux | grep nfcapd
pkill nfcapd`
