'use strict';

// Reusable HTML components, filters, charts and timeline bins.

function head(title, sub, extra = '') {
    return (
        `<div class="page-head">` +
        `<div>` +
        `<div class="eyebrow">NETWORK TELEMETRY / ANALYSIS</div>` +
        `<h1>` +
        `${title}` +
        `</h1>` +
        `<p>` +
        `${sub}` +
        `</p>` +
        `</div>` +
        `${extra}` +
        `</div>`
    );
}

function panel(title, sub, body, extra = '') {
    return (
        `<section class="panel">` +
        `<div class="panel-head">` +
        `<div>` +
        `<h2>` +
        `${title}` +
        `</h2>` +
        `<p>` +
        `${sub}` +
        `</p>` +
        `</div>` +
        `${extra}` +
        `</div>` +
        `${body}` +
        `</section>`
    );
}

function empty(text = 'No matching data available.') {
    return `<div class="empty">${esc(text)}</div>`;
}

function stat(label, value, note, color) {
    return (
        `<div class="stat" style="--stat-color:${color}">` +
        `<div class="label">` +
        `${label}` +
        `</div>` +
        `<strong>` +
        `${esc(value)}</strong>` +
        `<small>` +
        `${note}</small>` +
        `</div>`
    );
}

function filters(ds) {
    let ps = [...new Set(ds.rows.map(r => r.proto).filter(Boolean))].sort();
    return (
        `<div class="panel filters">` +
        `<div class="field grow">` +
        `<label for="active">Dataset</label>` +
        `<select id="active">` +
        `${options(active)}` +
        `</select>` +
        `</div>` +
        `<div class="field grow">` +
        `<label for="q">Search any CSV field</label>` +
        `<input id="q" placeholder="IP, port, value…" value="${esc(filter.q)}">` +
        `</div>` +
        `<div class="field">` +
        `<label for="protocol">Protocol</label>` +
        `<select id="protocol">` +
        `<option value="">All protocols</option>` +
        `${ps.map(p => `<option ${p === filter.proto ? 'selected' : ''}>${esc(p)}</option>`).join('')}` +
        `</select>` +
        `</div>` +
        `<div class="field">` +
        `<label for="min">Min. bytes</label>` +
        `<input type="number" min="0" id="min" placeholder="0" value="${esc(filter.min)}">` +
        `</div>` +
        `<div class="field">` +
        `<label for="start">From (UTC)</label>` +
        `<input id="start" type="datetime-local" value="${esc(filter.start)}">` +
        `</div>` +
        `<div class="field">` +
        `<label for="end">To (UTC)</label>` +
        `<input id="end" type="datetime-local" value="${esc(filter.end)}">` +
        `</div>` +
        `<button class="secondary" id="clear">Reset</button>` +
        `</div>`
    );
}

function bars(items, formatter = fmt, color = colors[0], limit = 6) {
    if (!items.length)
        return empty();
    let max = Math.max(1, ...items.map(x => x[1]));
    return (
        `<div class="bars">` +
        `${items.slice(0, limit).map(([k, v]) => (
            `<div class="bar-row">` +
            `<div class="bar-label">` +
            `<span title="${esc(k)}">` +
            `${esc(k)}` +
            `</span>` +
            `<span>` +
            `${esc(formatter(v))}` +
            `</span>` +
            `</div>` +
            `<div class="track">` +
            `<div class="fill" style="width:${v / max * 100}%;background:${color}">` +
            `</div>` +
            `</div>` +
            `</div>`
        )).join('')}` +
        `</div>`
    );
}

function donut(rows) {
    let g = group(rows, 'proto', 'rows');
    if (!g.length)
        return empty('No protocol values.');
    if (g.length > 7)
        g = [...g.slice(0, 7), ['Other protocols', g.slice(7).reduce((a, b) => a + b[1], 0)]];
    let total = g.reduce((a, b) => a + b[1], 0), start = 0;
    let segments = g.map((x, i) => {
        let from = start;
        start += 100 * x[1] / total;
        return `${colors[i]} ${from}% ${start}%`;
    });
    return (
        `<div class="donut-layout">` +
        `<div class="donut" style="background:conic-gradient(${segments.join(',')})">` +
        `<div class="donut-inner">` +
        `<strong>` +
        `${compact(total)}</strong>` +
        `<small>known records</small>` +
        `</div>` +
        `</div>` +
        `<div class="donut-legend">` +
        `${g.map(([k, v], i) => (
            `<div class="legend-row">` +
            `<span>` +
            `<i class="swatch" style="background:${colors[i]}">` +
            `</i>` +
            `${esc(k)}` +
            `</span>` +
            `<span>` +
            `${fmt(v / total * 100)}%</span>` +
            `</div>`
        )).join('')}` +
        `</div>` +
        `</div>`
    );
}

// Aggregate values by firstSeen into fixed-width timeline bins.
function series(rows, k, n = 32, elapsed = false) {
    const t = range(rows);
    if (!t || !rows.some(r => r[k] != null && r.firstSeen != null))
        return null;
    const span = Math.max(1, t[1] - t[0]), step = Math.max(1, Math.ceil(span / n)), bins = Array(n).fill(0);
    for (const r of rows) if (r.firstSeen != null && r[k] != null)
        bins[Math.min(n - 1, Math.floor((r.firstSeen - t[0]) / step))] += r[k];
    return { bins, step, start: elapsed ? 0 : t[0], end: t[1], elapsed };
}

// Render SVG timeline charts with shared axes.
function chart(seriesList, formatter = byte) {
    let list = seriesList.filter(x => x.s);
    if (!list.length)
        return empty('Timestamp and numeric values are required for this chart.');
    const W = 760, H = 218, L = 73, R = 16, T = 12, B = 35, iw = W - L - R, ih = H - T - B;
    let max = Math.max(1, ...list.flatMap(x => x.s.bins));
    let maxTime = Math.max(...list.map(x => x.s.step * x.s.bins.length));
    let grid = '', labels = '';
    for (let i = 0; i <= 4; i++) {
        let y = T + ih * i / 4;
        grid += (
            `<line class="gridline" x1="${L}" x2="${W - R}" y1="${y}" y2="${y}"/>` +
            `<text x="${L - 8}" y="${y + 4}" text-anchor="end">` +
            `${esc(formatter(max * (1 - i / 4)))}</text>`
        );
    }
    let first = list[0].s;
    for (let i = 0; i <= 4; i++) {
        let x = L + iw * i / 4, offset = maxTime * i / 4;
        let label = first.elapsed ? `${fmt(offset / 1000)}s` : new Date(first.start + offset).toISOString().slice(11, 19);
        labels += `<text x="${x}" y="${H - 9}" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${label}</text>`;
    }
    let paths = list.map(({ s, color }) => {
        let pts = s.bins.map((v, i) => [L + iw * (i * s.step) / maxTime, T + ih * (1 - v / max)]);
        let line = pts.map(p => p.join(',')).join(' ');
        return (
            `<polygon points="${L},${T + ih} ${line} ${pts.at(-1)[0]},${T + ih}" fill="${color}" opacity=".09"/>` +
            `<polyline points="${line}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>` +
            `<g>` +
            `${pts.map(([x, y], i) => (
                `<circle cx="${x}" cy="${y}" r="3" fill="${color}" opacity=".75">` +
                `<title>` +
                `${esc(formatter(s.bins[i]))} · ${s.elapsed ? fmt(i * s.step / 1000) + 's' : time(s.start + i * s.step)}</title>` +
                `</circle>`
            )).join('')}` +
            `</g>`
        );
    }).join('');
    return (
        `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Traffic volume over time">` +
        `${grid}${paths}${labels}` +
        `</svg>` +
        `<div class="legend">` +
        `${list.map(x => (
            `<span>` +
            `<i class="swatch" style="background:${x.color}">` +
            `</i>` +
            `${esc(x.name)} · ${fmt(x.s.step / 1000)}s bins</span>`
        )).join('')}` +
        `</div>`
    );
}

function metricNote(ds, rows, k) {
    return ds.mapping[k] < 0 ? 'Column not mapped' : `${fmt(rows.filter(r => r[k] != null).length)} of ${fmt(rows.length)} records with value`;
}
