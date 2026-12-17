'use strict';

// Session state, dataset selection, navigation and notification helpers.

let datasets = [demoData('Demo · baseline.csv', 360, 42), demoData('Demo · experiment.csv', 420, 91)];

let active = datasets[0].id, aId = datasets[0].id, bId = datasets[1].id;

let page = 'overview',
    filter = { q: '', proto: '', min: '', start: '', end: '' },
    tablePage = 0,
    sort = { key: 'firstSeen', dir: 1 },
    rawMode = false,
    mapId = null;

const pages = {
    overview: 'Overview',
    explorer: 'Flow explorer',
    compare: 'Compare datasets',
    datasets: 'Data sources'
};

const get = id => datasets.find(d => d.id === id);

const current = () => get(active);

function options(selected) {
    return datasets.map(d => `<option value="${d.id}" ${d.id === selected ? 'selected' : ''}>${esc(d.name)}</option>`).join('');
}

function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('show'), 4000);
}

function go(p) {
    if (!pages[p])
        p = 'overview';
    page = p;
    tablePage = 0;
    location.hash = p;
    render();
}

window.addEventListener('hashchange', () => {
    let p = location.hash.slice(1);
    if (pages[p] && p !== page) {
        page = p;
        tablePage = 0;
        render();
    }
});
