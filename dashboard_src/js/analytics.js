'use strict';

// Filtering, descriptive statistics and grouping.

// Apply the current workspace filters to a dataset.
function filtered(ds) {
    if (!ds)
        return [];
    let q = filter.q.trim().toLowerCase(),
        min = filter.min === '' ? null : number(filter.min),
        start = timestamp(filter.start),
        end = timestamp(filter.end);
    return ds.rows.filter(r => (!q || r.raw.some(v => String(v).toLowerCase().includes(q))) && (!filter.proto || r.proto === filter.proto) && (min == null || (r.bytes != null && r.bytes >= min)) && (start == null || (r.firstSeen != null && r.firstSeen >= start)) && (end == null || (r.firstSeen != null && r.firstSeen <= end)));
}

function sum(rows, k) {
    let n = 0, c = 0;
    for (const r of rows) if (r[k] != null) {
        n += r[k];
        c++;
    }
    return c ? n : null;
}

function range(rows) {
    let min = Infinity, max = -Infinity;
    for (const r of rows) if (r.firstSeen != null) {
        min = Math.min(min, r.firstSeen);
        max = Math.max(max, r.firstSeen);
    }
    return min === Infinity ? null : [min, max];
}

// Compute descriptive metrics. Rates use the observed firstSeen span.
function stats(rows) {
    const t = range(rows), secs = t ? (t[1] - t[0]) / 1000 : null;
    let bytes = sum(rows, 'bytes'),
        packets = sum(rows, 'packets'),
        flows = sum(rows, 'flows'),
        d = sum(rows, 'duration'),
        dc = rows.filter(r => r.duration != null).length;
    return {
        rows: rows.length,
        bytes,
        packets,
        flows,
        duration: dc ? d / dc : null,
        src: unique(rows, 'srcAddr'),
        dst: unique(rows, 'dstAddr'),
        secs,
        rate: secs > 0 && bytes != null ? bytes / secs : null,
        packetRate: secs > 0 && packets != null ? packets / secs : null,
        flowRate: secs > 0 && flows != null ? flows / secs : null
    };
}

function unique(rows, k) {
    let s = new Set(rows.map(r => r[k]).filter(x => x != null));
    return s.size || null;
}

function group(rows, k, measure) {
    let m = new Map();
    for (const r of rows) {
        let key = r[k], v = measure === 'rows' ? 1 : r[measure];
        if (key == null || v == null)
            continue;
        m.set(key, (m.get(key) || 0) + v);
    }
    return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}
