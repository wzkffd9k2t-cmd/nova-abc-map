'use strict';
/* Bank Branch Explorer. Data: data.json (built by pipeline/banks/build.py), geo.json (pipeline/banks/geo.py). */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(n).toLocaleString('en-US');
const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
const pct = (v, d = 1) => v == null || !isFinite(v) ? 'n/a' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(d) + '%';
const money = k => { // k = thousands of dollars, as the FDIC reports
  if (k == null) return 'n/a';
  if (!k) return '$0';
  const a = Math.abs(k), s = k < 0 ? '−' : '';
  return s + '$' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e8 ? 0 : 1) + 'B' : a >= 1e3 ? (a / 1e3).toFixed(a >= 1e5 ? 0 : 1) + 'M' : num(a) + 'K');
};
const cls = v => v > 0 ? 'up' : v < 0 ? 'down' : '';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dt = s => { const [y, m, d] = s.split('-'); return `${MON[m - 1]} ${+d}, ${y}`; };
const REG = [{ k: 'all', n: 'All' }, { k: 'va', n: 'NoVA + Stafford', j: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, { k: 'dc', n: 'Washington, DC', j: [10] },
  { k: 'sm', n: 'Montgomery + PG', j: [11, 12] }, { k: 'ba', n: 'Baltimore area', j: [13, 14, 15, 16] }];
const OPEN = '#3DDC97', CLOSE = '#F0616D', FLAT = '#A7ACB4', NEW = '#8FC1FF';
const PUBLIC_SITE = /(^|\.)kgretail\.com$|^localhost$/.test(location.hostname);

let D, B, META, Y0, Y1, J, geo, map, popup, mapReady = false, labels = [], timer = null, byId = new Map();
const st = { f: 2017, t: 2026, mode: 'ev', js: [], own: -1, big: 0, tab: 'market', sel: 0, sort: { banks: ['net', 1], tbl: ['dt', -1], juris: ['j', 1] }, evk: 'all' };

/* ---------- derived data ---------- */
const jAt = (r, y) => r.jy && r.jy[y - Y0] != null ? r.jy[y - Y0] : r.j;
const dep = (r, y) => r.d[y - Y0];
const isOp = (r, y) => dep(r, y) != null;
const inJ = j => !st.js.length || st.js.includes(j);
const base = r => (st.own < 0 || r.w === st.own);
const at = y => B.filter(r => isOp(r, y) && base(r) && inJ(jAt(r, y)));
const inSpan = d => d && +d.slice(0, 4) >= st.f && +d.slice(0, 4) <= st.t;
const evs = k => B.filter(r => inSpan(r[k]) && base(r) && inJ(r.j));
const sumDep = (rows, y) => rows.reduce((s, r) => s + (st.big && r.big ? 0 : dep(r, y)), 0);
const med = a => { a = a.filter(v => v > 0).sort((x, y) => x - y); const n = a.length; return n ? (n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2) : null; };
const bankAt = r => { for (let y = Y1; y >= Y0; y--) if (r.b[y - Y0] != null) return D.banks[r.b[y - Y0]]; return D.banks[r.xb ?? r.ob ?? r.now] || ''; };
const nowBank = r => r.x ? D.banks[r.xb] : r.now != null ? D.banks[r.now] : bankAt(r);
const areaName = () => { if (!st.js.length) return 'Greater Washington and Baltimore'; const g = REG.find(g => g.j && g.j.length === st.js.length && g.j.every(x => st.js.includes(x))); return g ? g.n : st.js.length <= 2 ? st.js.map(j => J[j].n).join(' and ') : `${st.js.length} jurisdictions`; };
const spanText = () => `Jan 1, ${st.f} to ${st.t === Y1 ? dt(META.asOf) : 'Dec 31, ' + st.t}`;

/* ---------- charts ---------- */
function tip(e, html) { const t = $('#tip'); if (!html) { t.style.display = 'none'; return; } t.innerHTML = html; t.style.display = 'block'; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(innerWidth - w - 8, Math.max(8, e.clientX + 12)) + 'px'; t.style.top = Math.max(8, e.clientY - h - 10) + 'px'; }
function columns(rows, { fmt, color = () => '#F7931A', label = 'ends' }) {
  const W = 400, H = 170, b = 20, top = 18, mx = Math.max(1, ...rows.map(r => r.v ?? 0)), bw = W / rows.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img">` + rows.map((r, i) => {
    const h = (r.v ?? 0) / mx * (H - b - top), x = i * bw + bw * .16, w = bw * .68, y = H - b - h, show = label === 'all' || i === 0 || i === rows.length - 1;
    return `<g data-tip="${esc(`<b>${r.l}</b><br>${r.v == null ? 'No record' : fmt(r.v)}`)}"><rect class="hit" x="${i * bw}" y="0" width="${bw}" height="${H}"/>${r.v == null ? '' : `<path class="bar" fill="${color(r)}" d="M${x},${H - b}V${y + Math.min(3, h)}Q${x},${y} ${x + 3},${y}H${x + w - 3}Q${x + w},${y} ${x + w},${y + Math.min(3, h)}V${H - b}Z"/>`}<text x="${i * bw + bw / 2}" y="${H - 5}" text-anchor="middle">${esc(r.x)}</text>${show && r.v != null ? `<text class="v" x="${i * bw + bw / 2}" y="${y - 5}" text-anchor="middle">${esc(fmt(r.v))}</text>` : ''}</g>`;
  }).join('') + '</svg>';
}
function updown(rows) {
  const W = 400, H = 190, b = 18, mu = Math.max(1, ...rows.map(r => r.o)), md = Math.max(1, ...rows.map(r => r.c)), room = H - b - 32, k = room / (mu + md), zero = 16 + mu * k, bw = W / rows.length;
  return `<svg class="chart" style="height:190px" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Openings above the line, closings below">` + rows.map((r, i) => {
    const x = i * bw + bw * .16, w = bw * .68, ho = r.o * k, hc = r.c * k;
    return `<g data-tip="${esc(`<b>${r.l}</b><br>${r.o} opened<br>${r.c} closed<br>Net ${signed(r.o - r.c)}`)}"><rect class="hit" x="${i * bw}" y="0" width="${bw}" height="${H}"/><rect class="bar" x="${x}" width="${w}" y="${zero - ho - 1}" height="${ho}" fill="${OPEN}"/><rect class="bar" x="${x}" width="${w}" y="${zero + 1}" height="${hc}" fill="${CLOSE}"/><text class="v" x="${x + w / 2}" y="${zero - ho - 5}" text-anchor="middle">${r.o}</text><text class="v" x="${x + w / 2}" y="${zero + hc + 13}" text-anchor="middle">${r.c}</text><text x="${x + w / 2}" y="${H - 3}" text-anchor="middle">${esc(r.x)}</text></g>`;
  }).join('') + '</svg>';
}
const years = (a = Y0, b = Y1) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/* ---------- panels ---------- */
function headline(a, z, o, x) {
  const who = st.own >= 0 ? D.owners[st.own] : 'Banks';
  const s = `${who} closed ${num(x.length)} and opened ${num(o.length)} branches in ${areaName()}`;
  return `${s}, ${st.f === st.t ? 'in ' + st.f : `${st.f} to ${st.t}`}`;
}
function leader(rows) { const c = new Map(); rows.forEach(r => c.set(r.w, (c.get(r.w) || 0) + 1)); return [...c].sort((p, q) => q[1] - p[1])[0]; }
function market() {
  const a = at(st.f), z = at(st.t), o = evs('o'), x = evs('x'), da = sumDep(a, st.f), dz = sumDep(z, st.t);
  const cnt = z.length - a.length, lo = leader(o), lx = leader(x);
  const ma = med(a.map(r => dep(r, st.f))), mz = med(z.map(r => dep(r, st.t)));
  let h = `<h2>${esc(headline(a, z, o, x))}</h2>`;
  if (st.own < 0 && lo && lx && o.length > 9) h += `<p class="note">${esc(D.owners[lo[0]])} opened the most, ${lo[1]} of ${o.length}. ${esc(D.owners[lx[0]])} closed the most, ${lx[1]} of ${x.length}${preds(lx[0]).length ? ', including branches that were ' + esc(shortList(preds(lx[0]))) + ' at the time' : ''}.</p>`;
  h += `<div class="kpis"><div class="kpi"><span>Branches, June 30, ${st.t}</span><b>${num(z.length)}</b><span class="${cls(cnt)}">${st.f < st.t ? `${signed(cnt)} (${pct(a.length ? cnt / a.length : null)}) since ${st.f}` : '&nbsp;'}</span></div>
  <div class="kpi"><span>Deposits, June 30, ${st.t}</span><b>${money(dz)}</b><span class="${cls(dz - da)}">${st.f < st.t ? `${pct(da ? dz / da - 1 : null)} since ${st.f}` : '&nbsp;'}</span></div>
  <div class="kpi"><span>Opened minus closed</span><b class="${cls(o.length - x.length)}">${signed(o.length - x.length)}</b><span>${o.length} opened, ${x.length} closed</span></div>
  <div class="kpi"><span>Median branch deposits</span><b>${money(mz)}</b><span class="${cls(mz - ma)}">${st.f < st.t && ma ? `${pct(mz / ma - 1)} since ${st.f}` : '&nbsp;'}</span></div></div>
  <p class="note">Branch counts and deposits are June 30 snapshots. Openings and closings run ${spanText()}. Dollars are not adjusted for inflation.</p>`;
  const ys = years(st.f, st.t);
  h += `<h3>Openings and closings by year</h3>${key([[OPEN, 'Opened'], [CLOSE, 'Closed']], st.t === Y1 ? `${Y1} is through ${dt(META.asOf)}` : '')}` + updown(ys.map(y => ({ l: y === Y1 ? `${y}, through ${dt(META.asOf)}` : y, x: `'${String(y).slice(2)}`, o: o.filter(r => +r.o.slice(0, 4) === y).length, c: x.filter(r => +r.x.slice(0, 4) === y).length })));
  h += `<h3>Branches on June 30</h3>` + columns(ys.map(y => ({ l: `June 30, ${y}`, x: `'${String(y).slice(2)}`, v: at(y).length })), { fmt: num, color: () => '#8A9099' });
  h += `<h3>Deposits on June 30${st.big ? ', without $1B+ offices' : ''}</h3>` + columns(ys.map(y => ({ l: `June 30, ${y}`, x: `'${String(y).slice(2)}`, v: sumDep(at(y), y) })), { fmt: money });
  h += '<h3>By jurisdiction</h3>' + jurisTable();
  h += `<p class="note by">Kyle Gamber, DMV retail leasing. <a href="mailto:kg@kgretail.com">kg@kgretail.com</a></p>`;
  return h;
}
const key = (a, note = '') => `<div style="display:flex;gap:14px">${a.map(([c, t]) => `<span class="lg"><i style="background:${c};border-radius:2px"></i>${t}</span>`).join('')}<span class="lg mut">${note}</span></div>`;
const listAnd = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const shortList = a => a.length > 3 ? a.slice(0, 2).join(', ') + ` and ${a.length - 2} more` : listAnd(a);
function preds(w) { return D._preds[w]; }
function sortRows(rows, [k, d]) { return rows.sort((p, q) => { const a = p[k], b = q[k]; if (a == null || (typeof a === 'number' && !isFinite(a))) return 1; if (b == null || (typeof b === 'number' && !isFinite(b))) return -1; return (a > b ? 1 : a < b ? -1 : 0) * d; }); }
const th = (id, k, l, t) => { const [s, d] = st.sort[id]; return `<th class="${t ? 't' : ''}" ${s === k ? `aria-sort="${d > 0 ? 'ascending' : 'descending'}"` : ''}><button data-sort="${id}:${k}">${l}</button></th>`; };
function jurisRows() {
  const o = evs('o'), x = evs('x');
  return J.map((j, i) => {
    if (!inJ(i)) return null;
    const a = B.filter(r => isOp(r, st.f) && base(r) && jAt(r, st.f) === i), z = B.filter(r => isOp(r, st.t) && base(r) && jAt(r, st.t) === i), da = sumDep(a, st.f), dz = sumDep(z, st.t);
    return { j: i, n: j.n, a: a.length, z: z.length, ch: a.length ? z.length / a.length - 1 : null, o: o.filter(r => r.j === i).length, x: x.filter(r => r.j === i).length, dz, dc: da ? dz / da - 1 : null };
  }).filter(Boolean);
}
function jurisTable() {
  return `<div class="scroll"><table><thead><tr>${th('juris', 'n', 'Jurisdiction', 1)}${th('juris', 'z', `Branches '${String(st.t).slice(2)}`)}${th('juris', 'ch', 'Change')}${th('juris', 'o', 'Opened')}${th('juris', 'x', 'Closed')}${th('juris', 'dz', 'Deposits')}${th('juris', 'dc', 'Change')}</tr></thead><tbody>` +
    sortRows(jurisRows(), st.sort.juris).map(r => `<tr data-j="${r.j}"><td class="t">${esc(r.n)}</td><td>${r.z}</td><td class="${cls(r.ch)}">${pct(r.ch)}</td><td>${r.o}</td><td>${r.x}</td><td>${money(r.dz)}</td><td class="${cls(r.dc)}">${pct(r.dc)}</td></tr>`).join('') + '</tbody></table></div>';
}
function banksPane() {
  const all = r => inJ(r.j), g = new Map(), get = w => { if (!g.has(w)) g.set(w, { w, n: D.owners[w], a: 0, z: 0, o: 0, x: 0, da: 0, dz: 0 }); return g.get(w); };
  for (const r of B) {
    if (isOp(r, st.f) && inJ(jAt(r, st.f))) { const q = get(r.w); q.a++; if (!(st.big && r.big)) q.da += dep(r, st.f); }
    if (isOp(r, st.t) && inJ(jAt(r, st.t))) { const q = get(r.w); q.z++; if (!(st.big && r.big)) q.dz += dep(r, st.t); }
    if (all(r) && inSpan(r.o)) get(r.w).o++;
    if (all(r) && inSpan(r.x)) get(r.w).x++;
  }
  const rows = [...g.values()], tot = rows.reduce((s, r) => s + r.dz, 0);
  rows.forEach(r => { r.net = r.z - r.a; r.sh = tot ? r.dz / tot : null; });
  return `<h2>Branches and deposits by bank, ${esc(areaName())}</h2><p class="note">Each branch is grouped under the bank that owns it now, or that owned it last, so mergers do not look like closings. The small figure under deposits is share of the area. Click a bank to filter the map.</p>
  <div class="scroll"><table><thead><tr>${th('banks', 'n', 'Bank', 1)}${th('banks', 'z', st.t)}${th('banks', 'net', 'Vs ' + st.f)}${th('banks', 'o', 'Opened')}${th('banks', 'x', 'Closed')}${th('banks', 'dz', 'Deposits')}</tr></thead><tbody>` +
    sortRows(rows, st.sort.banks).map(r => `<tr data-w="${r.w}" class="${r.w === st.own ? 'on' : ''}"><td class="t">${esc(r.n)}${preds(r.w).length ? `<span class="sub">includes ${esc(shortList(preds(r.w)))}</span>` : ''}</td><td>${r.z}</td><td class="${cls(r.net)}">${signed(r.net)}</td><td>${r.o}</td><td>${r.x}</td><td>${money(r.dz)}<span class="sub">${r.sh == null ? 'n/a' : (r.sh * 100).toFixed(1) + '%'}</span></td></tr>`).join('') + '</tbody></table></div>';
}
function eventRows() {
  const a = [];
  if (st.evk !== 'x') evs('o').forEach(r => a.push({ r, k: 'o', d: r.o, b: D.banks[r.ob] }));
  if (st.evk !== 'o') evs('x').forEach(r => a.push({ r, k: 'x', d: r.x, b: D.banks[r.xb] }));
  return a.sort((p, q) => p.d < q.d ? 1 : -1);
}
function eventsPane() {
  const a = eventRows(), lim = st.evall ? a.length : 150;
  return `<h2>${num(a.length)} ${st.evk === 'o' ? 'openings' : st.evk === 'x' ? 'closings' : 'openings and closings'}, ${esc(spanText())}</h2>
  <div class="seg" id="evk"><button data-v="all" aria-pressed="${st.evk === 'all'}">Both</button><button data-v="o" aria-pressed="${st.evk === 'o'}">Opened</button><button data-v="x" aria-pressed="${st.evk === 'x'}">Closed</button></div>
  <table style="margin-top:8px"><thead><tr><th class="t">Date</th><th class="t">Branch</th><th>Last deposits</th></tr></thead><tbody>` + a.slice(0, lim).map(e => { const last = [...e.r.d].reverse().find(v => v != null); return `<tr data-id="${e.r.id}" class="${e.r.id === st.sel ? 'on' : ''}"><td class="t"><span class="${e.k === 'o' ? 'up' : 'down'}">${e.k === 'o' ? 'Opened' : 'Closed'}</span><span class="sub">${dt(e.d)}</span></td><td class="t">${esc(e.b)}<span class="sub">${esc(e.r.a)}, ${esc(e.r.c)}</span></td><td>${last == null ? 'n/a' : money(last)}</td></tr>`; }).join('') + `</tbody></table>${a.length > lim ? `<button class="btn" id="evmore" style="margin-top:10px">Show all ${num(a.length)}</button>` : ''}`;
}
function branchPane() {
  const r = byId.get(st.sel);
  if (!r) return '<h2>Pick a branch</h2><p class="note">Click a dot on the map, search by bank, street, city or ZIP, or open a row in any table.</p>';
  const have = years().filter(y => isOp(r, y)), first = have[0], last = have[have.length - 1];
  let h = `<h2>${esc(nowBank(r))}</h2><div>${esc(r.a)}, ${esc(r.c)}, ${esc(r.s)} ${esc(r.z)}</div><div class="mut">${esc(J[r.j].n)} · ${esc(META.types[r.t] || 'Office')}</div>`;
  h += `<div class="kpis"><div class="kpi"><span>${r.x ? 'Closed' : 'Status'}</span><b class="${r.x ? 'down' : 'up'}" style="font-size:15px">${r.x ? dt(r.x) : r.now != null ? 'Open' : 'Not in current list'}</b><span>${r.e ? 'Established ' + dt(r.e) : ''}</span></div><div class="kpi"><span>${last ? 'Deposits, June 30, ' + last : 'Deposits'}</span><b>${last ? money(dep(r, last)) : 'n/a'}</b><span class="${last > first ? cls(dep(r, last) - dep(r, first)) : ''}">${last > first && dep(r, first) ? `${pct(dep(r, last) / dep(r, first) - 1)} since ${first}` : last ? '&nbsp;' : 'Never in a June 30 survey since 2017'}</span></div></div>`;
  if (have.length) {
    h += `<h3>Deposits on June 30</h3>` + columns(years().map(y => ({ l: `June 30, ${y}`, x: `'${String(y).slice(2)}`, v: dep(r, y) })), { fmt: money });
    h += `<table style="margin-top:8px"><thead><tr><th class="t">June 30</th><th class="t">Bank that year</th><th>Deposits</th><th>Change</th></tr></thead><tbody>` + have.slice().reverse().map(y => { const p = y > Y0 ? dep(r, y - 1) : null; return `<tr><td class="t">${y}</td><td class="t">${esc(D.banks[r.b[y - Y0]])}</td><td>${money(dep(r, y))}</td><td class="${p ? cls(dep(r, y) - p) : ''}">${p ? pct(dep(r, y) / p - 1) : ''}</td></tr>`; }).join('') + '</tbody></table>';
  }
  if (r.big) h += '<p class="note">This office reported $1 billion or more in at least one year. Banks can book deposits from a wide area at one office, so the figure is not a read on local traffic.</p>';
  (r.mv || []).forEach(m => h += `<p class="note">Earlier address: ${esc(m.a)}, ${esc(m.c)}. The address above first appears in the ${m.to.slice(0, 4)} data.</p>`);
  if (r.ap) h += '<p class="note">The pin is approximate (ZIP code level).</p>';
  const q = `https://api.fdic.gov/banks/`;
  h += `<p class="note">Check it at the FDIC: <a href="${q}sod?filters=UNINUMBR:${r.id}&fields=YEAR,NAMEFULL,ADDRESBR,DEPSUMBR&format=json" target="_blank" rel="noopener">deposits by year</a>, <a href="${q}history?filters=UNINUM:${r.id}&fields=EFFDATE,CHANGECODE_DESC,INSTNAME,OFF_PADDR&format=json" target="_blank" rel="noopener">openings, closings and mergers</a>. FDIC office number ${r.id}.</p>`;
  return h;
}
function renderPane() {
  $$('#tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === st.tab));
  $('#pane').innerHTML = { market, banks: banksPane, events: eventsPane, branch: branchPane }[st.tab]();
}

/* ---------- table ---------- */
function tblRows() {
  return B.filter(r => base(r) && inJ(r.j) && (isOp(r, st.t) || isOp(r, st.f) || inSpan(r.o) || inSpan(r.x))).map(r => ({ r, b: nowBank(r), a: r.a, c: r.c, j: J[r.j].n, df: dep(r, st.f), dt: dep(r, st.t), ch: dep(r, st.f) ? (dep(r, st.t) == null ? null : dep(r, st.t) / dep(r, st.f) - 1) : null, o: r.o || null, x: r.x || null }));
}
function renderTable() {
  const rows = sortRows(tblRows(), st.sort.tbl), lim = st.tall ? rows.length : 300;
  $('#tbln').textContent = `${num(rows.length)} branches, ${areaName()}`;
  $('#tblw').innerHTML = `<table><thead><tr>${th('tbl', 'b', 'Bank', 1)}${th('tbl', 'a', 'Address', 1)}${th('tbl', 'c', 'City', 1)}${th('tbl', 'j', 'Jurisdiction', 1)}${th('tbl', 'df', 'Deposits ' + st.f)}${th('tbl', 'dt', 'Deposits ' + st.t)}${th('tbl', 'ch', 'Change')}${th('tbl', 'o', 'Opened')}${th('tbl', 'x', 'Closed')}</tr></thead><tbody>` + rows.slice(0, lim).map(q => `<tr data-id="${q.r.id}"><td class="t">${esc(q.b)}</td><td class="t">${esc(q.a)}</td><td class="t">${esc(q.c)}</td><td class="t">${esc(q.j)}</td><td>${q.df == null ? '' : money(q.df)}</td><td>${q.dt == null ? '' : money(q.dt)}</td><td class="${cls(q.ch)}">${q.ch == null ? '' : pct(q.ch)}</td><td>${q.o || ''}</td><td>${q.x || ''}</td></tr>`).join('') + `</tbody></table>${rows.length > lim ? `<button class="btn" id="tmore" style="margin:12px 0">Show all ${num(rows.length)}</button>` : ''}`;
}
function csv() {
  const c = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const L = [['FDIC office number', 'Bank now or last', 'Bank group', 'Branch', 'Address', 'City', 'State', 'ZIP', 'Jurisdiction', 'Service type', 'Longitude', 'Latitude', 'Opened', 'Closed', ...years().map(y => `Deposits June 30 ${y} ($000)`)]];
  sortRows(tblRows(), st.sort.tbl).forEach(({ r }) => L.push([r.id, nowBank(r), D.owners[r.w], r.n, r.a, r.c, r.s, r.z, J[r.j].n, META.types[r.t], ...r.ll, r.o, r.x, ...r.d]));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + L.map(x => x.map(c).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'bank-branches.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- map ---------- */
function points() {
  const f = [], push = (r, p) => f.push({ type: 'Feature', geometry: { type: 'Point', coordinates: r.ll }, properties: { id: r.id, ...p } });
  if (st.mode === 'ev') { evs('x').forEach(r => push(r, { k: 'x', r: 4.5, s: 0 })); evs('o').forEach(r => push(r, { k: 'o', r: 5, s: 1 })); }
  else if (st.mode === 'dep') at(st.t).forEach(r => {
    if (st.big && r.big) return;
    const v = dep(r, st.t), p = dep(r, st.f), ch = p ? v / p - 1 : null, c = p == null ? NEW : ch == null || Math.abs(ch) <= .1 ? FLAT : ch > 0 ? OPEN : CLOSE;
    const ll = r.mv ? locAt(r, st.t) : r.ll;
    f.push({ type: 'Feature', geometry: { type: 'Point', coordinates: ll }, properties: { id: r.id, k: 'd', c, r: Math.min(32, 2.2 + Math.sqrt(v / 1000) * .42), s: -v } });
  });
  return { type: 'FeatureCollection', features: f };
}
const locAt = (r, y) => { for (const m of r.mv || []) if (`${y}-06-30` < m.to) return m.ll; return r.ll; };
const RAD = k => ['interpolate', ['linear'], ['zoom'], 8, ['*', ['get', 'r'], .62 * k], 11, ['*', ['get', 'r'], k], 15, ['*', ['get', 'r'], 1.7 * k]];
const CH = [[-.35, '#EC6572'], [-.25, '#B54652'], [-.15, '#7A3C45'], [0, '#463337'], [Infinity, '#2F6B52']];
const chCol = v => v == null ? '#2A2D33' : v > 0 ? CH[4][1] : v <= -.35 ? CH[0][1] : v <= -.25 ? CH[1][1] : v <= -.15 ? CH[2][1] : CH[3][1];
function legend() {
  const dot = (c, t) => `<div class="lg"><i style="background:${c}"></i>${t}</div>`, sq = (c, t) => `<div class="lg"><i style="background:${c};border-radius:2px"></i>${t}</div>`;
  $('#legend').innerHTML = st.mode === 'ev' ? `<b>${spanText()}</b>${dot(OPEN, `Opened, ${evs('o').length}`)}<div class="lg"><i class="ring"></i>Closed, ${evs('x').length}</div>`
    : st.mode === 'dep' ? (st.f < st.t ? `<b>Deposits, June 30, ${st.t}</b><div class="mut">Bigger circle, more deposits. Color is the change since ${st.f}.</div>${dot(OPEN, 'Up more than 10%')}${dot(FLAT, 'Within 10%')}${dot(CLOSE, 'Down more than 10%')}${dot(NEW, `Not in the ${st.f} survey`)}` : `<b>Deposits, June 30, ${st.t}</b><div class="mut">Bigger circle, more deposits. Pick an earlier From year to color by change.</div>`)
      : `<b>Change in branches, June 30, ${st.f} to ${st.t}</b>${sq(CH[0][1], 'Down 35% or more')}${sq(CH[1][1], 'Down 25% to 35%')}${sq(CH[2][1], 'Down 15% to 25%')}${sq(CH[3][1], 'Down less than 15%, or flat')}${sq(CH[4][1], 'Up')}`;
}
function paintMap() {
  legend();
  if (!mapReady) return;
  map.getSource('br').setData(points());
  const vis = (id, on) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  vis('br-c', st.mode !== 'cty'); vis('cty-ch', st.mode === 'cty');
  const jr = st.mode === 'cty' ? new Map(jurisRows().map(r => [r.j, r])) : null;
  if (jr) map.setPaintProperty('cty-ch', 'fill-color', ['match', ['get', 'j'], ...J.flatMap((_, i) => [i, jr.has(i) ? chCol(jr.get(i).ch) : '#17191D']), '#17191D']);
  map.setPaintProperty('cty-l', 'line-opacity', ['case', ['in', ['get', 'j'], ['literal', st.js]], 1, .45]);
  map.setPaintProperty('cty-l', 'line-width', ['case', ['in', ['get', 'j'], ['literal', st.js]], 2.2, 1]);
  const s = byId.get(st.sel);
  map.getSource('sel').setData({ type: 'FeatureCollection', features: s ? [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: st.mode === 'dep' ? locAt(s, st.t) : s.ll } }] : [] });
  labels.forEach(l => { const r = jr && jr.get(l.j); l.el.innerHTML = esc(J[l.j].n) + (r ? `<b>${pct(r.ch)}</b>` : ''); });
  placeLabels();
}
// Hide jurisdiction names that would overlap a bigger neighbor, or once the street map carries the place names.
function placeLabels() {
  const z = map.getZoom(), kept = [];
  labels.forEach(l => {
    const p = map.project(l.c), w = l.el.offsetWidth || J[l.j].n.length * 7, h = st.mode === 'cty' ? 30 : 16, b = [p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2];
    const ok = (z < 11 || st.mode === 'cty') && !kept.some(k => b[0] < k[2] + 3 && b[2] > k[0] - 3 && b[1] < k[3] + 2 && b[3] > k[1] - 2);
    l.el.style.visibility = ok ? 'visible' : 'hidden'; if (ok) kept.push(b);
  });
}
function bounds() {
  let b = [180, 90, -180, -90];
  geo.features.filter(f => f.properties.k === 'cty' && inJ(f.properties.j)).forEach(f => JSON.stringify(f.geometry.coordinates).match(/-?\d+\.?\d*,-?\d+\.?\d*/g).forEach(s => { const [x, y] = s.split(',').map(Number); b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }));
  return [[b[0], b[1]], [b[2], b[3]]];
}
const isMob = () => matchMedia('(max-width:860px)').matches;
const pad = () => isMob() ? { top: 60, left: 14, right: 14, bottom: Math.min(innerHeight * .5, $('#right').offsetHeight) + 14 } : 26;
function fit() { if (mapReady) map.fitBounds(bounds(), { padding: pad(), duration: 500 }); }
function initMap() {
  map = new maplibregl.Map({ container: 'map', preserveDrawingBuffer: true, attributionControl: { compact: true, customAttribution: 'Data: FDIC' },
    style: { version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#0E0F11' } }] }, bounds: bounds(), fitBoundsOptions: { padding: pad() } });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  let failed = false;
  map.on('error', e => { if (failed) return; failed = true; console.warn(e.error); if (map.getLayer('road-x')) map.setLayoutProperty('road-x', 'visibility', 'visible'); $('#mnote').textContent = 'Street map not available here. Showing highways and boundaries only.'; $('#mnote').classList.remove('hide'); });
  map.on('load', () => {
    map.addSource('geo', { type: 'geojson', data: geo });
    map.addSource('br', { type: 'geojson', data: points() }); map.addSource('sel', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
    const cty = ['==', ['get', 'k'], 'cty'];
    map.addLayer({ id: 'cty-f', type: 'fill', source: 'geo', filter: cty, paint: { 'fill-color': '#1B1E22', 'fill-opacity': .55 } });
    map.addLayer({ id: 'road-x', type: 'line', source: 'geo', filter: ['==', ['get', 'k'], 'road'], layout: { visibility: failed ? 'visible' : 'none' }, paint: { 'line-color': '#4d525c', 'line-width': 1.2 } });
    map.addLayer({ id: 'cty-ch', type: 'fill', source: 'geo', filter: cty, layout: { visibility: 'none' }, paint: { 'fill-color': '#17191D', 'fill-opacity': .82 } });
    map.addLayer({ id: 'cty-l', type: 'line', source: 'geo', filter: cty, paint: { 'line-color': '#F7931A', 'line-width': 1, 'line-opacity': .45 } });
    map.addLayer({ id: 'br-c', type: 'circle', source: 'br', layout: { 'circle-sort-key': ['get', 's'] }, paint: { 'circle-radius': RAD(1),
      'circle-color': ['match', ['get', 'k'], 'o', OPEN, 'x', 'rgba(240,97,109,.12)', ['coalesce', ['get', 'c'], FLAT]], 'circle-opacity': ['match', ['get', 'k'], 'd', .72, 1],
      'circle-stroke-color': ['match', ['get', 'k'], 'x', CLOSE, '#0E0F11'], 'circle-stroke-width': ['match', ['get', 'k'], 'x', 1.6, 1] } });
    map.addLayer({ id: 'sel', type: 'circle', source: 'sel', paint: { 'circle-radius': 12, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5 } });
    labels = geo.features.filter(f => f.properties.k === 'cty').sort((a, b) => (b.properties.j === 10) - (a.properties.j === 10) || JSON.stringify(b.geometry).length - JSON.stringify(a.geometry).length).map(f => { const el = document.createElement('div'); el.className = 'jl'; new maplibregl.Marker({ element: el }).setLngLat(f.properties.c).addTo(map); return { el, j: f.properties.j, c: f.properties.c }; });
    basemap();
    popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 10 });
    const hit = p => map.queryRenderedFeatures([[p.x - 5, p.y - 5], [p.x + 5, p.y + 5]], { layers: ['br-c'] })[0];
    map.on('mousemove', e => {
      const h = st.mode !== 'cty' && hit(e.point), c = st.mode === 'cty' && map.queryRenderedFeatures(e.point, { layers: ['cty-ch'] })[0];
      map.getCanvas().style.cursor = h || c ? 'pointer' : '';
      if (h) { const r = byId.get(h.properties.id), k = h.properties.k; popup.setLngLat(e.lngLat).setHTML(`<b>${esc(k === 'o' ? D.banks[r.ob] : k === 'x' ? D.banks[r.xb] : D.banks[r.b[st.t - Y0]])}</b><br>${esc(r.a)}, ${esc(r.c)}<br>${k === 'o' ? 'Opened ' + dt(r.o) : k === 'x' ? 'Closed ' + dt(r.x) : `${money(dep(r, st.t))} on June 30, ${st.t}` + (dep(r, st.f) && st.f < st.t ? ` (${pct(dep(r, st.t) / dep(r, st.f) - 1)})` : '')}`).addTo(map); }
      else if (c && inJ(c.properties.j)) { const r = jurisRows().find(q => q.j === c.properties.j); popup.setLngLat(e.lngLat).setHTML(`<b>${esc(r.n)}</b><br>${r.a} to ${r.z} branches (${pct(r.ch)})<br>${r.o} opened, ${r.x} closed<br>${money(r.dz)} in deposits`).addTo(map); }
      else popup.remove();
    });
    map.on('mouseout', () => popup.remove());
    map.on('click', e => { const h = st.mode !== 'cty' && hit(e.point); if (h) { select(h.properties.id, false); return; } if (st.mode === 'cty') { const c = map.queryRenderedFeatures(e.point, { layers: ['cty-ch'] })[0]; if (c) toggleJ(c.properties.j); } });
    map.on('move', placeLabels);
    new ResizeObserver(() => map.resize()).observe($('#map'));
    $('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
    mapReady = true; $('#mstate').classList.add('hide'); paintMap();
    if (st.sel) select(st.sel, true);
  });
}
function basemap() {
  const c = ['get', 'class'], L = 'transportation';
  map.addSource('ofm', { type: 'vector', url: 'https://tiles.openfreemap.org/planet' });
  const txt = (id, sl, minzoom, filter, layout) => ({ id, type: 'symbol', source: 'ofm', 'source-layer': sl, minzoom, filter, layout: { 'text-font': ['Noto Sans Regular'], 'text-size': 11, ...layout }, paint: { 'text-color': '#B9BEC6', 'text-halo-color': '#0E0F11', 'text-halo-width': 1.6 } });
  [{ id: 'park', type: 'fill', source: 'ofm', 'source-layer': 'park', paint: { 'fill-color': '#12171a' } },
    { id: 'water', type: 'fill', source: 'ofm', 'source-layer': 'water', paint: { 'fill-color': '#13202c' } },
    { id: 'roads', type: 'line', source: 'ofm', 'source-layer': L, filter: ['match', c, ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor'], true, false], paint: { 'line-color': ['match', c, ['motorway', 'trunk', 'primary'], '#4d525c', '#30343b'], 'line-width': ['interpolate', ['linear'], ['zoom'], 9, ['match', c, ['motorway', 'trunk'], 1.3, .5], 15, ['match', c, ['motorway', 'trunk', 'primary', 'secondary'], 6, 2.5]] } }
  ].forEach(l => map.addLayer(l, 'road-x'));
  [txt('road-l', 'transportation_name', 12, ['match', c, ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'], true, false], { 'symbol-placement': 'line', 'text-field': ['step', ['zoom'], ['coalesce', ['get', 'ref'], ['get', 'name']], 14, ['coalesce', ['get', 'name'], ['get', 'ref']]], 'symbol-spacing': 280 }),
    txt('street-l', 'transportation_name', 14.5, ['match', c, ['minor', 'service'], true, false], { 'symbol-placement': 'line', 'text-field': ['get', 'name'] }),
    txt('place-l', 'place', 10, ['match', c, ['city', 'town', 'suburb', 'village'], true, false], { 'text-field': ['get', 'name'], 'text-size': ['interpolate', ['linear'], ['zoom'], 9, 11, 14, 14] })
  ].forEach(l => map.addLayer(l, 'br-c'));
}

/* ---------- state ---------- */
function render() {
  $$('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.mode));
  $$('#juris button').forEach(b => b.setAttribute('aria-pressed', st.js.includes(+b.dataset.v)));
  $$('#regs button').forEach(b => { const g = REG.find(g => g.k === b.dataset.v); b.setAttribute('aria-pressed', g.j ? st.js.length === g.j.length && g.j.every(x => st.js.includes(x)) : !st.js.length); });
  $$('#bigs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === st.big));
  $('#fy').value = st.f; $('#ty').value = st.t; $('#own').value = st.own;
  $('#span').textContent = `Deposits and counts: June 30 surveys. Openings and closings: ${spanText()}.`;
  paintMap(); renderPane();
  if ($('#tblo').classList.contains('on')) renderTable();
  if (PUBLIC_SITE) history.replaceState(null, '', '#' + new URLSearchParams({ f: st.f, t: st.t, m: st.mode, ...(st.js.length && { j: st.js.join('.') }), ...(st.own >= 0 && { b: D.owners[st.own] }), ...(st.big && { big: 1 }), tab: st.tab, ...(st.sel && { id: st.sel }) }));
}
function readHash() {
  const h = new URLSearchParams(location.hash.slice(1)), yr = (k, d) => { const v = +h.get(k); return v >= Y0 && v <= Y1 ? v : d; };
  st.f = yr('f', Y0); st.t = Math.max(st.f, yr('t', Y1));
  if (['ev', 'dep', 'cty'].includes(h.get('m'))) st.mode = h.get('m');
  if (h.get('j')) st.js = h.get('j').split('.').map(Number).filter(v => J[v]);
  if (h.get('b')) st.own = D.owners.indexOf(h.get('b'));
  st.big = h.get('big') ? 1 : 0;
  if (['market', 'banks', 'events', 'branch'].includes(h.get('tab'))) st.tab = h.get('tab');
  if (byId.has(+h.get('id'))) st.sel = +h.get('id');
}
function toggleJ(j) { st.js = st.js.includes(j) ? st.js.filter(x => x !== j) : [...st.js, j]; render(); fit(); }
function select(id, fly) {
  st.sel = id; st.tab = 'branch'; $('#tblo').classList.remove('on'); render(); $('#pane').scrollTop = 0;
  if (isMob() && $('#right').offsetHeight < 200) snap(1);
  if (fly && mapReady) map.flyTo({ center: byId.get(id).ll, zoom: Math.max(13, map.getZoom()), padding: isMob() ? { bottom: $('#right').offsetHeight, top: 0, left: 0, right: 0 } : { bottom: 0, top: 0, left: 0, right: 0 }, duration: 900 });
}
function stop() { clearInterval(timer); timer = null; $('#play').textContent = 'Play'; }
function play() {
  if (timer) { stop(); return; }
  if (st.f === Y1) st.f = Y0;
  if (st.t === Y1) st.t = st.f;
  $('#play').textContent = 'Pause'; render();
  timer = setInterval(() => { if (st.t >= Y1) { stop(); return; } st.t++; render(); if (st.t >= Y1) stop(); }, 1000);
}
let snapI = 1;
const snaps = () => { const H = innerHeight - 50; return [150, Math.round(H * .5), H - 60]; };
function snap(i) { snapI = Math.max(0, Math.min(2, i)); const r = $('#right'); r.classList.add('anim'); r.style.setProperty('--sh', snaps()[snapI] + 'px'); }
function sheet() {
  const place = () => { if (isMob()) { if ($('#foot').parentNode !== $('#right')) $('#grab').after($('#foot')); snap(snapI); } else if ($('#foot').parentNode === $('#right')) $('#right').before($('#foot')); };
  place(); addEventListener('resize', place);
  let y0 = null, h0 = 0, moved = 0; const r = $('#right');
  const down = e => { if (!isMob() || e.target.closest('select,#play')) return; y0 = e.clientY; h0 = r.offsetHeight; moved = 0; r.classList.remove('anim'); };
  $('#grab').addEventListener('pointerdown', down); $('#foot').addEventListener('pointerdown', down);
  addEventListener('pointermove', e => { if (y0 == null) return; moved = Math.max(moved, Math.abs(e.clientY - y0)); r.style.setProperty('--sh', Math.max(120, Math.min(innerHeight - 100, h0 + y0 - e.clientY)) + 'px'); });
  const up = () => { if (y0 == null) return; y0 = null; if (moved < 5) return; const h = r.offsetHeight, s = snaps(); snap(s.map((v, i) => [Math.abs(v - h), i]).sort((a, b) => a[0] - b[0])[0][1]); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  $('#grab').onclick = () => { if (moved < 5) snap((snapI + 1) % 3); };
}
function about() {
  $('#methw').innerHTML = `<h3>Where the numbers come from</h3>
  <p>Everything comes from the FDIC's public <a href="https://api.fdic.gov/banks/docs/" target="_blank" rel="noopener">BankFind data service</a>. Deposits and branch counts are from the Summary of Deposits, a survey of every FDIC-insured bank's offices each June 30, for 2017 through 2026. Openings and closings are the dated records in the FDIC's history file, current to ${dt(META.asOf)}. Addresses of open branches are from the FDIC's current list of the same date.</p>
  <h3>What deposits do and do not tell you</h3>
  <ul><li>Each bank decides how to assign deposits to its offices. The FDIC allows several methods, such as the office nearest the customer's address or the office where the account was opened (<a href="https://fdic.gov/bank-financial-reports/2025-sod-instructions.pdf" target="_blank" rel="noopener">2025 instructions</a>).</li>
  <li>Some offices carry far more than their neighborhood holds. ${D._big} offices here reported $1 billion or more in at least one year. The "Leave out $1B+ offices" switch removes those offices' deposits from every year. It does not change branch counts.</li>
  <li>Dollars are as reported and are not adjusted for inflation.</li></ul>
  <h3>How branches are counted</h3>
  <ul><li>A branch is one FDIC office number. It keeps that number when a bank is bought or the branch moves, so a merger is not a closing and a move is not an opening.</li>
  <li>Branch counts include every office in the June 30 survey, including a small number of drive-through, mobile, trust and administrative offices.</li>
  <li>Loan production, messenger, consumer credit and other office types the survey does not cover are left out. So are credit unions, which the FDIC does not insure.</li>
  <li>${META.droppedFormalities} records are left out of openings and closings because they were formalities: an office that opened and closed within 10 days, or a re-registered office that was already in an earlier survey.</li>
  <li>Openings minus closings will not exactly equal the change in branch counts. The two cover different dates, and a few offices enter or leave the survey without an opening or closing record.</li></ul>
  <h3>How banks are grouped</h3>
  <p>The Banks tab puts each branch under its current or last owner. When a bank merged into another and left this area's survey, its earlier closings count toward the bank that bought it. For example, SunTrust and BB&amp;T branches are under Truist. The Branch tab always shows the bank's name as it was each year.</p>
  <h3>Area and pins</h3>
  <p>The area is Arlington, Fairfax, Loudoun, Prince William and Stafford counties; Alexandria, Fairfax City, Falls Church, Manassas and Manassas Park; Washington, DC; and Montgomery, Prince George's, Howard, Anne Arundel and Baltimore counties and Baltimore City. Jurisdictions follow the FDIC's county code for each year, which is occasionally wrong near a boundary. Pins use FDIC coordinates, then the Census geocoder, then OpenStreetMap. Street map by OpenFreeMap and OpenStreetMap.</p>
  <h3>Contact</h3>
  <p>Kyle Gamber, <a href="mailto:kg@kgretail.com">kg@kgretail.com</a></p>`;
}
function wire() {
  $('#regs').innerHTML = REG.map(g => `<button data-v="${g.k}">${g.n}</button>`).join('');
  $('#juris').innerHTML = J.map((j, i) => `<button data-v="${i}">${esc(j.n)}</button>`).join('');
  const cnt = D.owners.map((n, w) => ({ n, w, c: B.filter(r => r.w === w).length }));
  $('#own').innerHTML = '<option value="-1">All banks</option>' + cnt.sort((a, b) => a.n.localeCompare(b.n)).map(o => `<option value="${o.w}">${esc(o.n)}</option>`).join('');
  $('#bign').textContent = `${D._big} offices booked $1 billion or more in at least one year.`;
  const yo = years().map(y => `<option>${y}</option>`).join(''); $('#fy').innerHTML = yo; $('#ty').innerHTML = yo;
  const on = (s, f) => $(s).addEventListener('click', e => { const b = e.target.closest('button'); if (b) f(b.dataset.v); });
  on('#regs', v => { st.js = [...(REG.find(g => g.k === v).j || [])]; render(); fit(); });
  on('#juris', v => toggleJ(+v)); on('#bigs', v => { st.big = +v; render(); }); on('#modes', v => { st.mode = v; render(); });
  $('#own').onchange = e => { st.own = +e.target.value; render(); };
  $('#fy').onchange = e => { stop(); st.f = +e.target.value; st.t = Math.max(st.t, st.f); render(); };
  $('#ty').onchange = e => { stop(); st.t = +e.target.value; st.f = Math.min(st.f, st.t); render(); };
  $('#play').onclick = play;
  $('#reset').onclick = () => { stop(); Object.assign(st, { js: [], own: -1, big: 0, f: Y0, t: Y1 }); render(); fit(); };
  $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { st.tab = b.dataset.t; render(); $('#pane').scrollTop = 0; } };
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-sort]');
    if (s) { const [id, k] = s.dataset.sort.split(':'), c = st.sort[id]; st.sort[id] = [k, c[0] === k ? -c[1] : ['n', 'b', 'a', 'c', 'j'].includes(k) && id !== 'banks' || k === 'n' ? 1 : -1]; id === 'tbl' ? renderTable() : renderPane(); return; }
    const r = e.target.closest('tr[data-id]'); if (r) { select(+r.dataset.id, true); return; }
    const j = e.target.closest('tr[data-j]'); if (j) { toggleJ(+j.dataset.j); return; }
    const w = e.target.closest('tr[data-w]'); if (w) { st.own = st.own === +w.dataset.w ? -1 : +w.dataset.w; render(); return; }
    const k = e.target.closest('#evk button'); if (k) { st.evk = k.dataset.v; renderPane(); return; }
    if (e.target.id === 'evmore') { st.evall = 1; renderPane(); } if (e.target.id === 'tmore') { st.tall = 1; renderTable(); }
    if (!e.target.closest('.hs')) $('#sugg').classList.remove('on');
  });
  document.addEventListener('pointermove', e => { const g = e.target.closest?.('[data-tip]'); tip(e, g && g.dataset.tip); });
  document.addEventListener('pointerdown', e => { const g = e.target.closest?.('[data-tip]'); tip(e, g && g.dataset.tip); });
  $('#q').oninput = e => {
    const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean), s = $('#sugg');
    if (!w.length) { s.classList.remove('on'); return; }
    const m = B.filter(r => w.every(x => r._s.includes(x))).sort((a, b) => !!a.x - !!b.x).slice(0, 30);
    s.innerHTML = m.map(r => `<button data-id="${r.id}">${esc(nowBank(r))}${r.x ? ' <span class="down">closed</span>' : ''}<span class="sub">${esc(r.a)}, ${esc(r.c)}</span></button>`).join('') || '<button disabled>No branch matches</button>'; s.classList.add('on');
  };
  $('#sugg').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { $('#sugg').classList.remove('on'); $('#q').blur(); select(+b.dataset.id, true); } };
  $('#q').onkeydown = e => { if (e.key === 'Enter') $('#sugg [data-id]')?.click(); };
  $('#tblb').onclick = () => { $('#tblo').classList.add('on'); renderTable(); }; $('#tblx').onclick = () => $('#tblo').classList.remove('on'); $('#csvb').onclick = csv;
  $('#methb').onclick = () => { about(); $('#meth').classList.add('on'); }; $('#methx').onclick = () => $('#meth').classList.remove('on');
  $('#fopen').onclick = () => $('#left').classList.add('on'); $('#fclose').onclick = () => $('#left').classList.remove('on');
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.ovl.on,#left.on,#sugg.on').forEach(x => x.classList.remove('on')); });
  $('#linkb').onclick = async e => { try { await navigator.clipboard.writeText(location.href); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Copy failed'; } setTimeout(() => e.target.textContent = 'Copy link', 1500); };
  if (!PUBLIC_SITE) { $('#csvb').remove(); $('#linkb').remove(); } // the private preview blocks downloads and link state
}
async function start() {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${u} returned ${r.status}`); return r.json(); };
  try { [D, geo] = await Promise.all([get('data.json'), get('geo.json')]); } catch (e) { $('#mstate').textContent = 'The branch data did not load. Reload the page to try again.'; console.error(e); return; }
  B = D.branches; META = D.meta; [Y0, Y1] = META.years; J = META.juris;
  D._preds = D.owners.map(() => new Set());
  B.forEach(r => { byId.set(r.id, r); r.big = r.d.some(v => v >= 1e6); r._s = [nowBank(r), bankAt(r), D.owners[r.w], r.n, r.a, r.c, r.z].join(' ').toLowerCase(); r.b.forEach(b => { if (b != null && D.banks[b] !== D.owners[r.w]) D._preds[r.w].add(D.banks[b]); }); });
  D._preds = D._preds.map(s => [...s]); D._big = B.filter(r => r.big).length;
  readHash(); wire(); sheet(); render();
  try { initMap(); } catch (e) { console.error(e); $('#mstate').textContent = 'The map could not start in this browser. The panels and table still work.'; }
}
start();
