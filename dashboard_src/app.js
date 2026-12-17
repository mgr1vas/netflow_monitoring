'use strict';

// Application rendering, UI event handlers, CSV import/export and startup.

// Render the selected page and reconnect its event handlers.
function render() {
    if (!get(active))
        active = datasets[0]?.id || null;
    if (!get(aId))
        aId = datasets[0]?.id || null;
    if (!get(bId))
        bId = datasets[1]?.id || datasets[0]?.id || null;
    $('#crumb').textContent = pages[page];
    $('#count').textContent = datasets.length;
    document.querySelectorAll('#nav button').forEach(b => {
        b.classList.toggle('active', b.dataset.page === page);
        if (b.dataset.page === page)
            b.setAttribute('aria-current', 'page'); else
            b.removeAttribute('aria-current');
    });
    let m = $('#mode');
    const demo = page === 'compare' ? (get(aId)?.demo || get(bId)?.demo) : page === 'datasets' ? datasets.some(d => d.demo) : current()?.demo;
    m.textContent = demo ? 'DEMO DATA' : datasets.length ? 'LOCAL DATA' : 'NO DATA';
    m.classList.toggle('real', !demo);
    let ds = current();
    $('#content').innerHTML = page === 'datasets' ? sourcePage() : !ds ? noData() : page === 'overview' ? overview(ds) : page === 'explorer' ? explorer(ds) : compare();
    bind();
}

function resetFilter() {
    filter = { q: '', proto: '', min: '', start: '', end: '' };
    tablePage = 0;
}

// Bind controls in the currently rendered page.
function bind() {
    const on = (id, event, fn) => {
        const el = $('#' + id);
        if (el)
            el.addEventListener(event, fn);
    };
    document.querySelectorAll('[data-go]').forEach(x => x.onclick = () => go(x.dataset.go));
    on('active', 'change', e => {
        active = e.target.value;
        resetFilter();
        render();
    });
    for (const [id, k] of [['q', 'q'], ['protocol', 'proto'], ['min', 'min'], ['start', 'start'], ['end', 'end']]) on(id, id === 'q' || id === 'min' ? 'input' : 'change', e => {
        const el = e.target, position = id === 'q' ? el.selectionStart : null;
        filter[k] = el.value;
        tablePage = 0;
        render();
        if (id === 'q' || id === 'min') {
            let next = $('#' + id);
            next.focus();
            if (position != null)
                next.setSelectionRange(position, position);
        }
    });
    on('clear', 'click', () => {
        resetFilter();
        render();
    });
    on('aId', 'change', e => {
        aId = e.target.value;
        render();
    });
    on('bId', 'change', e => {
        bId = e.target.value;
        render();
    });
    on('swap', 'click', () => {
        [aId, bId] = [bId, aId];
        render();
    });
    on('prev', 'click', () => {
        tablePage--;
        render();
    });
    on('next', 'click', () => {
        tablePage++;
        render();
    });
    on('raw', 'click', () => {
        rawMode = !rawMode;
        sort = { key: rawMode ? '0' : 'firstSeen', dir: 1 };
        tablePage = 0;
        render();
    });
    document.querySelectorAll('[data-sort]').forEach(x => x.onclick = () => {
        let key = x.dataset.sort;
        sort = { key, dir: sort.key === key ? -sort.dir : 1 };
        tablePage = 0;
        render();
    });
    on('export', 'click', exportCSV);
    on('chooseFiles', 'click', () => $('#fileInput').click());
    const dz = $('#dropzone');
    if (dz) {
        for (let event of ['dragenter', 'dragover']) dz.addEventListener(event, e => {
            e.preventDefault();
            dz.classList.add('drag');
        });
        dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
        dz.addEventListener('drop', e => {
            e.preventDefault();
            dz.classList.remove('drag');
            upload(e.dataTransfer.files);
        });
    }
    document.querySelectorAll('[data-open]').forEach(x => x.onclick = () => {
        active = x.dataset.open;
        resetFilter();
        go('explorer');
    });
    document.querySelectorAll('[data-map]').forEach(x => x.onclick = () => {
        mapId = mapId === x.dataset.map ? null : x.dataset.map;
        render();
    });
    document.querySelectorAll('[data-remove]').forEach(x => x.onclick = () => {
        datasets = datasets.filter(d => d.id !== x.dataset.remove);
        if (mapId === x.dataset.remove)
            mapId = null;
        if (active === x.dataset.remove)
            resetFilter();
        render();
        toast('Dataset removed from this session.');
    });
    on('removeDemo', 'click', () => {
        datasets = datasets.filter(d => !d.demo);
        if (!get(mapId))
            mapId = null;
        resetFilter();
        render();
        toast('Synthetic datasets removed.');
    });
    on('cancelMap', 'click', () => {
        mapId = null;
        render();
    });
    on('saveMap', 'click', () => {
        let ds = get(mapId);
        if (!ds)
            return;
        ds.mapping = Object.fromEntries(fields.map(k => [k, Number($('#map-' + k).value)]));
        ds.durationUnit = $('#durationUnit').value;
        normalize(ds);
        mapId = null;
        resetFilter();
        render();
        toast('Column mapping updated.');
    });
}

// Export filtered source rows, with spreadsheet formula protection.
function exportCSV() {
    let ds = current();
    if (!ds)
        return;
    const csvCell = v => {
        let s = String(v ?? '');
        if (/^[=+@\-\t\r]/.test(s) && !/^[-+]?[0-9]+(?:\.[0-9]+)?$/.test(s))
            s = "'" + s;
        return '"' + s.replace(/"/g, '""') + '"';
    };
    let rows = filtered(ds);
    let blob = new Blob([[ds.headers, ...rows.map(r => r.raw)].map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }),
        url = URL.createObjectURL(blob),
        a = document.createElement('a');
    a.href = url;
    a.download = ds.name.replace(/\.[^.]+$/, '') + '-filtered.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${fmt(rows.length)} records (formula-like cells protected).`);
}

// Read and validate selected files locally, then update the workspace.
async function upload(files) {
    const incoming = [...files];
    if (!incoming.length)
        return;
    let imported = [], errors = [];
    for (const f of incoming) {
        try {
            if (f.size > 50 * 1024 * 1024)
                throw Error('Files above 50 MB are not supported in this prototype.');
            let parsed = parseCSV(await f.text());
            let d = createDataset(f.name, parsed);
            datasets.push(d);
            imported.push(d);
        } catch (e) {
            errors.push(f.name + ': ' + e.message);
        }
    }
    if (imported.length) {
        const real = datasets.filter(d => !d.demo);
        active = imported[0].id;
        aId = real[0].id;
        bId = real[1]?.id || real[0].id;
        resetFilter();
        mapId = imported.find(d => fields.filter(k => d.mapping[k] >= 0).length < 10)?.id || null;
        go('datasets');
    }
    toast(`${imported.length} file(s) imported.${errors.length ? ' ' + errors.join(' | ') : ''}`);
}

$('#uploadTop').onclick = () => $('#fileInput').click();

$('#fileInput').onchange = e => {
    upload(e.target.files);
    e.target.value = '';
};

document.querySelectorAll('#nav button').forEach(x => x.onclick = () => go(x.dataset.page));

page = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'overview';

render();
