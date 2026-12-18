/* Production calendar. Plain JavaScript, no build step. Data lives in localStorage. */
{
'use strict';

/* ---------- Constants ---------- */
const $ = s => document.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const KEY = 'production-calendar:v1';
const TKEY = 'production-calendar:theme';
const NJ = 'America/New_York';
const DEL = 'Asia/Kolkata';
const ZONE = { nj: { tz: NJ, name: 'New Jersey' }, del: { tz: DEL, name: 'New Delhi' } };

const STAGES = [
  { id: 'idea', name: 'Ideation', c: '#8f84d8' },
  { id: 'pre', name: 'Pre-production', c: '#dfa21f' },
  { id: 'prod', name: 'Production', c: '#ec5b3b' },
  { id: 'post', name: 'Post-production', c: '#3b78de' },
  { id: 'sched', name: 'Scheduled', c: '#14a097' },
  { id: 'pub', name: 'Published', c: '#8a8a8a' }
];
const SMAP = Object.fromEntries(STAGES.map(s => [s.id, s]));
const FORMATS = ['Short-form video', 'Long-form video', 'Livestream', 'Static image', 'Carousel', 'Story', 'Blog article', 'Email', 'Podcast episode', 'Product photography'];
const PLATFORMS = ['Instagram', 'TikTok', 'YouTube', 'Facebook', 'Pinterest', 'X', 'LinkedIn', 'Snapchat', 'Threads', 'Website', 'Email', 'Amazon'];
const MONO = { Instagram: 'IG', TikTok: 'TT', YouTube: 'YT', Facebook: 'FB', Pinterest: 'PI', X: 'X', LinkedIn: 'IN', Snapchat: 'SC', Threads: 'TH', Website: 'WEB', Email: '@', Amazon: 'AMZ' };
const ALIAS = { twitter: 'X', x: 'X', ig: 'Instagram', insta: 'Instagram', yt: 'YouTube', youtubeshorts: 'YouTube', shorts: 'YouTube', fb: 'Facebook', meta: 'Facebook', tt: 'TikTok', li: 'LinkedIn', web: 'Website', blog: 'Website', site: 'Website', mail: 'Email', newsletter: 'Email' };
const PEOPLE_SW = ['#1f6f5c', '#7a4cc2', '#c2410c', '#2563a8', '#a1306f', '#5b6b1f', '#9a6a00', '#334155'];
const CAMP_SW = ['#c2410c', '#1d4ed8', '#15803d', '#a21caf', '#b45309', '#0e7490', '#be123c', '#4d7c0f', '#6d28d9', '#0f766e'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 820px)');

/* ---------- Time ---------- */
const fmtCache = {};
function zp(ms, tz) {
  const f = fmtCache[tz] || (fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const o = {};
  for (const p of f.formatToParts(ms)) o[p.type] = p.value;
  return { y: +o.year, m: +o.month, d: +o.day, h: (+o.hour) % 24, mi: +o.minute, wd: o.weekday };
}
function toUtc(y, m, d, h, mi, tz) {
  const want = Date.UTC(y, m - 1, d, h, mi);
  let t = want;
  for (let i = 0; i < 3; i++) { const p = zp(t, tz); t += want - Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); }
  return t;
}
const pad = n => String(n).padStart(2, '0');
const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const kd = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const dk = D => key(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate());
const addD = (k, n) => { const D = kd(k); D.setUTCDate(D.getUTCDate() + n); return dk(D); };
const todayKey = () => { const p = zp(Date.now(), NJ); return key(p.y, p.m, p.d); };
const pubKey = e => { if (e.publishAt == null) return null; const p = zp(e.publishAt, NJ); return key(p.y, p.m, p.d); };
const t12 = (h, mi) => `${h % 12 || 12}:${pad(mi)} ${h < 12 ? 'AM' : 'PM'}`;
const tShort = (h, mi) => `${h % 12 || 12}${mi ? ':' + pad(mi) : ''}${h < 12 ? 'a' : 'p'}`;
function fmtDay(k) { const [y, m, d] = k.split('-').map(Number); return `${MON[m - 1]} ${d}${String(y) !== todayKey().slice(0, 4) ? ', ' + y : ''}`; }
function fmtLong(k) { const D = kd(k); return `${WDAYS[D.getUTCDay()]}, ${MONTHS[D.getUTCMonth()]} ${D.getUTCDate()}`; }
function fmtStamp(ms) { const p = zp(ms, NJ); return `${MON[p.m - 1]} ${p.d}, ${p.y} at ${t12(p.h, p.mi)} ET`; }
function fmtMoment(ms, tz) { const p = zp(ms, tz); return `${p.wd}, ${MON[p.m - 1]} ${p.d}, ${t12(p.h, p.mi)}`; }
const ini = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

/* ---------- Data ---------- */
const str = (v, n = 500) => typeof v === 'string' ? v.trim().slice(0, n) : '';
function blank() { return { entries: [], members: [], campaigns: [], insights: [], prefs: {} }; }
function cleanNotes(n) {
  if (typeof n === 'string') return n.split(/\r?\n/).map(t => t.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean).map(text => ({ id: uid(), text: text.slice(0, 1000), done: false }));
  if (!Array.isArray(n)) return [];
  return n.map(x => typeof x === 'string' ? { id: uid(), text: x.trim().slice(0, 1000), done: false } : { id: str(x?.id, 64) || uid(), text: str(x?.text, 1000), done: !!x?.done }).filter(x => x.text);
}
function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.entries)) return null;
  const members = (Array.isArray(d.members) ? d.members : []).map((m, i) => ({ id: str(m?.id, 64) || uid(), name: str(m?.name, 80), role: str(m?.role, 80), color: /^#[0-9a-f]{6}$/i.test(m?.color) ? m.color : PEOPLE_SW[i % PEOPLE_SW.length] })).filter(m => m.name);
  const campaigns = (Array.isArray(d.campaigns) ? d.campaigns : []).map((c, i) => ({ id: str(c?.id, 64) || uid(), name: str(c?.name, 80), color: /^#[0-9a-f]{6}$/i.test(c?.color) ? c.color : CAMP_SW[i % CAMP_SW.length] })).filter(c => c.name);
  const insights = (Array.isArray(d.insights) ? d.insights : []).map(x => ({ id: str(x?.id, 64) || uid(), platform: str(x?.platform, 40), kind: x?.kind === 'dont' ? 'dont' : 'do', text: str(x?.text, 600) })).filter(x => x.platform && x.text);
  const mids = new Set(members.map(m => m.id)), cids = new Set(campaigns.map(c => c.id));
  const entries = d.entries.map(e => {
    let p = e?.publishAt;
    if (typeof p === 'string') p = Date.parse(p);
    if (typeof p !== 'number' || !isFinite(p)) p = null;
    return {
      id: str(e?.id, 64) || uid(),
      title: str(e?.title, 200),
      campaign: cids.has(e?.campaign) ? e.campaign : null,
      format: str(e?.format, 60),
      platforms: Array.isArray(e?.platforms) ? [...new Set(e.platforms.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 40)))].slice(0, 20) : [],
      assignee: mids.has(e?.assignee) ? e.assignee : null,
      stage: SMAP[e?.stage] ? e.stage : 'idea',
      deadline: /^\d{4}-\d{2}-\d{2}$/.test(e?.deadline) ? e.deadline : null,
      publishAt: p,
      notes: cleanNotes(e?.notes),
      created: +e?.created || Date.now(),
      updated: +e?.updated || Date.now()
    };
  }).filter(e => e.title);
  const prefs = d.prefs && typeof d.prefs === 'object' ? { view: d.prefs.view === 'week' ? 'week' : 'month' } : {};
  return { entries, members, campaigns, insights, prefs };
}
function load() {
  try { const raw = localStorage.getItem(KEY); return raw ? (clean(JSON.parse(raw)) || blank()) : blank(); }
  catch { return blank(); }
}

const db = load();
const ui = {
  page: 'calendar',
  view: db.prefs.view || 'month',
  focus: todayKey(),
  gridMonth: '',
  f: { stages: new Set(), campaign: '', platform: '', format: '' },
  q: '',
  insPlat: ''
};
ui.gridMonth = ui.focus.slice(0, 7);

let savedAt = null, storageWarned = false;
function save() {
  db.prefs = { view: ui.view };
  try { localStorage.setItem(KEY, JSON.stringify(db)); savedAt = Date.now(); }
  catch { if (!storageWarned) toast('This browser is blocking storage, so changes will be lost on reload. Export a JSON copy to keep them.'); storageWarned = true; }
}

const hist = [];
const snap = () => JSON.stringify({ entries: db.entries, members: db.members, campaigns: db.campaigns, insights: db.insights });
function commit(msg, fn, undoable = true) {
  hist.push(snap()); if (hist.length > 60) hist.shift();
  fn(); save(); renderAll();
  if (msg) toast(msg, undoable);
}
function undo() {
  const s = hist.pop();
  if (!s) return toast('Nothing to undo');
  Object.assign(db, JSON.parse(s));
  save(); renderAll();
  if (sheetMode && sheetMode !== 'edit') renderSheet();
  toast('Undone');
}

const E = id => db.entries.find(e => e.id === id);
const M = id => db.members.find(m => m.id === id);
const C = id => db.campaigns.find(c => c.id === id);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- Platform icons (drop SVG or PNG files into icons/) ---------- */
const slug = p => p.toLowerCase().replace(/[^a-z0-9]+/g, '');
const icoSrc = {};
function probe(p) {
  if (p in icoSrc) return;
  icoSrc[p] = '';
  const s = slug(p);
  if (!s) return;
  const tryNext = list => {
    if (!list.length) return;
    const img = new Image();
    img.onload = () => { icoSrc[p] = list[0]; queueRender(); };
    img.onerror = () => tryNext(list.slice(1));
    img.src = list[0];
  };
  tryNext([`icons/${s}.svg`, `icons/${s}.png`]);
}
const mono = p => MONO[p] || p.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase();
function pi(p) {
  probe(p);
  const src = icoSrc[p];
  return `<span class="pi${src ? ' has' : ''}" title="${esc(p)}">${esc(mono(p))}${src ? `<img src="${esc(src)}" alt="">` : ''}</span>`;
}
function canonPlatform(p) {
  const n = slug(p);
  if (ALIAS[n]) return ALIAS[n];
  const all = [...PLATFORMS, ...db.entries.flatMap(e => e.platforms), ...db.insights.map(i => i.platform)];
  return all.find(x => slug(x) === n) || p.trim();
}
let rq = 0;
function queueRender() { if (!rq) rq = requestAnimationFrame(() => { rq = 0; renderAll(); if (sheetMode === 'edit') renderTips(); }); }

/* ---------- Filtering ---------- */
function matchQ(e, q) {
  if (!q) return true;
  return [e.title, e.format, e.platforms.join(' '), M(e.assignee)?.name, C(e.campaign)?.name, SMAP[e.stage].name, e.notes.map(n => n.text).join(' ')].join(' ').toLowerCase().includes(q);
}
function passes(e, skipStage) {
  const f = ui.f;
  if (!skipStage && f.stages.size && !f.stages.has(e.stage)) return false;
  if (f.campaign && e.campaign !== f.campaign) return false;
  if (f.platform && !e.platforms.includes(f.platform)) return false;
  if (f.format && e.format !== f.format) return false;
  return matchQ(e, ui.q);
}
const filtersOn = () => ui.f.stages.size || ui.f.campaign || ui.f.platform || ui.f.format || ui.q;

/* ---------- Elements ---------- */
const grid = $('#grid'), title = $('#title'), seg = $('#seg'), legend = $('#legend'), selBox = $('#sel');
const q = $('#q'), results = $('#results'), tray = $('#tray'), agenda = $('#agenda');
const sheet = $('#sheet'), toastEl = $('#toast'), insEl = $('#insights');

/* ---------- Calendar geometry ---------- */
function gridInfo() {
  const [y, m] = ui.gridMonth.split('-').map(Number);
  const first = key(y, m, 1);
  const dow = kd(first).getUTCDay();
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { y, m, start: addD(first, -dow), rows: Math.ceil((dow + dim) / 7) };
}
function rowOf(k, g) { const n = Math.round((kd(k) - kd(g.start)) / 864e5); return n >= 0 && n < g.rows * 7 ? Math.floor(n / 7) : -1; }
function focusRow(g) { const r = rowOf(ui.focus, g); return r < 0 ? 0 : r; }
function rowsCss(g, fr) { return Array.from({ length: g.rows }, (_, r) => ui.view === 'week' && r !== fr ? '0fr' : '1fr').join(' '); }

/* ---------- Rendering ---------- */
function renderAll() {
  if (ui.page === 'calendar') {
    renderTitle(); renderLegend(); renderSelects(); renderGrid(); renderSide();
    if (ui.q && document.activeElement === q) renderResults();
  } else renderInsights();
}

function renderTitle() {
  const g = gridInfo();
  seg.dataset.v = ui.view;
  if (ui.view === 'month') { title.innerHTML = `${MONTHS[g.m - 1]} <span>${g.y}</span>`; return; }
  const s = addD(g.start, focusRow(g) * 7), e = addD(s, 6);
  const [, sm, sd] = s.split('-').map(Number), [ey, em, ed] = e.split('-').map(Number);
  title.innerHTML = sm === em ? `${MONTHS[sm - 1]} ${sd}–${ed} <span>${ey}</span>` : `${MON[sm - 1]} ${sd} – ${MON[em - 1]} ${ed} <span>${ey}</span>`;
}

function renderLegend() {
  const counts = {};
  for (const e of db.entries) if (passes(e, true)) counts[e.stage] = (counts[e.stage] || 0) + 1;
  legend.classList.toggle('f', ui.f.stages.size > 0);
  legend.innerHTML = STAGES.map(s => `<button type="button" data-stage="${s.id}" style="--c:${s.c}" aria-pressed="${ui.f.stages.has(s.id)}" title="Show only ${s.name}. Drop a piece here to move it to ${s.name}.">${s.name} <small>${counts[s.id] || 0}</small></button>`).join('');
}

function renderSelects() {
  const f = ui.f;
  const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`;
  const fmts = [...new Set([...FORMATS, ...db.entries.map(e => e.format).filter(Boolean)])];
  const plats = [...new Set([...PLATFORMS, ...db.entries.flatMap(e => e.platforms)])];
  selBox.innerHTML =
    `<select data-f="campaign" aria-label="Campaign" class="${f.campaign ? 'on' : ''}">${opt('', 'All campaigns', f.campaign)}${db.campaigns.map(c => opt(c.id, c.name, f.campaign)).join('')}</select>` +
    `<select data-f="platform" aria-label="Platform" class="${f.platform ? 'on' : ''}">${opt('', 'All platforms', f.platform)}${plats.map(p => opt(p, p, f.platform)).join('')}</select>` +
    `<select data-f="format" aria-label="Format" class="${f.format ? 'on' : ''}">${opt('', 'All formats', f.format)}${fmts.map(p => opt(p, p, f.format)).join('')}</select>` +
    (filtersOn() ? `<button type="button" class="lnk" id="clearF">Clear filters</button>` : '');
}

function itemHTML(e, kind, today, full) {
  const s = SMAP[e.stage];
  if (kind === 'due') {
    const late = e.deadline < today;
    return `<button type="button" class="it due${late ? ' late' : ''}" data-id="${e.id}" data-kind="due" style="--c:${s.c}" title="${late ? 'Overdue' : 'Deadline'}: ${esc(e.title)}. Drag to move the deadline."><span class="t"><b>${late ? 'Overdue' : 'Due'}</b> ${esc(e.title)}</span></button>`;
  }
  const c = C(e.campaign), m = M(e.assignee);
  let tm = '';
  if (e.publishAt != null) { const p = zp(e.publishAt, NJ); tm = `<i class="s">${tShort(p.h, p.mi)}</i><i class="l">${full ? fmtDay(pubKey(e)) + ', ' : ''}${t12(p.h, p.mi)}</i>`; }
  else if (full) tm = `<i class="l">${e.deadline ? 'Due ' + fmtDay(e.deadline) : 'No date yet'}</i>`;
  const tip = [e.title, s.name, c?.name, e.platforms.join(', '), m?.name].filter(Boolean).join(' · ');
  const r3 = (c ? `<span class="tag">${esc(c.name)}</span>` : '') + (e.format ? `<span class="fmt">${esc(e.format)}</span>` : '') + (e.platforms.length ? `<span class="icons">${e.platforms.map(pi).join('')}</span>` : '');
  return `<button type="button" class="it${full ? ' full' : ''}${e.stage === 'pub' ? ' done' : ''}" data-id="${e.id}" data-kind="pub" style="--c:${s.c};${c ? `--cc:${c.color}` : ''}" title="${esc(tip)}"><span class="tm">${tm}</span>${m ? `<i class="av" style="--a:${m.color}" title="${esc(m.name)}">${esc(ini(m.name))}</i>` : ''}<span class="t">${esc(e.title)}</span><span class="r3">${r3}</span></button>`;
}

function dayMaps() {
  const pub = {}, due = {};
  for (const e of db.entries) {
    if (!passes(e)) continue;
    const k = pubKey(e);
    if (k) (pub[k] || (pub[k] = [])).push(e);
    if (e.deadline && e.stage !== 'pub' && e.deadline !== k) (due[e.deadline] || (due[e.deadline] = [])).push(e);
  }
  for (const k in pub) pub[k].sort((a, b) => a.publishAt - b.publishAt);
  return { pub, due };
}

function renderGrid(dir = 0) {
  const g = gridInfo(), fr = focusRow(g), today = todayKey(), wk = ui.view === 'week';
  const { pub, due } = dayMaps();
  let h = '';
  for (let i = 0; i < g.rows * 7; i++) {
    const k = addD(g.start, i), r = Math.floor(i / 7), d = +k.slice(8);
    const cls = ['cell', k.slice(0, 7) !== ui.gridMonth && 'out', k === today && 'today', k === ui.focus && 'sel', wk && r !== fr && 'fold'].filter(Boolean).join(' ');
    const items = (pub[k] || []).map(e => itemHTML(e, 'pub', today)).join('') + (due[k] || []).map(e => itemHTML(e, 'due', today)).join('');
    h += `<div class="${cls}" data-day="${k}" data-row="${r}"><div class="hd"><span class="num">${d === 1 ? `<small>${MON[+k.slice(5, 7) - 1]}</small>` : ''}${d}</span><button type="button" class="add" data-add="${k}" aria-label="Quick add on ${fmtLong(k)}" title="Quick add">+</button></div><div class="list">${items}</div></div>`;
  }
  grid.style.transition = 'none';
  grid.innerHTML = h;
  grid.classList.toggle('wk', wk);
  grid.style.gridTemplateRows = rowsCss(g, fr);
  void grid.offsetHeight;
  grid.style.transition = '';
  if (dir && !reduceMotion.matches) {
    grid.animate(wk
      ? [{ opacity: 0, transform: `translateY(${dir * 18}px)` }, { opacity: 1, transform: 'none' }]
      : [{ opacity: 0, transform: `translateX(${dir * 26}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
  }
  fit();
}

/* Month cells: hide what does not fit and offer "+n more", which opens that week */
let fitT = 0;
function fit() {
  for (const l of $$('.list', grid)) {
    l.querySelector('.more')?.remove();
    for (const it of l.children) it.classList.remove('hide');
  }
  if (ui.view !== 'month' || narrow.matches) return;
  for (const l of $$('.list', grid)) {
    if (l.scrollHeight <= l.clientHeight + 1) continue;
    const lim = l.clientHeight - 22;
    let n = 0;
    for (const it of l.children) { if (it.classList.contains('quick')) continue; if (n || it.offsetTop + it.offsetHeight > lim) { it.classList.add('hide'); n++; } }
    if (n) l.insertAdjacentHTML('beforeend', `<button type="button" class="more" data-more="${l.parentNode.dataset.day}">+${n} more</button>`);
  }
}
const gridObserver = new ResizeObserver(() => { clearTimeout(fitT); fitT = setTimeout(fit, 80); });
gridObserver.observe(grid);

function renderSide() {
  const today = todayKey();
  const un = db.entries.filter(e => e.publishAt == null && passes(e)).sort((a, b) => (a.deadline || '9').localeCompare(b.deadline || '9') || b.updated - a.updated);
  tray.innerHTML = `<div class="sd-hd"><h2>Unscheduled<small>${un.length}</small></h2><button type="button" class="lnk" data-new="tray">Add</button></div>
    <p class="hint">${un.length ? 'Drag a piece onto a day to schedule it.' : 'Pieces without a publish date wait here. Drop a scheduled piece here to take it off the calendar.'}</p>
    <div class="tl">${un.map(e => itemHTML(e, 'pub', today, true)).join('')}</div>`;
  const { pub, due } = dayMaps();
  const day = [...(pub[ui.focus] || []).map(e => itemHTML(e, 'pub', today, true)), ...(due[ui.focus] || []).map(e => itemHTML(e, 'due', today))];
  agenda.innerHTML = `<div class="sd-hd"><h2>${esc(fmtLong(ui.focus))}</h2><button type="button" class="lnk" data-new="${ui.focus}">Add</button></div><div class="tl">${day.join('') || '<p class="hint">Nothing on this day.</p>'}</div>`;
}

function renderResults() {
  const s = ui.q;
  if (!s) { results.hidden = true; return; }
  const list = db.entries.filter(e => matchQ(e, s)).sort((a, b) => (b.publishAt ?? 0) - (a.publishAt ?? 0)).slice(0, 10);
  results.hidden = false;
  results.innerHTML = list.length
    ? list.map(e => `<button type="button" data-open="${e.id}"><i style="--c:${SMAP[e.stage].c}"></i><span>${esc(e.title)}</span><small>${e.publishAt != null ? fmtDay(pubKey(e)) : 'Unscheduled'}</small></button>`).join('')
    : `<p>Nothing matches “${esc(q.value.trim())}”.</p>`;
}

/* ---------- View switching and navigation ---------- */
function setView(v) {
  if (v === ui.view) return;
  ui.view = v; save();
  const g = gridInfo();
  if (rowOf(ui.focus, g) < 0) { ui.focus = ui.gridMonth + '-01'; }
  const fr = focusRow(g);
  if (v === 'week') fit();
  grid.classList.toggle('wk', v === 'week');
  for (const c of $$('.cell', grid)) { c.classList.toggle('fold', v === 'week' && +c.dataset.row !== fr); c.classList.toggle('sel', c.dataset.day === ui.focus); }
  grid.style.gridTemplateRows = rowsCss(g, fr);
  renderTitle();
  clearTimeout(fitT);
  if (v === 'month') fitT = setTimeout(fit, reduceMotion.matches ? 0 : 760);
}
function step(dir) {
  if (ui.view === 'month') {
    const [y, m] = ui.gridMonth.split('-').map(Number);
    ui.gridMonth = dk(new Date(Date.UTC(y, m - 1 + dir, 1))).slice(0, 7);
    const t = todayKey();
    ui.focus = t.startsWith(ui.gridMonth) ? t : ui.gridMonth + '-01';
    renderTitle(); renderGrid(dir); renderSide();
    return;
  }
  ui.focus = addD(ui.focus, 7 * dir);
  const g = gridInfo();
  if (rowOf(ui.focus, g) < 0) { ui.gridMonth = ui.focus.slice(0, 7); renderTitle(); renderGrid(dir); renderSide(); return; }
  const fr = focusRow(g);
  for (const c of $$('.cell', grid)) { c.classList.toggle('fold', +c.dataset.row !== fr); c.classList.toggle('sel', c.dataset.day === ui.focus); }
  grid.style.gridTemplateRows = rowsCss(g, fr);
  renderTitle(); renderSide();
}
function goTo(k, dir = 0) {
  ui.focus = k;
  ui.gridMonth = k.slice(0, 7);
  renderTitle(); renderGrid(dir); renderSide();
}
function selectDay(k) {
  ui.focus = k;
  for (const c of $$('.cell', grid)) c.classList.toggle('sel', c.dataset.day === k);
  renderSide();
}

/* ---------- Quick add inside a day ---------- */
function quickAdd(k) {
  const cell = grid.querySelector(`[data-day="${k}"]`);
  if (!cell) return;
  selectDay(k);
  cell.querySelector('.quick')?.remove();
  const inp = document.createElement('input');
  inp.className = 'quick';
  inp.placeholder = 'Title, then Enter';
  inp.setAttribute('aria-label', `New piece on ${fmtLong(k)}`);
  cell.querySelector('.list').prepend(inp);
  inp.focus();
  let done = false;
  const finish = ok => {
    if (done) return; done = true;
    const t = inp.value.trim();
    inp.remove();
    if (ok && t) {
      const [y, m, d] = k.split('-').map(Number);
      commit(`Added “${t}” to ${fmtDay(k)}`, () => db.entries.push({ id: uid(), title: t.slice(0, 200), campaign: null, format: '', platforms: [], assignee: null, stage: 'idea', deadline: null, publishAt: toUtc(y, m, d, 10, 0, NJ), notes: [], created: Date.now(), updated: Date.now() }));
    }
  };
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); finish(true); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); finish(false); }
  });
  inp.addEventListener('blur', () => finish(true));
}

/* ---------- Sheet ---------- */
let sheetMode = null, editId = null, draft = null, lastFocus = null;
function openSheet(mode, arg) {
  if (!sheetMode) lastFocus = document.activeElement;
  sheetMode = mode;
  document.body.classList.add('open');
  sheet.setAttribute('aria-hidden', 'false');
  renderSheet(arg);
  setTimeout(() => (sheet.querySelector('[autofocus]') || sheet.querySelector('input,textarea,button'))?.focus(), 60);
}
function formState() {
  return JSON.stringify([...$$('input,select,textarea', sheet)].map(i => i.type === 'checkbox' || i.type === 'radio' ? i.checked : i.value).concat(draft ? draft.notes.map(n => n.text + n.done) : []));
}
function requestClose() {
  if (sheetMode === 'edit' && draft && $('#f-ft') && formState() !== draft.initial) {
    $('#f-ft').innerHTML = `<div class="confirm"><p>Discard your changes?</p><button type="button" class="btn pri sm" id="f-discard">Discard</button><button type="button" class="btn sm" id="f-keep">Keep editing</button></div>`;
    $('#f-keep').focus();
    return;
  }
  closeSheet();
}
function closeSheet() {
  sheetMode = null; editId = null; draft = null;
  document.body.classList.remove('open');
  sheet.setAttribute('aria-hidden', 'true');
  if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
}
function renderSheet(arg) {
  if (sheetMode === 'edit') sheet.innerHTML = editorHTML(arg);
  else if (sheetMode === 'team') sheet.innerHTML = teamHTML();
  else if (sheetMode === 'campaigns') sheet.innerHTML = campaignsHTML();
  else if (sheetMode === 'data') sheet.innerHTML = dataHTML();
  if (sheetMode === 'edit') { sizeTitle(); renderNotes(); renderTips(); updateConv(); draft.initial = formState(); }
}
const head = (label) => `<div class="sh-hd"><span>${label}</span><button type="button" class="x" data-close aria-label="Close" title="Close (Esc)"><svg viewBox="0 0 16 16" width="16" height="16"><path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.5"/></svg></button></div>`;

/* Editor */
function openEditor(id) { const e = E(id); if (!e) return; openSheet('edit', { id }); }
function openNew(day) { openSheet('edit', { day }); }

function editorHTML({ id, day }) {
  const e = id ? E(id) : null;
  editId = e ? e.id : null;
  const src = e || { title: '', stage: 'idea', campaign: null, format: '', platforms: [], assignee: null, deadline: null, publishAt: day && day !== 'tray' ? toUtc(...day.split('-').map(Number), 10, 0, NJ) : null, notes: [] };
  draft = { notes: src.notes.map(n => ({ ...n })), zone: 'nj', adding: false };
  let pd = '', pt = '';
  if (src.publishAt != null) { const p = zp(src.publishAt, NJ); pd = key(p.y, p.m, p.d); pt = `${pad(p.h)}:${pad(p.mi)}`; }
  const plats = [...new Set([...PLATFORMS, ...src.platforms, ...db.insights.map(i => i.platform)])];
  const fmts = [...new Set([...FORMATS, ...(src.format ? [src.format] : [])])];
  return `<form id="ef" class="sheet-form" novalidate style="display:contents">
  ${head(e ? 'Edit piece' : 'New piece')}
  <div class="sh-bd">
    <textarea id="f-title" class="ttl" rows="1" placeholder="Working title" maxlength="200" autofocus>${esc(src.title)}</textarea>
    <p class="err" id="f-err" hidden></p>
    <fieldset class="f"><legend>Stage</legend><div class="opts">${STAGES.map(s => `<label><input type="radio" name="stage" value="${s.id}"${s.id === src.stage ? ' checked' : ''}><span class="c" style="--c:${s.c}">${s.name}</span></label>`).join('')}</div></fieldset>
    <div class="two">
      <label class="f"><span>Campaign</span><input id="f-camp" class="line" list="dl-camp" value="${esc(C(src.campaign)?.name || '')}" placeholder="None" autocomplete="off" maxlength="80"><datalist id="dl-camp">${db.campaigns.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label>
      <label class="f"><span>Format</span><select id="f-format" class="line"><option value="">Not set</option>${fmts.map(f => `<option${f === src.format ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select></label>
    </div>
    <fieldset class="f"><legend>Platforms</legend><div class="opts" id="f-plats">${plats.map(p => `<label><input type="checkbox" name="plat" value="${esc(p)}"${src.platforms.includes(p) ? ' checked' : ''}><span>${pi(p)}${esc(p)}</span></label>`).join('')}</div></fieldset>
    <fieldset class="f"><legend>Assigned to</legend><div class="opts" id="f-ppl">${pplHTML(src.assignee)}</div>
      <div class="inline-add" id="f-addp" hidden><input id="f-pname" class="line" placeholder="Name" maxlength="80"><input id="f-prole" class="line" placeholder="Role" maxlength="80"><button type="button" class="btn sm" id="f-padd">Add</button><button type="button" class="lnk" id="f-pcancel">Cancel</button></div>
      <button type="button" class="lnk" id="f-pshow" style="justify-self:start">Add a person</button>
    </fieldset>
    <div class="two">
      <label class="f"><span>Deadline</span><input type="date" id="f-due" class="line" value="${src.deadline || ''}"></label>
      <div class="f"><span class="lab">Publish<span class="zsw" id="f-zone" role="group" aria-label="Time entered in"><button type="button" data-z="nj" aria-pressed="true">New Jersey</button><button type="button" data-z="del" aria-pressed="false">New Delhi</button><button type="button" id="f-clear" title="Remove the publish date">Clear</button></span></span>
        <div class="dt"><input type="date" id="f-pd" class="line" value="${pd}" aria-label="Publish date"><input type="time" id="f-pt" class="line" value="${pt}" step="300" aria-label="Publish time"></div>
        <div class="conv" id="f-conv"></div>
      </div>
    </div>
    <div id="f-tips"></div>
    <div class="f"><span class="lab">Notes<small id="f-ncount"></small></span>
      <ul class="notes" id="f-notes"></ul>
      <div class="note-add"><input id="f-note" placeholder="Add a note and press Enter" maxlength="1000" aria-label="Add a note"></div>
    </div>
    ${e ? `<p class="meta">Added ${fmtStamp(e.created)} · Last edited ${fmtStamp(e.updated)}</p>` : ''}
  </div>
  <div class="sh-ft" id="f-ft">${footHTML(!!e)}</div>
  </form>`;
}
const footHTML = isEdit => `<button class="btn pri" type="submit" title="Ctrl Enter">${isEdit ? 'Save' : 'Add to calendar'}</button><button class="btn" type="button" data-close>Cancel</button><span class="sp"></span>${isEdit ? `<button type="button" class="lnk" id="f-dup" title="Save, then make a copy">Duplicate</button><button type="button" class="lnk danger" id="f-del">Delete</button>` : ''}`;
function pplHTML(sel) {
  return `<label><input type="radio" name="who" value=""${!sel ? ' checked' : ''}><span>Nobody yet</span></label>` +
    db.members.map(m => `<label><input type="radio" name="who" value="${m.id}"${m.id === sel ? ' checked' : ''}><span><i class="av" style="--a:${m.color}">${esc(ini(m.name))}</i>${esc(m.name)}</span></label>`).join('');
}
function sizeTitle() { const t = $('#f-title'); if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }

function renderNotes() {
  const ul = $('#f-notes'); if (!ul) return;
  ul.innerHTML = draft.notes.map(n => `<li data-n="${n.id}" class="${n.done ? 'done' : ''}"><button type="button" class="ck" data-nck aria-label="${n.done ? 'Mark as open' : 'Strike through'}" title="${n.done ? 'Mark as open' : 'Strike through'}"></button><button type="button" class="tx" data-ned title="Click to edit">${esc(n.text)}</button><button type="button" class="rm" data-nrm aria-label="Remove note" title="Remove"><svg viewBox="0 0 16 16" width="12" height="12"><path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.5"/></svg></button></li>`).join('');
  const open = draft.notes.filter(n => !n.done).length;
  $('#f-ncount').textContent = draft.notes.length ? `${open} open of ${draft.notes.length}` : '';
}
function addNotes(text) {
  const parts = text.split(/\r?\n/).map(t => t.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  for (const t of parts) draft.notes.push({ id: uid(), text: t.slice(0, 1000), done: false });
  renderNotes();
}
function editNote(li) {
  const n = draft.notes.find(x => x.id === li.dataset.n); if (!n) return;
  const tx = li.querySelector('.tx');
  const inp = document.createElement('input');
  inp.value = n.text; inp.maxLength = 1000; inp.setAttribute('aria-label', 'Edit note');
  tx.replaceWith(inp); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length);
  let done = false;
  const finish = ok => {
    if (done) return; done = true;
    if (ok) { const v = inp.value.trim(); if (v) n.text = v; else draft.notes = draft.notes.filter(x => x !== n); }
    renderNotes();
  };
  inp.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); finish(true); $('#f-note')?.focus(); }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); finish(false); }
  });
  inp.addEventListener('blur', () => finish(true));
}

function selectedPlatforms() { return $$('#f-plats input:checked').map(i => i.value); }
function renderTips() {
  const box = $('#f-tips'); if (!box) return;
  const ps = selectedPlatforms();
  if (!ps.length) { box.innerHTML = ''; return; }
  const withTips = ps.filter(p => db.insights.some(i => i.platform === p));
  const missing = ps.filter(p => !withTips.includes(p));
  box.innerHTML = `<div class="tips"><h4><span>Do's and don'ts</span><span>${esc(ps.join(', '))}</span></h4>${withTips.map(p => {
    const list = db.insights.filter(i => i.platform === p);
    const items = [...list.filter(i => i.kind === 'do').map(i => `<li>${esc(i.text)}</li>`), ...list.filter(i => i.kind === 'dont').map(i => `<li class="no">${esc(i.text)}</li>`)].join('');
    return `<div class="tp">${pi(p)}<ul>${items}</ul></div>`;
  }).join('')}${missing.length ? `<p class="muted" style="margin:${withTips.length ? '8px' : '0'} 0 0;font-size:12.5px">Nothing saved for ${esc(missing.join(', '))} yet. Add tips under Insights.</p>` : ''}</div>`;
}

function readWhen() {
  const pd = $('#f-pd').value, pt = $('#f-pt').value;
  if (!pd) return null;
  const [y, m, d] = pd.split('-').map(Number);
  const [h, mi] = (pt || '10:00').split(':').map(Number);
  return toUtc(y, m, d, h, mi, ZONE[draft.zone].tz);
}
function updateConv() {
  const el = $('#f-conv'); if (!el) return;
  const t = readWhen();
  if (t == null) { el.textContent = $('#f-pt').value ? 'Add a date to schedule this.' : 'Leave empty to keep it unscheduled.'; return; }
  const other = draft.zone === 'nj' ? 'del' : 'nj';
  el.textContent = `${ZONE[other].name}: ${fmtMoment(t, ZONE[other].tz)}`;
}
function switchZone(z) {
  if (z === draft.zone) return;
  const t = readWhen();
  draft.zone = z;
  $$('#f-zone button').forEach(b => b.setAttribute('aria-pressed', b.dataset.z === z));
  if (t != null) { const p = zp(t, ZONE[z].tz); $('#f-pd').value = key(p.y, p.m, p.d); $('#f-pt').value = `${pad(p.h)}:${pad(p.mi)}`; }
  updateConv();
}

function formErr(msg) { const el = $('#f-err'); el.textContent = msg; el.hidden = false; }
function saveEditor() {
  const title = $('#f-title').value.replace(/\s+/g, ' ').trim();
  if (!title) { formErr('Give the piece a title.'); $('#f-title').focus(); return null; }
  if ($('#f-pt').value && !$('#f-pd').value) { formErr('Add a publish date, or clear the time.'); $('#f-pd').focus(); return null; }
  const pending = $('#f-note').value.trim();
  if (pending) addNotes(pending);
  const cname = $('#f-camp').value.replace(/\s+/g, ' ').trim();
  const data = {
    title,
    stage: sheet.querySelector('input[name=stage]:checked')?.value || 'idea',
    format: $('#f-format').value,
    platforms: selectedPlatforms(),
    assignee: sheet.querySelector('input[name=who]:checked')?.value || null,
    deadline: $('#f-due').value || null,
    publishAt: readWhen(),
    notes: draft.notes.map(n => ({ ...n })),
    updated: Date.now()
  };
  const isNew = !editId;
  let id = editId;
  commit(isNew ? `Added “${title}”` : `Saved “${title}”`, () => {
    let cid = null;
    if (cname) {
      let c = db.campaigns.find(x => x.name.toLowerCase() === cname.toLowerCase());
      if (!c) { c = { id: uid(), name: cname, color: CAMP_SW[db.campaigns.length % CAMP_SW.length] }; db.campaigns.push(c); }
      cid = c.id;
    }
    data.campaign = cid;
    if (isNew) { id = uid(); db.entries.push({ id, created: Date.now(), ...data }); }
    else Object.assign(E(id), data);
  });
  return id;
}

/* Team */
function teamHTML() {
  const cnt = id => db.entries.filter(e => e.assignee === id).length;
  return `${head('Team')}<div class="sh-bd">
    <h2 class="sh-t">Team profiles</h2>
    <p class="muted" style="margin:0">Add people once. They show up in every piece's editor, ready to assign.</p>
    <form class="addrow" id="tm-add"><input id="tm-name" class="line" placeholder="Name" maxlength="80" autofocus><input id="tm-role" class="line" placeholder="Role, e.g. Video editor" maxlength="80"><button class="btn pri" type="submit">Add person</button></form>
    <ul class="rows">${db.members.map(m => `<li data-m="${m.id}">
      <button type="button" class="av lg" data-recolor style="--a:${m.color}" title="Change colour">${esc(ini(m.name))}</button>
      <div class="who"><b>${esc(m.name)}</b><span>${esc(m.role || 'No role')} · ${plural(cnt(m.id), 'piece')}</span></div>
      <div class="acts"><button type="button" class="lnk" data-medit>Edit</button><button type="button" class="lnk danger" data-mdel>Remove</button></div></li>`).join('') || '<li class="muted">No profiles yet.</li>'}</ul></div>`;
}
/* Campaigns */
function campaignsHTML() {
  return `${head('Campaigns')}<div class="sh-bd">
    <h2 class="sh-t">Campaigns</h2>
    <p class="muted" style="margin:0">A campaign groups pieces under one tag. Typing a new name in a piece also creates one.</p>
    <form class="addrow" id="cp-add"><input id="cp-name" class="line" placeholder="Campaign name" maxlength="80" autofocus><button class="btn pri" type="submit">Add campaign</button></form>
    <ul class="rows">${db.campaigns.map(c => {
      const list = db.entries.filter(e => e.campaign === c.id);
      const bar = list.length ? STAGES.map(s => { const n = list.filter(e => e.stage === s.id).length; return n ? `<i style="--c:${s.c};width:${n / list.length * 100}%" title="${s.name}: ${n}"></i>` : ''; }).join('') : '';
      return `<li data-c="${c.id}" style="--cc:${c.color}">
      <button type="button" class="sw" data-crecolor title="Change colour" aria-label="Change colour"></button>
      <div class="who"><span class="tag" style="justify-self:start">${esc(c.name)}</span><span>${plural(list.length, 'piece')}${list.length ? ` · ${list.filter(e => e.stage === 'pub').length} published` : ''}</span></div>
      <div class="acts"><button type="button" class="lnk" data-cshow>Show on calendar</button><button type="button" class="lnk" data-cedit>Rename</button><button type="button" class="lnk danger" data-cdel>Remove</button></div>
      ${bar ? `<div class="stack">${bar}</div>` : ''}</li>`;
    }).join('') || '<li class="muted">No campaigns yet.</li>'}</ul></div>`;
}
/* Data */
let pendingImport = null;
function dataHTML() {
  return `${head('Import / export')}<div class="sh-bd">
    <section class="blk"><h3>Export</h3><p>${plural(db.entries.length, 'piece')}, ${plural(db.members.length, 'profile')}, ${plural(db.campaigns.length, 'campaign')} and ${plural(db.insights.length, 'insight')} in one JSON file.</p>
      <div class="row"><button type="button" class="btn pri" id="dx-dl">Download JSON</button><button type="button" class="btn" id="dx-copy">Copy JSON</button></div></section>
    <section class="blk"><h3>Import</h3><p>Load a JSON file exported from this calendar.</p>
      <div class="row"><label class="btn" for="dx-file" tabindex="0">Choose file</label><input type="file" id="dx-file" accept=".json,application/json" hidden></div>
      <details><summary>Paste JSON instead</summary><textarea id="dx-paste" rows="6" aria-label="Paste JSON"></textarea><button type="button" class="btn" id="dx-read">Read pasted JSON</button></details>
      <div id="dx-pending">${pendingHTML()}</div></section>
    <section class="blk"><h3>Storage</h3><p>Everything is saved in this browser on this device${savedAt ? `, last at ${t12(zp(savedAt, NJ).h, zp(savedAt, NJ).mi)} ET` : ''}. Export a copy to move it to another browser or share it with the team.</p>
      <div id="dx-wipe-box"><button type="button" class="lnk danger" id="dx-wipe">Erase all data</button></div></section>
  </div>`;
}
function pendingHTML() {
  if (!pendingImport) return '';
  if (pendingImport.error) return `<p class="err">${esc(pendingImport.error)}</p>`;
  const d = pendingImport.data;
  return `<div class="pending" style="margin-top:14px"><p>Found ${plural(d.entries.length, 'piece')}, ${plural(d.members.length, 'profile')}, ${plural(d.campaigns.length, 'campaign')} and ${plural(d.insights.length, 'insight')}.</p><button type="button" class="btn pri sm" id="dx-merge">Merge</button><button type="button" class="btn sm" id="dx-replace">Replace all</button><button type="button" class="lnk" id="dx-cancel">Cancel</button></div>`;
}
function exportJSON() {
  return JSON.stringify({ app: 'production-calendar', version: 2, exportedAt: new Date().toISOString(), calendarTimeZone: NJ, entries: db.entries.map(e => ({ ...e, publishAt: e.publishAt == null ? null : new Date(e.publishAt).toISOString() })), members: db.members, campaigns: db.campaigns, insights: db.insights }, null, 2);
}
function readImport(text) {
  try { const d = clean(JSON.parse(text)); pendingImport = d ? { data: d } : { error: 'This doesn’t look like a calendar export. It needs an "entries" list.' }; }
  catch { pendingImport = { error: 'That isn’t valid JSON.' }; }
  const box = $('#dx-pending'); if (box) box.innerHTML = pendingHTML();
}
function mergeById(a, b) { const m = new Map(a.map(x => [x.id, x])); for (const x of b) m.set(x.id, x); return [...m.values()]; }
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------- Insights page ---------- */
let insPending = null, insFormOpen = false, insKind = 'do', insPlatLast = '';
function insPlatforms() { return [...new Set(db.insights.map(i => i.platform))].sort((a, b) => PLATFORMS.indexOf(a) - PLATFORMS.indexOf(b) || a.localeCompare(b)); }
function renderInsights() {
  const plats = insPlatforms();
  if (ui.insPlat && !plats.includes(ui.insPlat)) ui.insPlat = '';
  const show = ui.insPlat ? [ui.insPlat] : plats;
  const allPlats = [...new Set([...PLATFORMS, ...plats])];
  insEl.innerHTML = `<div class="ins-head"><div><h1>Insights</h1><p>Do's and don'ts for each platform. When you pick a platform for a piece, its list appears in the editor above the notes.</p></div>
    <div class="act"><label class="btn" for="ins-file" tabindex="0">Import CSV</label><input type="file" id="ins-file" accept=".csv,text/csv,.tsv,text/tab-separated-values" hidden><button type="button" class="btn pri" id="ins-toggle">${insFormOpen ? 'Close' : 'Add insight'}</button></div></div>
    ${insPending ? (insPending.error ? `<div class="pending"><p class="err" style="margin:0">${esc(insPending.error)}</p><button type="button" class="lnk" id="ins-cancel">Dismiss</button></div>` : `<div class="pending"><p>Found ${plural(insPending.list.length, 'tip')} for ${esc([...new Set(insPending.list.map(i => i.platform))].join(', '))}${insPending.dupes ? `. ${plural(insPending.dupes, 'tip')} already saved will be skipped` : ''}.</p><button type="button" class="btn pri sm" id="ins-merge">Add them</button><button type="button" class="btn sm" id="ins-replace">Replace all insights</button><button type="button" class="lnk" id="ins-cancel">Cancel</button></div>`) : ''}
    <form class="ins-add" id="ins-form"${insFormOpen ? '' : ' hidden'}>
      <label>Platform<input id="ins-p" class="line" list="dl-plat" value="${esc(insPlatLast || ui.insPlat)}" placeholder="Instagram" maxlength="40" required><datalist id="dl-plat">${allPlats.map(p => `<option value="${esc(p)}">`).join('')}</datalist></label>
      <div class="dd" role="radiogroup" aria-label="Do or don't"><label><input type="radio" name="ins-k" value="do"${insKind === 'do' ? ' checked' : ''}>Do</label><label><input type="radio" name="ins-k" value="dont"${insKind === 'dont' ? ' checked' : ''}>Don't</label></div>
      <label class="grow">Tip<input id="ins-t" class="line" placeholder="Hook in the first second" maxlength="600" required></label>
      <button class="btn pri" type="submit">Add</button>
    </form>
    ${plats.length ? `<div class="ptabs"><button type="button" data-ip="" aria-pressed="${!ui.insPlat}">All platforms</button>${plats.map(p => `<button type="button" data-ip="${esc(p)}" aria-pressed="${ui.insPlat === p}">${pi(p)}${esc(p)}</button>`).join('')}</div>
      ${show.map(p => {
        const list = db.insights.filter(i => i.platform === p);
        const col = (k, label) => { const l = list.filter(i => i.kind === k); return `<div><h3>${label}<small>${l.length}</small></h3><ul class="rule-list${k === 'dont' ? ' no' : ''}">${l.map(i => `<li data-ins="${i.id}"><span class="tx">${esc(i.text)}</span><span class="acts"><button type="button" data-iedit>Edit</button><button type="button" data-iswap>Move to ${k === 'do' ? "don'ts" : "do's"}</button><button type="button" data-idel>Delete</button></span></li>`).join('') || '<li class="muted" style="border:0">None yet.</li>'}</ul></div>`; };
        return `<section class="psec"><h2>${pi(p)}${esc(p)}</h2><div class="cols">${col('do', "Do's")}${col('dont', "Don'ts")}</div></section>`;
      }).join('')}`
    : `<div class="empty"><p>No insights yet. Import a CSV or add them one at a time. Either of these layouts works, with one row per tip or one row per platform:</p><pre>Platform,Do,Don't
Instagram,Hook in the first second,Post the same cut as TikTok
TikTok,Use native text and sounds,Add a long branded intro</pre><pre>Platform,Type,Tip
YouTube,Do,Put the product name in the title
YouTube,Don't,Hide the price until the end</pre></div>`}`;
  const tabs = $$('.views a');
  tabs.forEach(a => a.classList.toggle('on', a.dataset.viewLink === ui.page));
}

function parseCSV(t, delim) {
  const rows = []; let row = [], f = '', inQ = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inQ) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else inQ = false; } else f += c; }
    else if (c === '"') inQ = true;
    else if (c === delim) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim()));
}
function csvInsights(text) {
  text = text.replace(/^\uFEFF/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const count = ch => first.split(ch).length;
  const delim = count('\t') > count(',') ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows = parseCSV(text, delim);
  const help = 'Use a header row with a Platform column, plus either Do and Don\'t columns, or Type and Tip columns.';
  if (rows.length < 2) return { error: 'The file needs a header row and at least one tip. ' + help };
  const norm = s => (s || '').toLowerCase().replace(/[^a-z]/g, '');
  const h = rows[0].map(norm);
  const find = names => h.findIndex(x => names.includes(x));
  const pI = find(['platform', 'platforms', 'channel', 'network', 'social', 'socialmedia', 'site']);
  const doI = find(['do', 'dos', 'does', 'todo']);
  const dontI = find(['dont', 'donts', 'donot', 'avoid', 'dontdo', 'nottodo']);
  const typeI = find(['type', 'kind', 'category', 'dodont', 'doordont', 'rule', 'dosdonts']);
  const textI = find(['text', 'tip', 'tips', 'insight', 'insights', 'guideline', 'guidelines', 'note', 'notes', 'description', 'advice', 'detail', 'details', 'content', 'point']);
  if (pI < 0 || (doI < 0 && dontI < 0 && (typeI < 0 || textI < 0))) return { error: 'Couldn’t find the right columns. ' + help };
  const split = v => (v || '').split(/\r?\n/).map(x => x.replace(/^\s*([-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);
  const kindOf = v => { const n = norm(v); if (/^(dont|donot|avoid|no|never|bad|nottodo)/.test(n)) return 'dont'; if (/^(do|yes|good|best|todo)/.test(n)) return 'do'; return null; };
  const list = []; let last = '';
  for (const r of rows.slice(1)) {
    let p = (r[pI] || '').trim() || last; last = p;
    if (!p) continue;
    p = canonPlatform(p).slice(0, 40);
    if (doI >= 0 || dontI >= 0) {
      for (const [i, k] of [[doI, 'do'], [dontI, 'dont']]) if (i >= 0) for (const t of split(r[i])) list.push({ platform: p, kind: k, text: t.slice(0, 600) });
    } else {
      const k = kindOf(r[typeI]);
      for (const t of split(r[textI])) if (k) list.push({ platform: p, kind: k, text: t.slice(0, 600) });
    }
  }
  if (!list.length) return { error: 'No tips found under those columns. ' + help };
  const sig = i => `${i.platform}|${i.kind}|${i.text.toLowerCase()}`;
  const have = new Set(db.insights.map(sig));
  const seen = new Set(); let dupes = 0;
  const fresh = list.filter(i => { const s = sig(i); if (have.has(s)) { dupes++; return false; } if (seen.has(s)) return false; seen.add(s); return true; });
  return { list: list, fresh, dupes };
}

/* ---------- Toast ---------- */
let toastT = 0;
function toast(msg, withUndo) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${withUndo ? '<button type="button" id="toast-undo">Undo</button>' : ''}`;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), withUndo ? 6000 : 3200);
}
toastEl.addEventListener('click', ev => { if (ev.target.id === 'toast-undo') { toastEl.classList.remove('on'); undo(); } });

/* ---------- Drag and drop (mouse, pen, and long-press on touch) ---------- */
let drag = null, suppressClick = false;
document.addEventListener('pointerdown', ev => {
  const it = ev.target.closest('.it[data-id]');
  if (!it || ev.button > 0 || sheet.contains(it)) return;
  drag = { it, id: it.dataset.id, kind: it.dataset.kind, x: ev.clientX, y: ev.clientY, on: false, touch: ev.pointerType !== 'mouse', target: null };
  if (drag.touch) { const d = drag; d.timer = setTimeout(() => { if (drag === d) startDrag(ev.clientX, ev.clientY); }, 330); }
});
document.addEventListener('pointermove', ev => {
  if (!drag) return;
  const dist = Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y);
  if (!drag.on) {
    if (drag.touch) { if (dist > 8) { clearTimeout(drag.timer); drag = null; } return; }
    if (dist < 5) return;
    startDrag(ev.clientX, ev.clientY);
  }
  moveDrag(ev.clientX, ev.clientY);
});
document.addEventListener('pointerup', () => { if (drag) endDrag(true); });
document.addEventListener('pointercancel', () => { if (drag) endDrag(false); });
document.addEventListener('touchmove', ev => { if (drag && drag.on) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', ev => { if (ev.target.closest('.it')) ev.preventDefault(); });
document.addEventListener('click', ev => { if (suppressClick) { ev.stopPropagation(); ev.preventDefault(); suppressClick = false; } }, true);

function startDrag(x, y) {
  drag.on = true;
  const r = drag.it.getBoundingClientRect();
  drag.dx = x - r.left; drag.dy = y - r.top;
  const g = drag.it.cloneNode(true);
  g.classList.add('ghost'); g.classList.remove('hide');
  g.style.width = Math.max(r.width, 140) + 'px';
  document.body.appendChild(g);
  drag.ghost = g;
  drag.it.classList.add('lift');
  document.body.classList.add('dragging');
  moveDrag(x, y);
}
function moveDrag(x, y) {
  drag.ghost.style.transform = `translate(${x - Math.min(drag.dx, 40)}px,${y - drag.dy}px) rotate(-1.5deg)`;
  const el = document.elementFromPoint(x, y);
  const nav = el && el.closest('#prev,#next');
  if (nav && !drag.flip) { const d = drag; d.flip = setTimeout(() => { d.flip = null; if (drag === d) { step(nav.id === 'prev' ? -1 : 1); d.target = null; } }, 550); }
  else if (!nav && drag.flip) { clearTimeout(drag.flip); drag.flip = null; }
  let t = el && (el.closest('.cell[data-day]') || el.closest('.legend [data-stage]') || el.closest('[data-tray]'));
  if (t && drag.kind === 'due' && !t.dataset.day) t = null;
  if (t !== drag.target) { drag.target?.classList.remove('over'); t?.classList.add('over'); drag.target = t; }
}
function endDrag(drop) {
  const d = drag; drag = null;
  clearTimeout(d.timer); clearTimeout(d.flip);
  if (!d.on) return;
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
  d.ghost.remove(); d.it.classList.remove('lift'); d.target?.classList.remove('over');
  document.body.classList.remove('dragging');
  if (drop && d.target) dropOn(d, d.target);
}
function dropOn(d, t) {
  const e = E(d.id); if (!e) return;
  if (t.dataset.day) {
    const k = t.dataset.day;
    if (d.kind === 'due') {
      if (e.deadline === k) return;
      commit(`Deadline for “${e.title}” moved to ${fmtDay(k)}`, () => { e.deadline = k; e.updated = Date.now(); });
      return;
    }
    if (pubKey(e) === k) return;
    let h = 10, mi = 0;
    if (e.publishAt != null) { const p = zp(e.publishAt, NJ); h = p.h; mi = p.mi; }
    const [y, m, dd] = k.split('-').map(Number);
    commit(`“${e.title}” now publishes ${fmtDay(k)}, ${t12(h, mi)} ET`, () => { e.publishAt = toUtc(y, m, dd, h, mi, NJ); e.updated = Date.now(); });
  } else if (t.dataset.stage) {
    if (e.stage === t.dataset.stage) return;
    commit(`“${e.title}” moved to ${SMAP[t.dataset.stage].name}`, () => { e.stage = t.dataset.stage; e.updated = Date.now(); });
  } else if (t.hasAttribute('data-tray')) {
    if (e.publishAt == null) return;
    commit(`“${e.title}” is unscheduled`, () => { e.publishAt = null; e.updated = Date.now(); });
  }
}

/* ---------- Events: calendar ---------- */
document.addEventListener('click', ev => {
  const t = ev.target;
  if (sheet.contains(t)) return;
  const it = t.closest('.it[data-id]');
  if (it) { openEditor(it.dataset.id); return; }
  const o = t.closest('[data-open]');
  if (o) {
    const e = E(o.dataset.open); results.hidden = true;
    if (e) { if (e.publishAt != null) goTo(pubKey(e)); openEditor(e.id); }
    return;
  }
  const sh = t.closest('[data-sheet]');
  if (sh) { openSheet(sh.dataset.sheet); return; }
  if (t.closest('[data-close]')) { requestClose(); return; }
  const nw = t.closest('[data-new]');
  if (nw) { openNew(nw.dataset.new); return; }
  const more = t.closest('[data-more]');
  if (more) { selectDay(more.dataset.more); setView('week'); return; }
  const add = t.closest('[data-add]');
  if (add) { quickAdd(add.dataset.add); return; }
  const st = t.closest('.legend [data-stage]');
  if (st) { const s = st.dataset.stage; ui.f.stages.has(s) ? ui.f.stages.delete(s) : ui.f.stages.add(s); renderAll(); return; }
  if (t.id === 'clearF') { ui.f = { stages: new Set(), campaign: '', platform: '', format: '' }; ui.q = ''; q.value = ''; results.hidden = true; renderAll(); return; }
  const cell = t.closest('.cell[data-day]');
  if (cell && !t.closest('input')) { selectDay(cell.dataset.day); return; }
  if (!t.closest('.search')) results.hidden = true;
});
grid.addEventListener('dblclick', ev => {
  if (ev.target.closest('.it,button,input')) return;
  const c = ev.target.closest('.cell'); if (c) openNew(c.dataset.day);
});
selBox.addEventListener('change', ev => { const s = ev.target.closest('select[data-f]'); if (s) { ui.f[s.dataset.f] = s.value; renderAll(); } });
seg.addEventListener('click', ev => { const b = ev.target.closest('[data-v]'); if (b) setView(b.dataset.v); });
$('#prev').title = 'Previous (←). Hold a dragged piece here to flip back.';
$('#next').title = 'Next (→). Hold a dragged piece here to flip forward.';
$('#prev').addEventListener('click', () => step(-1));
$('#next').addEventListener('click', () => step(1));
$('#today').addEventListener('click', goToday);
$('#newBtn').addEventListener('click', () => openNew(null));
function goToday() { const t = todayKey(); const dir = t < ui.focus ? -1 : t > ui.focus ? 1 : 0; goTo(t, dir); }

let qT = 0;
q.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { ui.q = q.value.trim().toLowerCase(); renderAll(); renderResults(); }, 120); });
q.addEventListener('focus', () => { if (ui.q) renderResults(); });
q.addEventListener('keydown', ev => {
  if (ev.key === 'Escape') { q.value = ''; ui.q = ''; results.hidden = true; renderAll(); q.blur(); }
  if (ev.key === 'Enter') { const b = results.querySelector('[data-open]'); if (b) b.click(); }
  if (ev.key === 'ArrowDown') { ev.preventDefault(); results.querySelector('button')?.focus(); }
});
results.addEventListener('keydown', ev => {
  const b = ev.target.closest('button'); if (!b) return;
  if (ev.key === 'ArrowDown') { ev.preventDefault(); (b.nextElementSibling || b).focus(); }
  if (ev.key === 'ArrowUp') { ev.preventDefault(); (b.previousElementSibling || q).focus(); }
  if (ev.key === 'Escape') { results.hidden = true; q.focus(); }
});

/* ---------- Events: sheet ---------- */
sheet.addEventListener('click', ev => {
  const t = ev.target;
  if (t.closest('[data-close]')) { requestClose(); return; }
  if (sheetMode === 'edit') return editorClick(ev, t);
  if (sheetMode === 'team') return teamClick(t);
  if (sheetMode === 'campaigns') return campClick(t);
  if (sheetMode === 'data') return dataClick(t);
});
function editorClick(ev, t) {
  const li = t.closest('#f-notes li');
  if (li) {
    const n = draft.notes.find(x => x.id === li.dataset.n);
    if (t.closest('[data-nck]') && n) { n.done = !n.done; renderNotes(); }
    else if (t.closest('[data-nrm]') && n) { draft.notes = draft.notes.filter(x => x !== n); renderNotes(); }
    else if (t.closest('[data-ned]')) editNote(li);
    return;
  }
  if (t.id === 'f-clear') { $('#f-pd').value = ''; $('#f-pt').value = ''; updateConv(); return; }
  if (t.id === 'f-discard') { closeSheet(); return; }
  if (t.id === 'f-keep') { $('#f-ft').innerHTML = footHTML(!!editId); return; }
  const z = t.closest('#f-zone [data-z]');
  if (z) { switchZone(z.dataset.z); return; }
  if (t.id === 'f-pshow') { $('#f-addp').hidden = false; t.hidden = true; $('#f-pname').focus(); return; }
  if (t.id === 'f-pcancel') { $('#f-addp').hidden = true; $('#f-pshow').hidden = false; return; }
  if (t.id === 'f-padd') { addPersonInline(); return; }
  if (t.id === 'f-del') {
    $('#f-ft').innerHTML = `<div class="confirm"><p>Delete this piece?</p><button type="button" class="btn pri sm" id="f-del-yes">Delete</button><button type="button" class="btn sm" id="f-del-no">Keep</button></div>`;
    $('#f-del-no').focus(); return;
  }
  if (t.id === 'f-del-no') { $('#f-ft').innerHTML = footHTML(true); return; }
  if (t.id === 'f-del-yes') {
    const e = E(editId); if (!e) return closeSheet();
    const id = editId; closeSheet();
    commit(`Deleted “${e.title}”`, () => { db.entries = db.entries.filter(x => x.id !== id); });
    return;
  }
  if (t.id === 'f-dup') {
    const id = saveEditor(); if (!id) return;
    const src = E(id);
    const copy = { ...src, id: uid(), title: (src.title + ' (copy)').slice(0, 200), notes: src.notes.map(n => ({ ...n, id: uid() })), created: Date.now(), updated: Date.now() };
    commit(`Duplicated “${src.title}”`, () => db.entries.push(copy));
    renderSheet({ id: copy.id });
    setTimeout(() => { const ti = $('#f-title'); ti?.focus(); ti?.select(); }, 30);
  }
}
function addPersonInline() {
  const name = $('#f-pname').value.trim();
  if (!name) { $('#f-pname').focus(); return; }
  const m = { id: uid(), name, role: $('#f-prole').value.trim(), color: PEOPLE_SW[db.members.length % PEOPLE_SW.length] };
  commit(`Added ${name} to the team`, () => db.members.push(m), false);
  $('#f-ppl').innerHTML = pplHTML(m.id);
  $('#f-pname').value = ''; $('#f-prole').value = '';
  $('#f-addp').hidden = true; $('#f-pshow').hidden = false;
}
sheet.addEventListener('input', ev => {
  const t = ev.target;
  if (t.id === 'f-title') { sizeTitle(); $('#f-err').hidden = true; }
  if (t.id === 'f-pd' || t.id === 'f-pt') { updateConv(); $('#f-err').hidden = true; }
});
sheet.addEventListener('change', ev => {
  const t = ev.target;
  if (t.name === 'plat') renderTips();
  if (t.id === 'dx-file' && t.files[0]) { const r = new FileReader(); r.onload = () => readImport(String(r.result)); r.readAsText(t.files[0]); t.value = ''; }
});
sheet.addEventListener('paste', ev => {
  if (ev.target.id !== 'f-note') return;
  const text = ev.clipboardData?.getData('text') || '';
  if (/\n/.test(text)) { ev.preventDefault(); addNotes(text); }
});
sheet.addEventListener('keydown', ev => {
  const t = ev.target;
  if (t.id === 'f-note' && ev.key === 'Enter') { ev.preventDefault(); if (t.value.trim()) { addNotes(t.value); t.value = ''; } return; }
  if (t.id === 'f-title' && ev.key === 'Enter' && !(ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); return; }
  if ((t.id === 'f-pname' || t.id === 'f-prole') && ev.key === 'Enter') { ev.preventDefault(); addPersonInline(); return; }
  if (sheetMode === 'edit' && ev.key === 'Enter' && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); if (saveEditor()) closeSheet(); return; }
  if (sheetMode === 'edit' && ev.key === 'Enter' && t.tagName === 'INPUT' && !t.closest('.rows')) ev.preventDefault();
  if (ev.key === 'Tab') trapFocus(ev);
});
function trapFocus(ev) {
  const f = $$('a[href],button:not([disabled]),input:not([type=hidden]):not([hidden]),select,textarea,label[tabindex]', sheet).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
  else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
}
sheet.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = ev.target;
  if (f.id === 'ef') { if (saveEditor()) closeSheet(); return; }
  if (f.id === 'tm-add') {
    const name = $('#tm-name').value.trim(); if (!name) return $('#tm-name').focus();
    commit(`Added ${name}`, () => db.members.push({ id: uid(), name, role: $('#tm-role').value.trim(), color: PEOPLE_SW[db.members.length % PEOPLE_SW.length] }));
    renderSheet(); $('#tm-name').focus(); return;
  }
  if (f.id === 'cp-add') {
    const name = $('#cp-name').value.replace(/\s+/g, ' ').trim(); if (!name) return $('#cp-name').focus();
    if (db.campaigns.some(c => c.name.toLowerCase() === name.toLowerCase())) { toast(`“${name}” already exists`); return; }
    commit(`Added campaign “${name}”`, () => db.campaigns.push({ id: uid(), name, color: CAMP_SW[db.campaigns.length % CAMP_SW.length] }));
    renderSheet(); $('#cp-name').focus(); return;
  }
  if (f.dataset.medit) {
    const m = M(f.dataset.medit), name = f.elements.name.value.trim(); if (!m || !name) return;
    commit('Profile updated', () => { m.name = name; m.role = f.elements.role.value.trim(); }); renderSheet(); return;
  }
  if (f.dataset.cedit) {
    const c = C(f.dataset.cedit), name = f.elements.name.value.replace(/\s+/g, ' ').trim(); if (!c || !name) return;
    commit('Campaign renamed', () => { c.name = name; }); renderSheet();
  }
});
function teamClick(t) {
  const li = t.closest('[data-m]'); if (!li) return;
  const m = M(li.dataset.m); if (!m) return;
  if (t.closest('[data-recolor]')) { commit(null, () => { m.color = PEOPLE_SW[(PEOPLE_SW.indexOf(m.color) + 1) % PEOPLE_SW.length]; }); renderSheet(); return; }
  if (t.closest('[data-medit]')) { li.innerHTML = `<form data-medit="${m.id}"><input name="name" class="line" value="${esc(m.name)}" maxlength="80" aria-label="Name"><input name="role" class="line" value="${esc(m.role)}" placeholder="Role" maxlength="80" aria-label="Role"><button class="btn pri sm">Save</button><button type="button" class="lnk" data-back>Cancel</button></form>`; li.querySelector('input').focus(); return; }
  if (t.closest('[data-back]')) { renderSheet(); return; }
  if (t.closest('[data-mdel]')) {
    const n = db.entries.filter(e => e.assignee === m.id).length;
    li.querySelector('.acts').outerHTML = `<div class="confirm"><p>Remove ${esc(m.name)}?${n ? ` Their ${plural(n, 'piece')} will be unassigned.` : ''}</p><button type="button" class="btn pri sm" data-mdel-yes>Remove</button><button type="button" class="btn sm" data-back>Keep</button></div>`;
    return;
  }
  if (t.closest('[data-mdel-yes]')) { commit(`Removed ${m.name}`, () => { db.members = db.members.filter(x => x !== m); db.entries.forEach(e => { if (e.assignee === m.id) e.assignee = null; }); }); renderSheet(); }
}
function campClick(t) {
  const li = t.closest('[data-c]'); if (!li) return;
  const c = C(li.dataset.c); if (!c) return;
  if (t.closest('[data-crecolor]')) { commit(null, () => { c.color = CAMP_SW[(CAMP_SW.indexOf(c.color) + 1) % CAMP_SW.length]; }); renderSheet(); return; }
  if (t.closest('[data-cshow]')) { ui.f.campaign = c.id; closeSheet(); if (ui.page !== 'calendar') location.hash = '#calendar'; renderAll(); return; }
  if (t.closest('[data-cedit]')) { li.innerHTML = `<form data-cedit="${c.id}"><input name="name" class="line" value="${esc(c.name)}" maxlength="80" aria-label="Campaign name"><button class="btn pri sm">Save</button><button type="button" class="lnk" data-back>Cancel</button></form>`; li.querySelector('input').focus(); return; }
  if (t.closest('[data-back]')) { renderSheet(); return; }
  if (t.closest('[data-cdel]')) {
    const n = db.entries.filter(e => e.campaign === c.id).length;
    li.querySelector('.acts').outerHTML = `<div class="confirm"><p>Remove “${esc(c.name)}”?${n ? ` Its ${plural(n, 'piece')} stay on the calendar without the tag.` : ''}</p><button type="button" class="btn pri sm" data-cdel-yes>Remove</button><button type="button" class="btn sm" data-back>Keep</button></div>`;
    return;
  }
  if (t.closest('[data-cdel-yes]')) { if (ui.f.campaign === c.id) ui.f.campaign = ''; commit(`Removed “${c.name}”`, () => { db.campaigns = db.campaigns.filter(x => x !== c); db.entries.forEach(e => { if (e.campaign === c.id) e.campaign = null; }); }); renderSheet(); }
}
function dataClick(t) {
  if (t.id === 'dx-dl') { download(`production-calendar-${todayKey()}.json`, exportJSON(), 'application/json'); return; }
  if (t.id === 'dx-copy') { navigator.clipboard?.writeText(exportJSON()).then(() => toast('Copied the JSON'), () => toast('Copying isn’t allowed here. Use Download instead.')) ?? toast('Copying isn’t allowed here. Use Download instead.'); return; }
  if (t.id === 'dx-read') { readImport($('#dx-paste').value); return; }
  if (t.id === 'dx-cancel') { pendingImport = null; $('#dx-pending').innerHTML = ''; return; }
  if (t.id === 'dx-merge' || t.id === 'dx-replace') {
    const d = pendingImport.data, replace = t.id === 'dx-replace';
    commit(replace ? 'Replaced everything with the imported file' : `Merged ${plural(d.entries.length, 'piece')}`, () => {
      for (const k of ['entries', 'members', 'campaigns', 'insights']) db[k] = replace ? d[k] : mergeById(db[k], d[k]);
      const mids = new Set(db.members.map(m => m.id)), cids = new Set(db.campaigns.map(c => c.id));
      db.entries.forEach(e => { if (e.assignee && !mids.has(e.assignee)) e.assignee = null; if (e.campaign && !cids.has(e.campaign)) e.campaign = null; });
    });
    pendingImport = null; ui.f.campaign = ''; renderSheet(); return;
  }
  if (t.id === 'dx-wipe') { $('#dx-wipe-box').innerHTML = `<div class="confirm"><p>Erase every piece, profile, campaign and insight?</p><button type="button" class="btn pri sm" id="dx-wipe-yes">Erase</button><button type="button" class="btn sm" id="dx-wipe-no">Keep</button></div>`; return; }
  if (t.id === 'dx-wipe-no') { renderSheet(); return; }
  if (t.id === 'dx-wipe-yes') { ui.f = { stages: new Set(), campaign: '', platform: '', format: '' }; commit('Erased all data', () => { db.entries = []; db.members = []; db.campaigns = []; db.insights = []; }); renderSheet(); }
}
sheet.addEventListener('keydown', ev => { if (ev.target.matches('label.btn[for]') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.target.click(); } });

/* ---------- Events: insights ---------- */
insEl.addEventListener('click', ev => {
  const t = ev.target;
  if (t.id === 'ins-toggle') { insFormOpen = !insFormOpen; renderInsights(); if (insFormOpen) $(insPlatLast ? '#ins-t' : '#ins-p').focus(); return; }
  const tab = t.closest('[data-ip]');
  if (tab) { ui.insPlat = tab.dataset.ip; renderInsights(); return; }
  if (t.id === 'ins-cancel') { insPending = null; renderInsights(); return; }
  if (t.id === 'ins-merge' || t.id === 'ins-replace') {
    const replace = t.id === 'ins-replace', p = insPending; insPending = null;
    const add = (replace ? p.list : p.fresh).map(i => ({ id: uid(), ...i }));
    commit(replace ? `Replaced insights with ${plural(add.length, 'tip')}` : `Added ${plural(add.length, 'tip')}`, () => { db.insights = replace ? add : db.insights.concat(add); });
    return;
  }
  const li = t.closest('[data-ins]'); if (!li) return;
  const it = db.insights.find(i => i.id === li.dataset.ins); if (!it) return;
  if (t.closest('[data-idel]')) { commit('Tip deleted', () => { db.insights = db.insights.filter(i => i !== it); }); return; }
  if (t.closest('[data-iswap]')) { commit(`Moved to ${it.kind === 'do' ? "don'ts" : "do's"}`, () => { it.kind = it.kind === 'do' ? 'dont' : 'do'; }); return; }
  if (t.closest('[data-iedit]')) {
    li.innerHTML = `<input value="${esc(it.text)}" maxlength="600" aria-label="Edit tip">`;
    const inp = li.querySelector('input'); inp.focus();
    let done = false;
    const fin = ok => { if (done) return; done = true; const v = inp.value.trim(); if (ok && v && v !== it.text) commit('Tip updated', () => { it.text = v; }); else renderInsights(); };
    inp.addEventListener('keydown', e2 => { if (e2.key === 'Enter') { e2.preventDefault(); fin(true); } if (e2.key === 'Escape') { e2.preventDefault(); e2.stopPropagation(); fin(false); } });
    inp.addEventListener('blur', () => fin(true));
  }
});
insEl.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id !== 'ins-form') return;
  const p = canonPlatform($('#ins-p').value).slice(0, 40), text = $('#ins-t').value.trim();
  insKind = insEl.querySelector('input[name=ins-k]:checked')?.value || 'do';
  if (!p) return $('#ins-p').focus();
  if (!text) return $('#ins-t').focus();
  insPlatLast = p;
  commit(`Added a ${insKind === 'do' ? 'do' : "don't"} for ${p}`, () => db.insights.push({ id: uid(), platform: p, kind: insKind, text }));
  $('#ins-t')?.focus();
});
insEl.addEventListener('change', ev => {
  const t = ev.target;
  if (t.name === 'ins-k') insKind = t.value;
  if (t.id === 'ins-file' && t.files[0]) {
    const r = new FileReader();
    r.onload = () => { insPending = csvInsights(String(r.result)); renderInsights(); };
    r.readAsText(t.files[0]); t.value = '';
  }
});
insEl.addEventListener('keydown', ev => { if (ev.target.matches('label.btn[for]') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); ev.target.click(); } });

/* ---------- Pages (hash) ---------- */
function route() {
  ui.page = location.hash === '#insights' ? 'insights' : 'calendar';
  $('#pg-calendar').hidden = ui.page !== 'calendar';
  $('#pg-insights').hidden = ui.page !== 'insights';
  $$('.views a').forEach(a => a.classList.toggle('on', a.dataset.viewLink === ui.page));
  renderAll();
}
addEventListener('hashchange', route);

/* ---------- Keyboard ---------- */
document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && sheetMode) { ev.preventDefault(); requestClose(); return; }
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) || ev.target.isContentEditable;
  if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && ev.key.toLowerCase() === 'z' && !typing) { ev.preventDefault(); undo(); return; }
  if (sheetMode || typing || ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const k = ev.key;
  if (k === 'n' || k === 'N') { ev.preventDefault(); openNew(null); return; }
  if (ui.page !== 'calendar') return;
  if (k === '/') { ev.preventDefault(); q.focus(); }
  else if (k === 'm' || k === 'M') setView('month');
  else if (k === 'w' || k === 'W') setView('week');
  else if (k === 't' || k === 'T') goToday();
  else if (k === 'ArrowLeft') step(-1);
  else if (k === 'ArrowRight') step(1);
});

/* ---------- Theme and clocks ---------- */
const themeBtn = $('#theme');
function paintTheme() { const dark = document.documentElement.dataset.theme === 'dark'; themeBtn.textContent = dark ? 'Light' : 'Dark'; themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode'); }
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem(TKEY, next); } catch {}
  paintTheme();
});
let lastDay = todayKey();
function tick() {
  const now = Date.now(), a = zp(now, NJ), b = zp(now, DEL);
  $('#clk-nj').textContent = `${a.wd} ${t12(a.h, a.mi)}`;
  $('#clk-del').textContent = `${b.wd} ${t12(b.h, b.mi)}`;
  const t = todayKey();
  if (t !== lastDay) { lastDay = t; if (ui.page === 'calendar') { renderGrid(); renderSide(); } }
}
setInterval(tick, 15000);
narrow.addEventListener('change', fit);

/* ---------- Start ---------- */
paintTheme();
tick();
route();
}
