'use strict';

// Page renderers: overview, explorer, comparison and data sources.

// Overview page: summary metrics, traffic charts and address/port rankings.
function overview(ds) {
    let rows = filtered(ds), s = stats(rows), t = range(rows);
    return head('Traffic overview', 'Monitor network flow activity and inspect capture characteristics.', `<button class="secondary" data-go="compare">Compare captures ⇄</button>`) +
        (ds.demo ? '<div class="notice">Synthetic demo data — upload your own captures to begin real analysis. Demo addresses are reserved for documentation.</div>' : '') +
        filters(ds) +
        (
            `<div class="stats">` +
            `${stat('CSV records', compact(s.rows), `of ${fmt(ds.rows.length)} records`, colors[2])}${stat('Total bytes', byte(s.bytes), metricNote(ds, rows, 'bytes'), colors[0])}${stat('Total packets', compact(s.packets), metricNote(ds, rows, 'packets'), colors[1])}${stat('Reported flows', compact(s.flows), metricNote(ds, rows, 'flows'), colors[3])}` +
            `</div>` +
            `<div class="two">` +
            `${panel('Traffic over time', 'Bytes summed by firstSeen timestamp (UTC)', chart([{ s: series(rows, 'bytes'), color: colors[0], name: 'Bytes' }]) +
                (
                    `<p class="time-note">` +
                    `${t ? esc(time(t[0]) + ' — ' + time(t[1])) : 'No valid timestamps'} · observed start-time span, not full capture duration.</p>`
                ))}${panel('Protocol distribution', 'Share of records with a known protocol', donut(rows))}` +
            `</div>` +
            `<div class="two equal">` +
            `${panel('Top source addresses', 'Ranked by bytes', bars(group(rows, 'srcAddr', 'bytes'), byte, colors[1]))}${panel('Top destination addresses', 'Ranked by bytes', bars(group(rows, 'dstAddr', 'bytes'), byte, colors[0]))}` +
            `</div>` +
            `<div class="two equal">` +
            `${panel('Top destination ports', 'Ranked by record count', bars(group(rows, 'dstPort', 'rows'), fmt, colors[2]))}${panel('Capture characteristics', 'Descriptive statistics for current filters', (
                `<table class="small-table">` +
                `<tbody>` +
                `${[
                    ['Unique sources', fmt(s.src)],
                    ['Unique destinations', fmt(s.dst)],
                    ['Mean flow duration', s.duration == null ? '—' : fmt(s.duration) + ' s'],
                    ['Observed span', s.secs == null ? '—' : fmt(s.secs) + ' s'],
                    ['Bytes / observed second', s.rate == null ? '—' : byte(s.rate) + '/s']
                ].map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}` +
                `</tbody>` +
                `</table>`
            ))}` +
            `</div>`
        );
}

// Flow explorer page: filtering, sorting, pagination and original values.
function explorer(ds) {
    let rows = filtered(ds);
    let columns = rawMode ? ds.headers.map((h, i) => ({ key: String(i), label: h })) : fields.map(k => ({ key: k, label: k }));
    if (!columns.some(c => c.key === sort.key))
        sort = { key: columns[0].key, dir: 1 };
    const val = (r, k) => rawMode ? r.raw[Number(k)] : r[k];
    rows.sort((a, b) => {
        let x = val(a, sort.key), y = val(b, sort.key);
        if (x == null)
            return y == null ? 0 : 1;
        if (y == null)
            return -1;
        return sort.dir * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true }));
    });
    const size = 50, max = Math.max(0, Math.ceil(rows.length / size) - 1);
    tablePage = Math.min(tablePage, max);
    let shown = rows.slice(tablePage * size, (tablePage + 1) * size);
    return head('Flow explorer', 'Search, filter, sort and export individual CSV records.', `<button id="export" class="secondary">↓ Export filtered CSV</button>`) + filters(ds) +
        panel('Flow records', `${fmt(rows.length)} matching records · ${rawMode ? 'original CSV columns' : 'normalized schema; duration in seconds'}`, (
            `<div class="table-wrap">` +
            `<table>` +
            `<thead>` +
            `<tr>` +
            `${columns.map(c => (
                `<th>` +
                `<button data-sort="${esc(c.key)}">` +
                `${esc(c.label)} ${sort.key === c.key ? (sort.dir === 1 ? '↑' : '↓') : '↕'}` +
                `</button>` +
                `</th>`
            )).join('')}` +
            `</tr>` +
            `</thead>` +
            `<tbody>` +
            `${shown.map(r => (
                `<tr>` +
                `${columns.map(c => {
                    let v = val(r, c.key);
                    if (!rawMode && c.key === 'firstSeen')
                        v = time(v); else if (!rawMode && typeof v === 'number')
                        v = fmt(v);
                    return (
                        `<td class="${['srcAddr', 'dstAddr'].includes(c.key) ? 'mono' : ''}">` +
                        `${!rawMode && c.key === 'proto' && v ? `<span class="protocol">${esc(v)}</span>` : esc(v ?? '—')}</td>`
                    );
                }).join('')}` +
                `</tr>`
            )).join('') || `<tr><td colspan="${columns.length}">No matching records.</td></tr>`}` +
            `</tbody>` +
            `</table>` +
            `</div>` +
            `<div class="pagination">` +
            `<span class="meta">` +
            `${rows.length ? fmt(tablePage * size + 1) + '–' + fmt(Math.min((tablePage + 1) * size, rows.length)) : '0'} of ${fmt(rows.length)} records</span>` +
            `<div class="inline-actions">` +
            `<button class="secondary" id="prev" ${tablePage === 0 ? 'disabled' : ''}>‹ Previous</button>` +
            `<span class="meta">Page ${tablePage + 1} / ${max + 1}</span>` +
            `<button class="secondary" id="next" ${tablePage === max ? 'disabled' : ''}>Next ›</button>` +
            `</div>` +
            `</div>`
        ), `<button class="secondary" id="raw">${rawMode ? 'Normalized view' : 'Original columns'}</button>`);
}

// Compare two full datasets independently of workspace filters.
function compare() {
    let a = get(aId), b = get(bId);
    let html = head('Compare datasets', 'Evaluate two independent captures side by side. Overview filters do not apply here.');
    if (!a || !b)
        return html + empty('Upload at least one dataset to get started.');
    let as = stats(a.rows), bs = stats(b.rows);
    const metrics = [
        ['CSV records', 'rows', fmt],
        ['Total bytes', 'bytes', byte],
        ['Total packets', 'packets', fmt],
        ['Reported flows', 'flows', fmt],
        ['Unique source addresses', 'src', fmt],
        ['Unique destination addresses', 'dst', fmt],
        ['Mean duration', 'duration', n => n == null ? '—' : fmt(n) + ' s'],
        ['Observed start-time span', 'secs', n => n == null ? '—' : fmt(n) + ' s'],
        ['Bytes / observed second', 'rate', n => n == null ? '—' : byte(n) + '/s'],
        ['Packets / observed second', 'packetRate', n => n == null ? '—' : fmt(n) + '/s'],
        ['Reported flows / observed second', 'flowRate', n => n == null ? '—' : fmt(n) + '/s']
    ];
    let table = (
        `<div class="table-wrap">` +
        `<table class="comparison">` +
        `<thead>` +
        `<tr>` +
        `<th>Metric</th>` +
        `<th>A · ${esc(a.name)}</th>` +
        `<th>B · ${esc(b.name)}</th>` +
        `<th>B − A (%)</th>` +
        `</tr>` +
        `</thead>` +
        `<tbody>` +
        `${metrics.map(([label, k, f]) => {
            let av = as[k], bv = bs[k], d = av != null && bv != null && av !== 0 ? (bv - av) / av * 100 : null;
            return (
                `<tr>` +
                `<td>` +
                `${label}</td>` +
                `<td>` +
                `${f(av)}</td>` +
                `<td>` +
                `${f(bv)}</td>` +
                `<td class="${d > 0 ? 'delta-up' : d < 0 ? 'delta-down' : ''}">` +
                `${d == null ? '—' : (d > 0 ? '+' : '') + fmt(d) + '%'}</td>` +
                `</tr>`
            );
        }).join('')}` +
        `</tbody>` +
        `</table>` +
        `</div>`
    );
    let ga = group(a.rows, 'proto', 'rows'),
        gb = group(b.rows, 'proto', 'rows'),
        ta = ga.reduce((s, x) => s + x[1], 0),
        tb = gb.reduce((s, x) => s + x[1], 0),
        ma = new Map(ga),
        mb = new Map(gb),
        keys = [...new Set([...ma.keys(), ...mb.keys()])].sort();
    let protocols = keys.length ? (
        `<div class="bars">` +
        `${keys.map(k => {
            let x = ta ? (ma.get(k) || 0) / ta * 100 : null, y = tb ? (mb.get(k) || 0) / tb * 100 : null;
            return (
                `<div class="bar-row">` +
                `<div class="bar-label">` +
                `<span>` +
                `${esc(k)}` +
                `</span>` +
                `<span>` +
                `${x == null ? '—' : fmt(x) + '%'} / ${y == null ? '—' : fmt(y) + '%'}` +
                `</span>` +
                `</div>` +
                `<div class="track">` +
                `<div class="fill" style="background:${colors[0]};width:${x || 0}%">` +
                `</div>` +
                `</div>` +
                `<div class="track">` +
                `<div class="fill" style="background:${colors[1]};width:${y || 0}%">` +
                `</div>` +
                `</div>` +
                `</div>`
            );
        }).join('')}` +
        `</div>`
    ) : empty('No known protocols.');
    let span = Math.max(as.secs || 0, bs.secs || 0) * 1000, step = Math.max(1, Math.ceil(span / 32));
    function shared(ds) {
        let t = range(ds.rows);
        if (!t || !ds.rows.some(r => r.firstSeen != null && r.bytes != null))
            return null;
        let n = Math.max(1, Math.min(32, Math.floor((t[1] - t[0]) / step) + 1)), bins = Array(n).fill(0);
        for (const r of ds.rows) if (r.firstSeen != null && r.bytes != null)
            bins[Math.min(n - 1, Math.floor((r.firstSeen - t[0]) / step))] += r.bytes;
        return { bins, step, start: 0, end: t[1], elapsed: true };
    }
    return html +
        (
            `<div class="panel filters">` +
            `<div class="field grow">` +
            `<label for="aId">A · Baseline</label>` +
            `<select id="aId">` +
            `${options(aId)}` +
            `</select>` +
            `</div>` +
            `<button class="secondary" id="swap" title="Swap baseline and experiment">⇄ Swap</button>` +
            `<div class="field grow">` +
            `<label for="bId">B · Experiment</label>` +
            `<select id="bId">` +
            `${options(bId)}` +
            `</select>` +
            `</div>` +
            `</div>`
        ) +
        (a.demo || b.demo ? '<div class="notice">At least one selected capture contains synthetic demo data.</div>' : '') +
        (a.id === b.id ? '<div class="notice info">Both selections refer to the same dataset. Select a different capture for a meaningful comparison.</div>' : '') +
        panel('Metric comparison', 'Percentage change relative to A; missing values and zero denominators are shown as —.', table) +
        (
            `<div class="two">` +
            `${panel('Traffic by elapsed time', 'Both captures aligned at their first timestamp, with equal-width time bins.', chart([{ s: shared(a), color: colors[0], name: 'A · ' + a.name }, { s: shared(b), color: colors[1], name: 'B · ' + b.name }]))}${panel('Protocol composition', 'Percentage of records with known protocol in each capture.', protocols, (
                `<div class="legend">` +
                `<span>` +
                `<i class="swatch" style="background:${colors[0]}">` +
                `</i>A</span>` +
                `<span>` +
                `<i class="swatch" style="background:${colors[1]}">` +
                `</i>B</span>` +
                `</div>`
            ))}` +
            `</div>` +
            `<div class="two equal">` +
            `${panel('A · Top sources', 'Bytes per source', bars(group(a.rows, 'srcAddr', 'bytes'), byte, colors[0]))}${panel('B · Top sources', 'Bytes per source', bars(group(b.rows, 'srcAddr', 'bytes'), byte, colors[1]))}` +
            `</div>` +
            `<div class="notice info">Interpretation: rates use the observed firstSeen span, not a separately measured capture duration. Totals sum available non-negative values only; compare column coverage on Data sources before drawing conclusions. A CSV record is not necessarily one network flow.</div>`
        );
}

// Column-mapping form for an individual dataset.
function mapping(ds) {
    return (
        `<div class="mapping">` +
        `<h3>Column mapping · ${esc(ds.name)}</h3>` +
        `<p>Match original columns to the canonical network-flow fields. Unmapped fields remain available in the original table view.</p>` +
        `<div class="map-grid">` +
        `${fields.map(k => (
            `<div class="field">` +
            `<label for="map-${k}">` +
            `${k}` +
            `</label>` +
            `<select id="map-${k}">` +
            `<option value="-1">Not available</option>` +
            `${ds.headers.map((h, i) => (
                `<option value="${i}" ${ds.mapping[k] === i ? 'selected' : ''}>` +
                `${esc(h)}${ds.headers.indexOf(h) !== ds.headers.lastIndexOf(h) ? ' (#' + (i + 1) + ')' : ''}` +
                `</option>`
            )).join('')}` +
            `</select>` +
            `</div>`
        )).join('')}` +
        `<div class="field">` +
        `<label for="durationUnit">Source duration unit</label>` +
        `<select id="durationUnit">` +
        `${[['s', 'Seconds'], ['ms', 'Milliseconds'], ['us', 'Microseconds']].map(([v, t]) => `<option value="${v}" ${ds.durationUnit === v ? 'selected' : ''}>${t}</option>`).join('')}` +
        `</select>` +
        `</div>` +
        `</div>` +
        `<div class="inline-actions">` +
        `<button class="primary" id="saveMap">Apply mapping</button>` +
        `<button class="secondary" id="cancelMap">Cancel</button>` +
        `</div>` +
        `</div>`
    );
}

// Data sources page: upload, inspect, map and remove captures.
function sourcePage() {
    return head('Data sources', 'Import, inspect and configure independent CSV captures.') +
        (
            `<div class="dropzone" id="dropzone">` +
            `<div class="upload-icon">⇧</div>` +
            `<h2>Drop CSV files here</h2>` +
            `<p>CSV, TSV or delimited text · Multiple files supported · Processed locally</p>` +
            `<button class="primary" id="chooseFiles">Browse files</button>` +
            `</div>`
        ) +
        panel('Loaded datasets', `${datasets.length} datasets in this browser session`, datasets.length ? (
            `<div class="dataset-list">` +
            `${datasets.map(d => (
                `<div>` +
                `<div class="dataset">` +
                `<div class="dataset-info">` +
                `<div class="dataset-name">` +
                `${esc(d.name)} ${d.demo ? '<span class="tag">DEMO</span>' : ''}` +
                `</div>` +
                `<p>` +
                `${fmt(d.rows.length)} records · ${d.headers.length} columns · ${fields.filter(k => d.mapping[k] >= 0).length}/10 fields mapped · ${d.bad} malformed records skipped · duration input: ${d.durationUnit}` +
                `</p>` +
                `<div class="chips">` +
                `${fields.map(k => (
                    `<span class="chip ${d.mapping[k] < 0 || d.quality[k] < d.rows.length ? 'missing' : ''}" title="${esc(k)}: ${d.quality[k]} valid values">` +
                    `${k} ${d.mapping[k] < 0 ? '—' : d.quality[k] + '/' + d.rows.length}` +
                    `</span>`
                )).join('')}` +
                `</div>` +
                `</div>` +
                `<div class="dataset-actions">` +
                `<button class="secondary" data-open="${d.id}">Explore</button>` +
                `<button class="secondary" data-map="${d.id}">Map columns</button>` +
                `<button class="danger" data-remove="${d.id}">Remove</button>` +
                `</div>` +
                `</div>` +
                `${mapId === d.id ? mapping(d) : ''}` +
                `</div>`
            )).join('')}` +
            `</div>`
        ) : empty('No datasets. Upload a CSV to start.'), `<button class="secondary" id="removeDemo" ${datasets.some(d => d.demo) ? '' : 'disabled'}>Remove demo data</button>`) +
        panel('Supported schema & assumptions', 'Original data is retained for inspection and export.', (
            `<div class="table-wrap">` +
            `<table class="small-table">` +
            `<thead>` +
            `<tr>` +
            `<th>Field</th>` +
            `<th>Meaning / expected format</th>` +
            `</tr>` +
            `</thead>` +
            `<tbody>` +
            `${[
                ['firstSeen', 'ISO date/time or Unix epoch (seconds, ms, µs, ns); timezone-free ISO times interpreted as UTC'],
                ['duration', 'Non-negative numeric; seconds by default, configurable'],
                ['proto', 'Protocol name or IP protocol number'],
                ['srcAddr / dstAddr', 'Source and destination address'],
                ['srcPort / dstPort', 'Source and destination port (original string)'],
                ['packets / bytes / flows', 'Non-negative numeric counters; missing values are not assumed to be zero']
            ].map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join('')}` +
            `</tbody>` +
            `</table>` +
            `</div>` +
            `<p class="time-note">A header row is required. Comma, semicolon, tab and pipe delimiters are detected. Quoted cells are supported. Data is held in memory and will be lost on refresh; keep original CSVs. No external libraries or network requests.</p>`
        ));
}

function noData() {
    return head(pages[page], 'Upload a dataset to begin analysis.') + empty('No datasets loaded.') + `<button class="primary" data-go="datasets">Open data sources</button>`;
}
