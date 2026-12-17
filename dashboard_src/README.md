# Flow Observatory

A local, dependency-free Grafana-inspired network flow dashboard built with HTML, CSS and JavaScript. Open `index.html` in a modern browser or serve the project folder with `python -m http.server 8000` and visit `http://localhost:8000`.

## Workspace
- Overview: totals, traffic timeline, protocol composition, top addresses and ports.
- Flow explorer: global filters, sortable and paginated records, original and normalized columns, filtered CSV export.
- Compare datasets: choose A/B, compare absolute and rate metrics, percentage differences, protocol proportions and elapsed-time traffic.
- Data sources: drag/drop or select multiple files, review data coverage, map different headers, configure duration units and remove data.

The expected fields are `firstSeen,duration,proto,srcAddr,srcPort,dstAddr,dstPort,packets,bytes,flows`. A header is required. CSV with comma/semicolon/tab/pipe and quoted fields is supported; malformed-width records are skipped and counted. Alternate headers are matched by aliases or can be manually mapped. Arbitrary columns are available in the original table view. Missing or invalid metric values are not replaced with zeros.

The app starts with two clearly labeled synthetic demo datasets. Remove them or select your real datasets after upload. The app does not contact any server. All uploads stay in browser memory and disappear on reload; no persistence is implemented. The per-file limit is 50 MB; large files may still be slow on low-memory devices. No backend, login, live collection or database is implemented.

## Analysis assumptions
- `firstSeen` is normalized to UTC; timezone-free ISO-style timestamps are interpreted as UTC. Unix epoch 10/13/16/19 digit timestamps are accepted. Supply ISO timestamps with explicit timezone whenever possible.
- Duration is assumed seconds unless the input column name indicates ms/us or you configure it manually.
- Totals sum available non-negative values. Review per-column coverage, especially when comparing different exporters. A CSV record may represent multiple flows. `flows` is not inferred when missing.
- Timeline bins aggregate by start timestamp, not packet arrival times; bytes are attributed to the start of each flow. Rates divide totals by the difference between latest and earliest valid `firstSeen`, not a measured capture duration. Comparisons are descriptive, not tests of statistical significance.
- Comparison uses full datasets, not the explorer filters. Timeline comparison aligns captures to their first observed timestamp and uses equal-width bins. A percentage change from zero is undefined.
- Export preserves source column names and values in filtered record order (original order); potentially spreadsheet-formula-like values are prefixed with an apostrophe for safety.

## Source code structure

```text
flow-observatory-structured/
├── index.html           # Application layout and script loading
├── styles.css           # Dark theme and responsive component styles
├── app.js               # Rendering, events, uploads, exports and startup
├── js/
│   ├── config.js        # Field schema, aliases, chart palette
│   ├── data.js          # CSV parser, normalization, demo data
│   ├── state.js         # Session state, selection and navigation
│   ├── analytics.js     # Filters, totals, rates and groupings
│   ├── components.js    # Reusable UI and SVG charts
│   └── pages.js         # Overview, explorer, comparison, data sources
└── README.md
```

This revision restructures the original source for readability without intentionally changing its behavior or calculations. Classic scripts are loaded in dependency order so the application still works directly from the filesystem (`file://`) without a build step. Keep all source files together. For a convenient local development server, run `python3 -m http.server 8000` in the project directory and open `http://localhost:8000`.
