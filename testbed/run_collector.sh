#!/bin/bash

STAMP=$(date -u +%Y%m%d_%H%M%S)
BASE="$HOME/Desktop/thesis"
DIR="$BASE/testbed/captures/live/$STAMP"
RESULTS="$BASE/benchmarks/results/$STAMP"

mkdir -p "$DIR/machine1" "$DIR/machine2" "$RESULTS"

echo "Starting central collector..."

timeout 1980 nfcapd \
    -b <IP_ADDRESS>\
    -p 9995 \
    -t 60 \
    -n "machine1,<IP_ADDRESS>,$DIR/machine1" \
    -n "machine2,<IP_ADDRESS>,$DIR/machine2"

STATUS=$?

if [ "$STATUS" -ne 0 ] && [ "$STATUS" -ne 124 ]; then
    echo "Collector failed."
    exit 1
fi

echo "Exporting CSV files..."

nfdump -R "$DIR/machine1" -o csv > "$RESULTS/machine1.csv"
nfdump -R "$DIR/machine2" -o csv > "$RESULTS/machine2.csv"

echo "Experiment completed."
echo "Results: $RESULTS"
