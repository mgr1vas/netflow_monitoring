# BYOB (Build Your Own Botnet) | Security Research & C2 Framework

## Overview
BYOB (Build Your Own Botnet) is an open-source Python-based Command-and-Control (C2) and modular agent framework documented on GitHub for security research, red/blue-team lab experimentation, and behavioral analysis of botnet-like network activity.

## Key Capabilities
- **Modular Agent / Client Architecture:** Supports extensible Python modules for client-server communication and command execution in controlled test environments.
- **Centralized C2 Server & Console:** Provides server-side session tracking and tasking workflows for connected test agents.
- **Network & Behavioral Telemetry Target:** Generates recurring C2 beaconing, control traffic, and session patterns useful for testing detection rules and flow/anomaly models.

## Typical Lab & Research Role
- Simulating controlled C2/beacon traffic inside an isolated virtual lab network (`vboxnet0`) to observe how NetFlow records, IDS alerts, or ML anomaly detectors behave during command-and-control activity.
- Studying indicators and traffic patterns associated with C2 channels in a sandboxed environment.

## Safety & Lab Usage Notes
- Run strictly inside an isolated, authorized lab environment (such as a local VirtualBox host-only network) with no exposure to external/production networks.
- Keep all testing aligned with academic research rules, institutional policies, and applicable laws.
