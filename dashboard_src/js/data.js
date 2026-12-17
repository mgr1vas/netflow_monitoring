'use strict';

// Formatting, CSV parsing, normalization and synthetic demonstration data.

const $ = s => document.querySelector(s),
    esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const norm = v => String(v).toLowerCase().replace(/[^a-z0-9]/g, '');

const fmt = n => n == null || !Number.isFinite(n) ? '—' : new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(n);

function compact(n) {
    if (n == null || !Number.isFinite(n))
        return '—';
    return Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(n);
}

function byte(n) {
    if (n == null || !Number.isFinite(n))
        return '—';
    let i = 0;
    while (Math.abs(n) >= 1000 && i < 5) {
        n /= 1000;
        i++;
    }
    return `${fmt(n)} ${['B', 'KB', 'MB', 'GB', 'TB', 'PB'][i]}`;
}

function number(v) {
    if (v == null || String(v).trim() === '')
        return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
}

function timestamp(v) {
    if (v == null || String(v).trim() === '')
        return null;
    let s = String(v).trim();
    if (/^\d{10}(\.\d+)?$/.test(s))
        return Number(s) * 1000;
    if (/^\d{13}$/.test(s))
        return Number(s);
    if (/^\d{16}$/.test(s))
        return Number(s) / 1000;
    if (/^\d{19}$/.test(s))
        return Number(s) / 1e6;
    if (/^\d+(\.\d+)?$/.test(s))
        return null;
    if (/^\d{4}-\d\d-\d\d[ T]\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s))
        s = s.replace(' ', 'T') + 'Z';
    const t = Date.parse(s);
    return Number.isFinite(t) ? t : null;
}

const time = t => t == null ? '—' : new Date(t).toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');

const proto = v => {
    const s = String(v ?? '').trim().toUpperCase();
    return ({ '6': 'TCP', '17': 'UDP', '1': 'ICMP', '58': 'ICMPV6', '47': 'GRE', '50': 'ESP', '132': 'SCTP' })[s] || s || null;
};

// Parse delimited text, including quoted cells, and detect the delimiter from the header.
function parseCSV(input) {
    let text = input.replace(/^\uFEFF/, '');
    let candidates = [',', ';', '\t', '|'];
    let counts = candidates.map(() => 0), quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '"') {
            if (quoted && text[i + 1] === '"') {
                i++;
                continue;
            }
            quoted = !quoted;
        } else if (!quoted) {
            if (c === '\n' || c === '\r')
                break;
            let j = candidates.indexOf(c);
            if (j >= 0)
                counts[j]++;
        }
    }
    const delim = candidates[counts.indexOf(Math.max(...counts))];
    let rows = [], row = [], val = '', q = false;
    for (let i = 0; i < text.length; i++) {
        let c = text[i];
        if (q) {
            if (c === '"') {
                if (text[i + 1] === '"') {
                    val += '"';
                    i++;
                } else
                    q = false;
            } else
                val += c;
        } else if (c === '"' && val === '') {
            q = true;
        } else if (c === delim) {
            row.push(val);
            val = '';
        } else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i + 1] === '\n')
                i++;
            row.push(val);
            if (row.some(x => x.trim() !== ''))
                rows.push(row);
            row = [];
            val = '';
        } else
            val += c;
    }
    if (q)
        throw Error('Unclosed quoted field.');
    row.push(val);
    if (row.some(x => x.trim() !== ''))
        rows.push(row);
    if (!rows.length)
        throw Error('The file is empty.');
    let headers = rows.shift().map(x => x.trim());
    if (headers.some(x => !x))
        throw Error('One or more column headers are empty.');
    let bad = 0;
    const data = rows.filter(r => {
        if (r.length !== headers.length) {
            bad++;
            return false;
        }
        return true;
    });
    return { headers, data, bad, delimiter: delim };
}

// Resolve known column aliases to the canonical schema.
function autoMap(headers) {
    return Object.fromEntries(fields.map(k => [k, headers.findIndex(h => aliases[k].includes(norm(h)))]));
}

let nextId = 1;

function createDataset(name, parsed, demo = false) {
    let mapping = autoMap(parsed.headers);
    let durationUnit = 's';
    const h = norm(parsed.headers[mapping.duration] || '');
    if (h.endsWith('ms'))
        durationUnit = 'ms';
    if (h.endsWith('us'))
        durationUnit = 'us';
    let ds = { id: String(nextId++), name, ...parsed, mapping, durationUnit, demo };
    normalize(ds);
    return ds;
}

// Convert raw cells into typed flow records and record per-field data coverage.
function normalize(ds) {
    const m = ds.mapping, factor = { s: 1, ms: .001, us: .000001 }[ds.durationUnit];
    ds.rows = ds.data.map((raw, i) => {
        const g = k => m[k] >= 0 ? raw[m[k]] : null,
            str = k => {
                const s = g(k);
                return s == null || String(s).trim() === '' ? null : String(s).trim();
            };
        let duration = number(g('duration'));
        return {
            i,
            raw,
            firstSeen: timestamp(g('firstSeen')),
            duration: duration == null ? null : duration * factor,
            proto: proto(g('proto')),
            srcAddr: str('srcAddr'),
            srcPort: str('srcPort'),
            dstAddr: str('dstAddr'),
            dstPort: str('dstPort'),
            packets: number(g('packets')),
            bytes: number(g('bytes')),
            flows: number(g('flows'))
        };
    });
    ds.quality = Object.fromEntries(fields.map(k => [k, ds.rows.reduce((a, r) => a + (r[k] != null), 0)]));
}

// Create deterministic synthetic data for the initial demonstration.
function demoData(name, n, seed) {
    let x = seed;
    const random = () => {
        x = (x * 1664525 + 1013904223) >>> 0;
        return x / 4294967296;
    };
    let data = [];
    const protocols = ['TCP', 'TCP', 'TCP', 'TCP', 'UDP', 'UDP', 'ICMP'];
    for (let i = 0; i < n; i++) {
        let t = Date.UTC(2026, 0, 15, 9) + Math.floor(i / n * 3600) * 1000;
        let p = protocols[Math.floor(random() * protocols.length)],
            packets = 1 + Math.floor(random() * 100),
            bytes = packets * (64 + Math.floor(random() * 950));
        if (seed === 91 && i % 7 === 0) {
            bytes *= 4;
            packets *= 3;
        }
        data.push([
            new Date(t).toISOString(),
            (random() * 12).toFixed(3),
            p,
            `192.0.2.${1 + Math.floor(random() * 12)}`,
            String(1024 + Math.floor(random() * 60000)),
            `198.51.100.${1 + Math.floor(random() * 8)}`,
            String(p === 'ICMP' ? 0 : [443, 80, 53, 22, 8080][Math.floor(random() * 5)]),
            String(packets),
            String(bytes),
            '1'
        ]);
    }
    return createDataset(name, { headers: [...fields], data, bad: 0, delimiter: ',' }, true);
}
