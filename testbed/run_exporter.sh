#!/bin/bash

echo "Starting 30-minute experiment..."

(
    sleep 2
    ping -q -i 1 -w 1795 <IP_ADDRESS>
) &

PING_PID=$!

trap 'kill "$PING_PID" 2>/dev/null || true' EXIT

timeout -s INT 1800 softflowd \
    -d \
    -i <IFACE> \
    -n <IP_ADDRESS>:9995 \
    -v 9 \
    -t maxlife=30 \
    'not (udp and host <IP_ADDRESS> and port 51820)'

echo "Experiment finished."
