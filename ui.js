(function () {
'use strict';
const T = window.T, G = window.GFX, $ = s => document.querySelector(s), fmt = T.fmt;
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const KEY = 'trakite.accounts.v1', SES = 'trakite.session';
let db = {}, S = null, page = 'home', arg = null, last = Date.now(), memOnly = false;

/* ---- storage: everything stays in this browser ---- */
function load() { try { db = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { db = {}; } if (typeof db !== 'object') db = {}; }
function store() {
  if (!S) return;
  const mine = db[S.user]; if (!memOnly) load();                       // other tabs may have saved other accounts
  db[S.user] = Object.assign(db[S.user] || mine || {}, {save: S, seen: Date.now()});
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { if (!memOnly) { memOnly = true; toast('Браузърът не позволява запис. Играта ще се изгуби при затваряне.'); } }
}
function hash(s) { let a = 5381, b = 52711; for (const c of 'trakite:' + s) { a = (a * 33 ^ c.codePointAt(0)) >>> 0; b = (b * 31 + c.codePointAt(0)) >>> 0; } return a.toString(36) + b.toString(36); }
/* Passwords are switched off for now: the boxes are gray and a name is enough, also for a ruler with a stored password.
   Set PASSWORDS to true to bring them back; stored passwords are kept and count again. */
const PASSWORDS = false;
const passBox = PASSWORDS ? 'placeholder="по избор"' : 'disabled placeholder="изключена"';
/* account.pass is '' for a ruler without a password */
const find = name => { const k = String(name).trim().toLowerCase(); return Object.keys(db).find(u => u.toLowerCase() === k); };
function found(user, city, pass) { put(user, {pass: pass ? hash(pass) : '', save: T.create(user, city.trim() || ('Град ' + user).slice(0, 24)), seen: Date.now()}); toast('Градът е основан', true); return enter(user); }
const badName = u => u.length < 3 ? 'Името трябва да е поне 3 знака' : u.toLowerCase() in {} || u in {} ? 'Избери друго име' : '';
function dropTest() { // earlier versions made a "test" account in every browser: forget it if unused, else keep the town without a password
  const a = Object.prototype.hasOwnProperty.call(db, 'test') && db.test; if (!a || a.pass !== 'iur319bnu9b') return;
  if (a.save && a.save.t > 0) a.pass = ''; else delete db.test;
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { memOnly = true; }
}
function put(user, acc) { db[user] = acc; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { memOnly = true; } }
function enter(user) {
  const a = db[user]; S = T.grow(a.save); last = Date.now();
  const off = Math.max(0, last - (a.seen || last)); if (off > 5 * T.MIN) T.advance(S, Math.min(off, 60 * 24 * T.HOUR));  // closed: real speed
  else T.advance(S, off * S.speed);
  try { sessionStorage.setItem(SES, user); } catch (e) {} store(); go('city');
}
/* ---- a town as a file ---- */
function download() {
  store(); const a = document.createElement('a'), name = 'trakite-' + (S.city.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim() || 'grad') + '.json';
  a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], {type: 'application/json'})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('Градът се сваля: ' + name, true);
}
/* A file can come from anyone, so the town is rebuilt from checked values only. Throws when it is not a saved town. */
function readTown(text) {
  const f = JSON.parse(text), need = ok => { if (!ok) throw new Error('not a town'); }, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const num = v => { need(typeof v === 'number' && Number.isFinite(v)); return v; }, pos = v => { need(num(v) >= 0); return v; };
  const str = (v, n) => String(v == null ? '' : v).slice(0, n), arr = (v, n) => { need(Array.isArray(v) && (n == null || v.length === n)); return v; }, or = (v, d) => v == null ? d : v;
  const id = (o, v) => { need(typeof v === 'string' && has(o, v)); return v; }, idx = (v, n) => { need(Number.isInteger(v) && v >= 0 && v < n); return v; };
  const units = o => Object.fromEntries(Object.entries(or(o, {})).map(([k, v]) => [id(T.U, k), pos(v)]));
  need(f && f.v === 1); const base = T.create(str(f.user, 20).trim(), str(f.city, 24).trim() || 'Град'), t = pos(f.t), N = arr(f.npcs).length, off = N === T.OLD_TOWNS ? T.OFF : 0, Q = or(f.q, {});
  need(off || N === base.npcs.length);                                 // files from the 11 x 11 map have only the first 28 towns
  const job = (o, j) => j ? {id: id(o, j.id), start: pos(j.start), end: pos(j.end)} : null;
  const line = (k, one) => arr(or(Q[k], [])).map(q => ({id: one(q.id), left: pos(q.left), each: Math.max(1, pos(q.each)), next: q.next ? Math.max(t, pos(q.next)) : 0}));
  const npcs = f.npcs.map((n, i) => ({...base.npcs[i], fame: pos(n.fame), loot: pos(or(n.loot, 1)), ally: str(n.ally, 24)}));   // rulers keep their built-in names
  const at = f.npcs.map(n => n.x + ',' + n.y), free = n => Number.isInteger(n.x) && Number.isInteger(n.y) && Math.min(n.x, n.y) >= 0 && Math.max(n.x, n.y) < (off ? 11 : T.SIZE) && !T.river(n.x, n.y) && !(n.x + off === T.HOME && n.y + off === T.HOME);
  if (new Set(at).size === N && f.npcs.every(free)) npcs.forEach((n, i) => { n.x = f.npcs[i].x + off; n.y = f.npcs[i].y + off; });                  // and their places on the map
  const msgs = arr(or(f.msgs, [])).slice(0, 100).map(m => ({id: pos(m.id), t: pos(m.t), s: str(m.s, 200), x: str(m.x, 4000), kind: str(m.kind, 10), read: !!m.read, ...(m.n == null ? {} : {n: pos(m.n)})}));
  const next = pos(or(f.nextHour, 0));
  return T.grow({...base, t, speed: [1, 10, 60, 300, 1000].includes(f.speed) ? f.speed : 60, raids: f.raids !== false,
    res: arr(f.res, 4).map(pos), vill: pos(or(f.vill, 0)), work: arr(or(f.work, base.work), 4).map(pos), units: units(f.units),
    b: Object.fromEntries(Object.keys(base.b).map(k => [k, pos((f.b || {})[k])])), sci: Object.fromEntries(Object.keys(or(f.sci, {})).filter(k => f.sci[k]).map(k => [id(T.SCI, k), 1])),
    q: {build: job(T.B, Q.build), sci: job(T.SCI, Q.sci), civ: line('civ', v => idx(v, 4)), ...Object.fromEntries(['barr', 'range', 'stab', 'work'].map(k => [k, line(k, v => id(T.U, v))]))},
    fame: pos(f.fame), exp: pos(or(f.exp, 0)), wins: pos(or(f.wins, 0)), losses: pos(or(f.losses, 0)),
    march: arr(or(f.march, [])).map(m => ({to: idx(m.to, N), units: units(m.units), start: pos(m.start), end: pos(m.end), back: !!m.back, loot: arr(m.loot, 4).map(pos),
      rep: m.back ? {win: !!m.rep.win, lost: units(m.rep.lost), fame: num(m.rep.fame), exp: num(m.rep.exp), enemy: num(m.rep.enemy), name: npcs[m.to].n, city: npcs[m.to].c} : null})),
    raid: f.raid ? {from: idx(f.raid.from, N), end: pos(f.raid.end)} : null, nextRaid: pos(or(f.nextRaid, t + 48 * T.HOUR)), nextHour: next > t && next <= t + T.HOUR ? next : t + T.HOUR,
    msgs, msgId: Math.max(0, pos(or(f.msgId, 0)), ...msgs.map(m => m.id)), npcs,
    ally: f.ally ? {n: str(f.ally.n, 24), mine: !!f.ally.mine, box: arr(f.ally.box, 4).map(pos), info: str(f.ally.info, 160), members: arr(f.ally.members).map(i => idx(i, N))} : null});
}
const about = s => `„${s.city}“ (${when(s.t)}, слава ${fmt(s.fame)})`;
/* Logged in: replaces the open town. On the front page: opens as its own town under the ruler's name from the file. */
function importTown(text, pass) {
  let x; try { x = readTown(text); } catch (e) { return toast('Файлът не е запис от играта'); }
  if (S) {
    if (!confirm(`Да заменя ли града ${about(S)} с ${about(x)} от файла?\n\nСегашният град ще се загуби. За да отвориш файла като отделен град, натисни Изход и го качи от началната страница.`)) return toast('Нищо не е променено');
    x.user = S.user; S = x; last = Date.now(); store(); toast('Копието е заредено', true); return go('city');
  }
  if (!memOnly) load(); const bad = badName(x.user); if (bad) return toast('Файлът не е запис от играта');
  const k = find(x.user), old = k && db[k];
  if (old) {
    if (PASSWORDS && old.pass && old.pass !== hash(pass)) return toast(pass ? 'Грешна парола' : k + ' вече има град с парола. Въведи я горе и избери файла пак.');
    if (!confirm(`${k} вече има град в този браузър: ${about(old.save)}.\n\nДа го заменя ли с ${about(x)} от файла? Старият град ще се загуби.`)) return toast('Нищо не е променено');
    x.user = k;
  }
  put(x.user, {pass: old ? old.pass : '', save: x, seen: Date.now()}); toast('Градът е зареден', true); enter(x.user);
}
function toast(t, good) { const e = $('#toast'); e.textContent = t; e.className = 'on' + (good ? ' good' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3500); }

/* ---- small helpers ---- */
const dur = ms => { let s = Math.max(0, Math.ceil(ms / 1000)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); s %= 60; return (d ? d + ' д ' : '') + (d || h ? h + ' ч ' : '') + (d ? '' : m + ' м' + (h ? '' : ' ' + s + ' с')); };
const when = t => 'Ден ' + (Math.floor(t / 864e5) + 1) + ', ' + String(Math.floor(t % 864e5 / 36e5)).padStart(2, '0') + ':' + String(Math.floor(t % 36e5 / 6e4)).padStart(2, '0');
const panel = (title, body, foot, h) => `<section class="panel"><div class="ph"><span class="lab"><h${h || 2} style="font:inherit;margin:0">${title}</h${h || 2}></span></div><div class="pb">${body}</div><div class="pf"><span class="lab">${foot || 'траките'}</span></div></section>`;
const btn = (label, act, data, off) => `<button class="b" data-act="${act}" data-v="${esc(data == null ? '' : data)}"${off ? ' disabled' : ''}>${label}</button>`;
const link = (label, p, a) => `<button class="link" data-go="${p}" data-a="${esc(a == null ? '' : a)}">${label}</button>`;
const RI = [
  '<rect width="16" height="16" fill="#7a3a05"/><path d="M1 14l4-6 3 3 3-5 4 8z" fill="#f5a21b"/><circle cx="5" cy="5" r="2" fill="#ffe27a"/>',
  '<rect width="16" height="16" fill="#23284a"/><path d="M2 12l4-7 3 4 2-3 3 6z" fill="#8f9bd0"/><path d="M9 13l3-3 3 3z" fill="#e8ecff"/>',
  '<rect width="16" height="16" fill="#e9f2e6"/><path d="M8 1l5 7H10l4 5H2l4-5H3z" fill="#17652a"/><rect x="7" y="13" width="2" height="2" fill="#5b3a17"/>',
  '<rect width="16" height="16" fill="#f3ece6"/><path d="M3 6a5 3 0 0 1 10 0v2H3z" fill="#d23b2c"/><path d="M4 9h8v4H4z" fill="#d9a45a"/>'];
const ri = i => `<svg viewBox="0 0 16 16" role="img" aria-label="${T.RES[i]}">${RI[i]}</svg>`;
const cost = c => '<div class="cost">' + c.map((v, i) => `<span class="${S.res[i] < v ? 'no' : ''}">${ri(i)}${fmt(v)}</span>`).join('') + '</div>';
const prog = (a, b, live) => { const p = Math.min(100, Math.max(0, (S.t - a) / (b - a) * 100)); return `<div class="bar"><i data-p="${a},${b}" style="width:${p}%"></i></div><span data-left="${b}">${dur(b - S.t)}</span>`; };

/* ---- drawings: made for this rebuild after the 100-pixel originals ---- */
const box = (x, y, w, d, h, r, wall, roof) => { // small isometric house: centre bottom at x,y
  const a = w / 2, b = d / 2; return `<path d="M${x - a} ${y - b}L${x} ${y}V${y - h}L${x - a} ${y - b - h}z" fill="${wall}"/><path d="M${x + a} ${y - b}L${x} ${y}V${y - h}L${x + a} ${y - b - h}z" fill="${wall}" /><path d="M${x + a} ${y - b}L${x} ${y}V${y - h}L${x + a} ${y - b - h}z" fill="#0004"/>` +
  (r ? `<path d="M${x - a - 3} ${y - b - h}L${x} ${y - h + 2}L${x} ${y - d - h - r}L${x - a * .5} ${y - b - h - r}z" fill="${roof}"/><path d="M${x + a + 3} ${y - b - h}L${x} ${y - h + 2}L${x} ${y - d - h - r}L${x + a * .5} ${y - b - h - r}z" fill="${roof}"/><path d="M${x + a + 3} ${y - b - h}L${x} ${y - h + 2}L${x} ${y - d - h - r}L${x + a * .5} ${y - b - h - r}z" fill="#0003"/>`
     : `<path d="M${x - a} ${y - b - h}L${x} ${y - h}L${x + a} ${y - b - h}L${x} ${y - d - h}z" fill="${roof}"/>`); };
const tower = (x, y, w, h) => box(x, y, w, w / 2, h, 0, '#8d8d94', '#b5b5bb') + `<path d="M${x - w / 2} ${y - w / 4 - h}v-4h4v4zM${x - 2} ${y - h}v-5h4v5zM${x + w / 2 - 4} ${y - w / 4 - h}v-4h4v4z" fill="#a9a9b0"/>`;
const tree = (x, y, s) => `<ellipse cx="${x}" cy="${y}" rx="${9 * s}" ry="${3 * s}" fill="#0004"/><path d="M${x} ${y - 30 * s}l${9 * s} ${14 * s}h-${4 * s}l${6 * s} ${12 * s}h-${22 * s}l${6 * s}-${12 * s}h-${4 * s}z" fill="#1d4d1c"/>`;
const heap = (x, y, c) => `<path d="M${x - 32} ${y}q4-20 18-17q8-13 22-4q18-2 22 17q-30 10-62 4z" fill="#d8d3c2"/><path d="M${x - 10} ${y - 2}a10 12 0 0 1 20 0z" fill="#2a211a"/><path d="M${x + 14} ${y + 1}l6-8 8 8z" fill="${c}"/><path d="M${x - 26} ${y}l6-7 7 7z" fill="${c}"/>`;
const shapes = {
  fort: (x, y) => tower(x, y - 34, 34, 44) + tower(x - 34, y - 14, 26, 36) + tower(x + 34, y - 14, 26, 36) + box(x, y, 60, 30, 26, 0, '#85858d', '#9d9da5') + tower(x, y + 4, 26, 34) + `<path d="M${x} ${y - 92}v-22l18 6-18 6" fill="#c22" stroke="#444"/>`,
  acad: (x, y) => box(x, y, 60, 30, 20, 0, '#d9d3c0', '#c2b99e') + [-24, -14, -5].map(d => `<path d="M${x + d} ${y + d / 2 - 1 + (d < 0 ? 12 + d / 2 * 0 : 0) - 6}v-16" stroke="#fff" stroke-width="3"/>`).join('') + box(x, y - 26, 44, 22, 6, 12, '#d9d3c0', '#9a5b2e'),
  barr: (x, y) => box(x, y, 66, 33, 20, 13, '#cbbfa5', '#a2542a') + `<path d="M${x + 40} ${y}l10-30m0 30l-10-30" stroke="#ddd" stroke-width="2"/>`,
  range: (x, y) => box(x, y, 54, 27, 18, 11, '#cbbfa5', '#7d6a34') + `<circle cx="${x + 40}" cy="${y - 14}" r="10" fill="#fff"/><circle cx="${x + 40}" cy="${y - 14}" r="7" fill="#c33"/><circle cx="${x + 40}" cy="${y - 14}" r="3" fill="#fff"/><path d="M${x + 34} ${y}l4-8m8 8l-4-8" stroke="#5b3a17" stroke-width="2"/>`,
  stab: (x, y) => box(x, y, 76, 38, 14, 11, '#a98a5c', '#c98a3a') + `<path d="M${x - 30} ${y + 8}h60M${x - 28} ${y + 2}v10M${x} ${y + 4}v8M${x + 28} ${y + 2}v10" stroke="#5b3a17" stroke-width="2"/>`,
  work: (x, y) => box(x, y, 66, 33, 18, 12, '#8d7a5c', '#6b6258') + `<circle cx="${x - 36}" cy="${y}" r="11" fill="none" stroke="#6b4218" stroke-width="3"/><path d="M${x - 47} ${y}h22M${x - 36} ${y - 11}v22" stroke="#6b4218" stroke-width="2"/>`,
  house: (x, y) => box(x, y, 40, 20, 15, 12, '#e2d8c4', '#c4672a'),
  m0: (x, y) => heap(x, y, '#f0b429'), m1: (x, y) => heap(x, y, '#7f8fd0'),
  m2: (x, y) => box(x, y, 50, 25, 14, 9, '#9b7443', '#7c4f23') + `<path d="M${x + 26} ${y + 2}h26M${x + 28} ${y - 4}h26M${x + 31} ${y - 10}h22" stroke="#c9924a" stroke-width="5" stroke-linecap="round"/>`,
  m3: (x, y) => `<path d="M${x - 6} ${y + 8}l44-22 34 17-44 22z" fill="#c9a63a"/><path d="M${x + 4} ${y + 8}l44-22M${x + 14} ${y + 13}l44-22M${x + 22} ${y + 18}l44-22" stroke="#96761f" stroke-width="2"/>` + box(x - 16, y, 44, 22, 14, 11, '#e2d8c4', '#b9862c'),
  hide: (x, y) => `<path d="M${x - 24} ${y}q4-24 24-24t24 24z" fill="#5d7a35"/><path d="M${x - 9} ${y}v-10a9 9 0 0 1 18 0v10z" fill="#17120d"/>`,
  market: (x, y) => `<path d="M${x - 30} ${y - 22}l30 14 30-14-30-14z" fill="#d04a35"/><path d="M${x - 15} ${y - 29}l30 14M${x} ${y - 36}l30 14" stroke="#fff" stroke-width="5"/><path d="M${x - 28} ${y - 20}v18M${x} ${y - 8}v18M${x + 28} ${y - 20}v18" stroke="#5b3a17" stroke-width="3"/>`,
  s: (x, y, c) => box(x, y, 34, 17, 22, 0, '#b8ab8e', c)
};
['#f0b429', '#8f9bd0', '#8a5a2b', '#d6b25a'].forEach((c, i) => { shapes['s' + i] = (x, y) => shapes.s(x, y, c); });
shapes.wall = (x, y) => tower(x - 22, y, 20, 30) + tower(x + 22, y, 20, 30) + `<path d="M${x - 14} ${y - 4}h28v-20h-28z" fill="#85858d"/>`;
const icon = id => G.on ? G.icon(id) : `<svg class="ic" viewBox="0 0 104 104" aria-hidden="true"><rect width="104" height="104" fill="#3d6b26"/>${id === 'fort' ? `<g transform="translate(10 18) scale(.72)">${shapes.fort(58, 106)}</g>` : `<g transform="translate(${id === 'm3' ? -14 : 0} 0)">${shapes[id](52, 74)}</g>`}</svg>`;
const SPOT = {fort: [400, 292], acad: [540, 190], barr: [250, 190], range: [350, 150], stab: [262, 360], work: [530, 370], market: [610, 255], hide: [170, 262], s0: [648, 190], s1: [640, 330], s2: [450, 165], s3: [600, 385], m0: [90, 95], m1: [718, 480], m2: [92, 470], m3: [690, 92]};
const HOUSES = [[190, 330], [330, 400], [455, 425], [310, 235], [470, 240], [500, 300], [215, 230], [395, 440], [440, 125], [330, 330], [570, 310], [150, 300]];
/* new graphics: same town plan, a few spots moved because the pictures are larger */
const SPOT2 = {...SPOT, acad: [545, 178], barr: [262, 200], range: [365, 142], stab: [262, 372], work: [545, 385], market: [628, 262], hide: [152, 264], s0: [640, 196], s1: [648, 330], s2: [455, 150], s3: [415, 388]};
const HOUSES2 = [[190, 335], [345, 420], [320, 250], [480, 215], [505, 310], [205, 240], [140, 320], [310, 320], [580, 305], [478, 420], [560, 235], [240, 285]];
const TREES = [[60, 250, 1], [752, 335, 1.2], [45, 380, .9], [752, 205, 1], [400, 205, .7], [40, 45, 1], [600, 40, 1.1], [230, 510, 1], [600, 512, 1.1], [200, 45, .8], [20, 500, 1.1]];
function city2() {
  const wall = S.b.wall, w = wall < 3 ? 1 : wall < 5 ? 2 : 3, items = [], ring = f => `<image href="${G.DIR}wall${w}-${f}.webp" x="0" y="0" width="800" height="530" pointer-events="none"/>`;
  const L = (id, x, y, inner, lbl) => items.push([y, `<a tabindex="0" role="link" aria-label="${esc(lbl)}" data-go="${T.B[id].mil ? 'mil' : 'civ'}" data-a="${id}"><title>${esc(lbl)}</title><ellipse class="hl" cx="${x}" cy="${y}" rx="${id === 'fort' ? 76 : 50}" ry="${id === 'fort' ? 38 : 25}" fill="#ffffbb55" stroke="#ffb"/>${inner}${id === 'fort' ? G.hit(x, y, 110, 75) : G.hit(x, y, 46, 34)}</a>`]);
  for (const id in SPOT2) { const [x, y] = SPOT2[id], l = S.b[id], lbl = T.B[id].n + (l ? ', ниво ' + l : ': няма');
    L(id, x, y, l ? G.bld(id, x, y, id === 'fort' ? 17 : 14) : `<path d="M${x - 30} ${y}l30-15 30 15-30 15z" fill="#7d6840" stroke="#4f4022" stroke-dasharray="4 3"/>`, lbl); }
  HOUSES2.slice(0, S.b.house).forEach(([x, y]) => L('house', x, y, G.bld('house', x, y, 14), 'Жилища, ниво ' + S.b.house));
  TREES.forEach(([x, y, s]) => items.push([y, G.put('tree', x, y, 13 * s)]));
  items.sort((a, b) => a[0] - b[0]);
  return `<svg class="scene" viewBox="0 0 800 530" role="group" aria-label="Изглед към града"><defs><pattern id="gr" width="200" height="200" patternUnits="userSpaceOnUse"><image href="${G.DIR}grass.webp" width="200.5" height="200.5"/></pattern></defs><rect width="800" height="530" fill="url(#gr)"/>${wall ? `<g>${ring('back')}</g>` : '<ellipse cx="400" cy="280" rx="315" ry="195" fill="none" stroke="#7a6a3c" stroke-width="3" stroke-dasharray="10 8"/>'}${items.map(i => i[1]).join('')}${wall ? ring('front') : ''}</svg>`;
}
function city() {
  if (G.on) return city2();
  const wall = S.b.wall, w = wall ? 10 + wall * 2 : 0, items = [];
  const L = (id, x, y, inner, lbl) => items.push([y, `<a tabindex="0" role="link" aria-label="${esc(lbl)}" data-go="${T.B[id].mil ? 'mil' : 'civ'}" data-a="${id}"><title>${esc(lbl)}</title><ellipse class="hl" cx="${x}" cy="${y - 8}" rx="54" ry="27" fill="#ffffbb55" stroke="#ffb"/>${inner}</a>`]);
  for (const id in SPOT) { const [x, y] = SPOT[id], l = S.b[id], lbl = T.B[id].n + (l ? ', ниво ' + l : ': няма');
    L(id, x, y, l ? shapes[id](x, y) : `<path d="M${x - 26} ${y - 8}l26-13 26 13-26 13z" fill="#7a6a3c" stroke="#5a4c28" stroke-dasharray="4 3"/>`, lbl); }
  HOUSES.slice(0, Math.min(HOUSES.length, S.b.house)).forEach(([x, y]) => L('house', x, y, shapes.house(x, y), 'Жилища, ниво ' + S.b.house));
  [[60, 250, 1], [745, 330, 1.2], [120, 390, .9], [700, 220, 1], [300, 290, .7], [560, 235, .7], [40, 60, 1], [770, 40, 1.1], [230, 500, 1], [600, 505, 1.2]].forEach(([x, y, s]) => items.push([y, tree(x, y, s)]));
  items.sort((a, b) => a[0] - b[0]);
  const ring = [...Array(20)].map((_, i) => { const a = i / 20 * Math.PI * 2; return [400 + 315 * Math.cos(a), 280 + 195 * Math.sin(a)]; });
  const back = ring.filter(p => p[1] < 280), front = ring.filter(p => p[1] >= 280), tw = a => a.sort((p, q) => p[1] - q[1]).map(p => tower(p[0], p[1] + 8, 22, 18 + wall * 3)).join('');
  const arc = up => `<path d="M85 280A315 195 0 0 ${up ? 1 : 0} 715 280" fill="none" stroke="#6d6d75" stroke-width="${w + 8}"/><path d="M85 ${276 - w / 2}A315 195 0 0 ${up ? 1 : 0} 715 ${276 - w / 2}" fill="none" stroke="#a5a5ad" stroke-width="5"/>`;
  return `<svg class="scene" viewBox="0 0 800 530" role="group" aria-label="Изглед към града"><defs><pattern id="gr" width="36" height="30" patternUnits="userSpaceOnUse"><rect width="36" height="30" fill="#3f7424"/><path d="M4 8l2-4 2 4M22 20l2-5 2 5M14 26l1-3 2 3M30 6l1-3 2 3" stroke="#578f35" fill="none"/></pattern></defs><rect width="800" height="530" fill="url(#gr)"/><ellipse cx="400" cy="280" rx="305" ry="186" fill="#4b8229" opacity=".6"/>${wall ? arc(1) + tw(back) : `<ellipse cx="400" cy="280" rx="315" ry="195" fill="none" stroke="#7a6a3c" stroke-width="3" stroke-dasharray="10 8"/>`}${items.map(i => i[1]).join('')}${wall ? arc(0) + tw(front) : ''}</svg>`;
}
/* ---- the map: a window of VIEW x VIEW blocks on the world. Blocks count from 0 inside and from 1 on the screen. ---- */
const MID = (T.VIEW - 1) / 2, spot = (x, y) => (x + 1) + ':' + (y + 1);
let view = {x: T.HOME, y: T.HOME}, mark = null;                         // the block in the middle; the block someone jumped to
/* x grows to the lower right and y to the lower left, so straight up on the screen is one block back on both */
const DIRS = {nw: [-1, 0, 'Нагоре и наляво', '↖'], up: [-1, -1, 'Нагоре', '↑'], ne: [0, -1, 'Нагоре и надясно', '↗'], left: [-1, 1, 'Наляво', '←'],
  right: [1, -1, 'Надясно', '→'], sw: [0, 1, 'Надолу и наляво', '↙'], down: [1, 1, 'Надолу', '↓'], se: [1, 0, 'Надолу и надясно', '↘']};
const inWorld = v => Math.max(MID, Math.min(T.SIZE - 1 - MID, v));       // the window never leaves the world
const canMove = d => { const x = view.x + DIRS[d][0], y = view.y + DIRS[d][1]; return x === inWorld(x) && y === inWorld(y); };
function look(x, y, m) {
  const a = document.activeElement, f = a && a.closest && a.closest('#main [data-act]'), k = f && f.dataset.act === 'move' ? `${f.tagName}[data-act=move][data-v=${f.dataset.v}]` : '';
  view = {x: inWorld(x), y: inWorld(y)}; mark = m ? {x, y} : null; $('#main').innerHTML = P.map();
  const again = k && $('#main ' + k); if (again) again.focus({preventScroll: true});   // the page was redrawn: keep the pressed arrow selected
}
const move = d => { if (canMove(d)) look(view.x + DIRS[d][0], view.y + DIRS[d][1]); };
/* How far home is: the number of presses, using all eight arrows */
function wayHome() {
  const dx = S.x - view.x, dy = S.y - view.y, far = Math.max(Math.abs(dx), Math.abs(dy)); if (!far) return 'Градът ти е в средата на картата.';
  const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, sx = Math.round(Math.cos(a)), sy = Math.round(Math.sin(a));
  const d = Object.values(DIRS).find(v => v[0] === sx && v[1] === sy);
  return `Градът ти е на <b class="val">${far} ${far === 1 ? 'блок' : 'блока'}</b> оттук: <b class="val">${d[3]} ${d[2].toLowerCase()}</b>.`;
}
/* The whole world in small, turned like the big map: only the window and the own town, so other towns stay to be found */
function overview() {
  const at = (x, y) => [2 * (T.SIZE + x - y), x + y], d = (x, y, n) => { const p = [[x, y], [x + n, y], [x + n, y + n], [x, y + n]].map(q => at(...q).join(' ')); return 'M' + p.join('L') + 'z'; };
  let w = ''; for (let x = 0; x < T.SIZE; x++) for (let y = 0; y < T.SIZE; y++) if (T.river(x, y)) w += d(x, y, 1);
  const [hx, hy] = at(S.x + .5, S.y + .5);
  return `<svg class="mini" viewBox="-2 -2 ${4 * T.SIZE + 4} ${2 * T.SIZE + 4}" role="img" aria-label="Целият свят: къде гледаш и къде е градът ти"><path d="${d(0, 0, T.SIZE)}" fill="#5f9e26" stroke="#143d08"/><path d="${w}" fill="#0a93e8"/><path class="win" d="${d(view.x - MID, view.y - MID, T.VIEW)}" fill="#ffffbb55" stroke="#ffb" stroke-width="1.5"/><circle class="me" cx="${hx}" cy="${hy}" r="2.6" fill="#e02020" stroke="#fff"/></svg>`;
}
function map() {
  const n = T.VIEW, x0 = view.x - MID, y0 = view.y - MID, W = 72, H = 36, ox = 400, oy = 30, at = (x, y) => [ox + (x - y) * W / 2, oy + (x + y) * H / 2], by = {}; let o = '', names = '';
  S.npcs.forEach(c => { by[c.x + ',' + c.y] = c; });
  const dia = (X, Y) => `M${X} ${Y}l${W / 2} ${H / 2}-${W / 2} ${H / 2}-${W / 2}-${H / 2}z`;
  for (let s = 0; s < 2 * n; s++) for (let i = 0; i < n; i++) { const j = s - i; if (j < 0 || j >= n) continue;
    const x = x0 + i, y = y0 + j, a = x - T.OFF, b = y - T.OFF, [X, Y] = at(i, j), c = by[x + ',' + y], me = x === S.x && y === S.y, r = T.river(x, y), h = ((a * 7 + b * 13 + a * b) % 11 + 11) % 11;       // a, b: the middle of the world looks as it always did
    const tile = `<path d="${dia(X, Y)}" fill="${r ? '#0a93e8' : (x + y) % 2 ? '#5f9e26' : '#66a82b'}"/>`;
    if (c || me) { const ok = me || T.inRange(S, c.fame), lbl = me ? S.city + ` (твоят град), позиция ${spot(x, y)}` : `${c.c}, позиция ${spot(x, y)}, владетел ${c.n}, слава ${fmt(c.fame)}`;
      o += `<a tabindex="0" role="link" aria-label="${esc(lbl)}" data-go="${me ? 'city' : 'whois'}" data-a="${me ? '' : c.id}"><title>${esc(lbl)}</title>${tile}<path class="hl" d="${dia(X, Y)}" fill="#ffffbb88"/>${G.on ? (me ? G.put('base', X, Y + 19, 6.6) : G.town(T.npcFort(c.fame), ok, X, Y + 19)) + G.hit(X, Y + 20, 40, 26) + '</a>' : `<g transform="translate(${X} ${Y + 30}) scale(.36)">${me ? shapes.fort(0, 0) : box(-20, 0, 40, 20, 18, 12, '#e2d8c4', ok ? '#c4672a' : '#777') + box(22, 4, 40, 20, 22, 14, '#d5c8ae', ok ? '#a94a20' : '#666')}</g></a>`}`;
      names += `<text x="${X}" y="${Y + 38}" text-anchor="middle" font-size="11" pointer-events="none" fill="${me ? '#ffb' : '#fff'}" stroke="#000" stroke-width="3" paint-order="stroke">${esc(me ? S.city : c.c)}</text>`; }
    else o += tile + (r ? (G.on && (a % 4 + 4) % 4 === 1 ? G.put('boat', X, Y + 21, 10) : '') : h < 3 ? (G.on ? G.put('oak', X - 9, Y + 17, 9) + G.put('oak', X + 9, Y + 21, 8) + G.put('oak', X - 2, Y + 27, 8) : tree(X, Y + 24, .6)) : h === 5 ? `<ellipse cx="${X}" cy="${Y + 18}" rx="15" ry="8" fill="#075b8c"/>` : h === 7 ? `<path d="M${X - 12} ${Y + 22}q12-18 24 0z" fill="#8a7a3a"/>` : ''); }
  let nums = '';
  for (let k = 0; k < n; k++) {                                        // position numbers on the two left edges, like the original
    const [X, Y] = at(0, k), [P, Q] = at(k, n - 1), t = (x, y, v, c) => `<text class="n${c}" x="${x}" y="${y}" text-anchor="middle" font-size="12" fill="${v === S[c] ? '#ffb' : '#fff'}">${v + 1}</text>`;
    nums += t(X - 29, Y + 8, y0 + k, 'y') + t(P - 26, Q + 49, x0 + k, 'x');
  }
  if (mark) { const [X, Y] = at(mark.x - x0, mark.y - y0); nums += `<path class="mark" d="${dia(X, Y)}" fill="none" stroke="#ffb" stroke-width="3" pointer-events="none"/>`; }
  const arrow = (v, x, y, turn) => { const on = canMove(v); return `<g class="arr${on ? '' : ' off'}" ${on ? `data-act="move" data-v="${v}" tabindex="0"` : 'aria-disabled="true"'} role="button" aria-label="${DIRS[v][2]}"><title>${DIRS[v][2]}</title><g transform="translate(${x} ${y}) rotate(${turn})"><rect x="-42" y="-30" width="84" height="60" fill="transparent"/><path d="M-30-8h28v-12l32 20-32 20v-12h-28z" fill="#4fd32a" stroke="#143d08" stroke-width="2"/></g></g>`; };
  o += nums; names += arrow('nw', 130, 72, -153.4) + arrow('ne', 670, 72, -26.6) + arrow('sw', 130, 384, 153.4) + arrow('se', 670, 384, 26.6);
  return `<svg class="scene" viewBox="0 0 800 440" role="group" aria-label="Карта на Тракия">${o}${names}</svg>`;
}

/* ---- pages ---- */
const P = {};
const shots = () => `<div class="shots"><figure><img src="images/tn_grad.jpg" alt="Град в оригиналната игра" width="150" height="99"><figcaption>Градът</figcaption></figure><figure><img src="images/tn_resursi.png" alt="Страница с ресурси в оригиналната игра" width="150" height="72"><figcaption>Ресурсите</figcaption></figure><figure><img src="images/tn_karta.png" alt="Карта в оригиналната игра" width="150" height="96"><figcaption>Картата</figcaption></figure></div>`;
const loginForm = `<form data-form="login"><div class="form"><label class="cap" for="lu">Владетел:</label><input id="lu" name="user" autocomplete="off" required minlength="3" maxlength="20"><label class="minus" for="lp">Парола:</label><input id="lp" name="pass" type="password" autocomplete="off" maxlength="40" ${passBox}></div><p class="center" style="margin-top:10px"><button class="b">Играй</button></p></form><p class="center">Стига само име. Ако е ново, веднага получаваш свой град.${PASSWORDS ? '' : ' Паролите засега са изключени.'}</p><p class="center">${link(PASSWORDS ? 'Регистрация с име на града и парола' : 'Регистрация с име на града', 'register')}</p><h4 class="center">Имаш свален град?</h4><p class="center"><label>Качи град от файл: <input type="file" accept=".json,application/json" data-act="import"></label></p>`;
P.home = () => panel('Траките', `<h3>Има много владетели, но само един може да бъде владетел на цяла Тракия!</h3><p class="center">Ти управляваш малък град в древна Тракия. Развивай го, обучавай армия и стани най-славният владетел. Срещу теб играят 100 компютърни владетели.</p>${loginForm}`, '', 1) + panel('Снимки от играта', shots(), 'оригинални');
P.login = () => panel('Вход', loginForm, '', 1);
P.register = () => panel('Регистрация', `<form data-form="register"><div class="form"><label for="ru">Владетел:</label><input id="ru" name="user" required minlength="3" maxlength="20" autocomplete="off"><label for="rc">Град:</label><input id="rc" name="city" maxlength="24" autocomplete="off" placeholder="по избор"><label for="rp">Парола:</label><input id="rp" name="pass" type="password" minlength="4" maxlength="40" autocomplete="new-password" ${passBox}><label for="r2">Повтори:</label><input id="r2" name="pass2" type="password" maxlength="40" autocomplete="new-password"${PASSWORDS ? '' : ' disabled'}></div><p class="center" style="margin-top:10px"><button class="b">Регистрация</button></p></form><p class="center">Акаунтът се пази само в този браузър. ${PASSWORDS ? 'Без парола всеки, който го ползва, може да влезе с името ти. Не използвай парола от друг сайт.' : 'Паролите засега са изключени: всеки, който го ползва, може да влезе с името ти.'}</p>`, '', 1);
P.city = () => {
  const r = T.rates(S), cp = T.cap(S), q = queues();
  return panel(esc(S.city), city() + '<p class="center" style="margin:8px 0 0">Натисни сграда или празно място, за да строиш.</p>', 'Градът', 1) +
    (q ? panel('В момента', q, 'опашка') : '') +
    panel('Статистика', `<div class="two"><div>${[['Владетел', esc(S.user)], ['Слава', fmt(S.fame)], ['Ниво', T.level(S)], ['Опит', fmt(S.exp)], ['Победи и загуби', S.wins + ' / ' + S.losses], ['Съюз', S.ally ? esc(S.ally.n) : 'няма']].map(kv).join('')}</div><div>${[['Хора в жилищата', T.civilians(S) + ' / ' + T.housing(S)], ['Свободни селяни', S.vill], ['Армия в града', T.troops(S)], ['Армия на поход', T.away(S)], ['Защита на града', fmt(T.cityDef(S) + T.armyPower(S, S.units, 'def'))], ['Скривалище', fmt(T.HIDE(S.b.hide)) + ' от всеки ресурс']].map(kv).join('')}</div></div>
    <h4>Ресурси</h4><table><tr><th></th><th>Ресурс</th><th class="num">Налични</th><th class="num">Склад</th><th class="num">На час</th></tr>${r.map((v, i) => `<tr><td style="width:24px"><svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true">${RI[i]}</svg></td><td>${T.RES[i]}</td><td class="num val" data-res="${i}">${fmt(S.res[i])}</td><td class="num">${fmt(cp[i])}</td><td class="num ${v < 0 ? 'minus' : 'plus'}">${v < 0 ? '-' : '+'}${fmt(Math.abs(v))}</td></tr>`).join('')}</table>`, 'Статистика');
};
const kv = ([k, v]) => `<div class="kv"><span>${k}</span><b class="val">${v}</b></div>`;
function queues() {
  let o = ''; const Q = S.q;
  if (S.raid) { const n = S.npcs[S.raid.from]; o += `<div class="queue alarm"><b class="minus">Към града идва враг:</b> ${n.n} от ${n.c}, пристига след <span data-left="${S.raid.end}">${dur(S.raid.end - S.t)}</span></div>`; }
  if (Q.build) o += `<div class="queue">Строи се: <b>${T.B[Q.build.id].n}</b>, ниво ${S.b[Q.build.id] + 1} ${prog(Q.build.start, Q.build.end)}</div>`;
  if (Q.sci) o += `<div class="queue">Проучва се: <b>${T.SCI[Q.sci.id].n}</b> ${prog(Q.sci.start, Q.sci.end)}</div>`;
  for (const k of ['civ', 'barr', 'range', 'stab', 'work']) if (Q[k].length) { const all = Q[k].reduce((a, q, i) => a + (i ? q.each * q.left : q.next - S.t + q.each * (q.left - 1)), 0); o += `<div class="queue">${k === 'civ' ? 'Обучение на работници' : T.B[k].n}: ${Q[k].map(q => q.left + ' × ' + (k === 'civ' ? T.WORKERS[q.id] : T.U[q.id].n)).join(', ')}. Остават <span data-left="${S.t + all}">${dur(all)}</span></div>`; }
  S.march.forEach(m => { const n = S.npcs[m.to]; o += `<div class="queue">${m.back ? 'Армията се връща от' : 'Армията върви към'} <b>${n.c}</b> (${T.list(m.units)}) ${prog(m.start, m.end)}</div>`; });
  return o;
}
function builds(mil) {
  const ids = Object.keys(T.B).filter(k => !!T.B[k].mil === mil);
  return panel(mil ? 'Военни сгради' : 'Цивилни сгради', (S.q.build ? `<div class="queue">Строи се: <b>${T.B[S.q.build.id].n}</b>, ниво ${S.b[S.q.build.id] + 1} ${prog(S.q.build.start, S.q.build.end)}</div>` : '') + ids.map(id => {
    const d = T.B[id], l = S.b[id], why = T.buildBlock(S, id), mx = d.max(S), done = l >= 1 && l >= mx && !/Нужно|Нужна/.test(why) && why === 'Най-високо ниво';
    const go = {barr: 'train', range: 'train', stab: 'train', work: 'train', acad: 'sci', market: 'market', m0: 'people', m1: 'people', m2: 'people', m3: 'people', house: 'people'}[id];
    return `<div class="item" id="b-${id}">${icon(id)}<div><b>${d.n}</b>, <span class="val">ниво ${l}</span><br>${d.d}${done ? '' : cost(T.buildCost(id, l)) + '<span class="cap">Време: ' + dur(T.buildTime(id, l)) + '</span>'}</div><div class="act">${btn(l ? 'Вдигни до ' + (l + 1) : 'Построй', 'build', id, !!why)}${why ? `<span class="why">${why}</span>` : ''}${l && go ? '<div>' + link('Влез', go, id) + '</div>' : ''}</div></div>`; }).join(''), mil ? '7 сгради' : '12 сгради', 1);
}
P.civ = () => builds(false); P.mil = () => builds(true);
P.people = () => {
  const price = T.CIV_PRICE(S.b.fort), free = T.housing(S) - T.civilians(S);
  return panel('Селяни', `<p>${G.vill()}Свободни селяни: <b class="val">${S.vill}</b>. Място в жилищата за още <b class="val">${Math.max(0, free)}</b>. Един селянин струва ${price} злато и яде 1 храна на час.</p><form class="row" data-form="hire"><label for="hn">Брой:</label><input id="hn" type="number" name="n" min="1" value="${Math.max(1, Math.min(free, Math.floor(S.res[0] / price), 20))}"><button class="b">Наеми</button></form>`, 'Наемен лагер', 1) +
  panel('Работници', `<table><tr><th>Единица</th><th class="num">Работят</th><th class="num">Места</th><th>Обучи (${price} злато)</th><th>Освободи</th></tr>${T.WORKERS.map((n, i) => { const q = S.q.civ.filter(x => x.id === i).reduce((a, x) => a + x.left, 0), room = S.b['m' + i] * T.PER_MINE - S.work[i] - q; return `<tr><td>${G.work(i)}${n}</td><td class="num val">${S.work[i]}${q ? ' <span class="cap">+' + q + '</span>' : ''}</td><td class="num">${S.b['m' + i] * T.PER_MINE}</td><td>${S.b['m' + i] ? `<form class="row" data-form="worker" data-v="${i}"><input type="number" name="n" min="1" value="${Math.max(1, Math.min(room, S.vill))}" aria-label="Брой: ${n}"><button class="b"${room < 1 || S.vill < 1 ? ' disabled' : ''}>Обучи</button></form>` : link('Построй ' + T.B['m' + i].n.toLowerCase(), 'civ', 'm' + i)}</td><td>${S.work[i] ? `<form class="row" data-form="dismiss" data-v="${i}"><input type="number" name="n" min="1" max="${S.work[i]}" value="1" aria-label="Освободи: ${n}"><button class="b">Освободи</button></form>` : ''}</td></tr>`; }).join('')}</table><p style="margin-top:10px">Всеки работник добива по 10 на час. Добивът спира, когато складът се напълни.</p>`, 'Цивилни единици');
};
P.train = () => {
  const at = ['barr', 'range', 'stab', 'work'].includes(arg) ? arg : 'barr'; arg = at;
  const tabs = '<p class="row" style="justify-content:center">' + ['barr', 'range', 'stab', 'work'].map(k => k === at ? `<b class="val">${T.B[k].n}</b>` : link(T.B[k].n, 'train', k)).join(' | ') + '</p>';
  if (!S.b[at]) return panel(T.B[at].n, tabs + `<p class="center">Тази сграда още не е построена. ${link('Към военните сгради', 'mil', at)}</p>`, 'Военни единици', 1);
  const Q = S.q[at];
  return panel(T.B[at].n + ', ниво ' + S.b[at], tabs + `<p>Свободни селяни: <b class="val">${S.vill}</b>. Един селянин става един войник.</p>` + (Q.length ? `<div class="queue">В обучение: ${Q.map(q => q.left + ' × ' + T.U[q.id].n).join(', ')}. Следващият е готов след <span data-left="${Q[0].next}">${dur(Q[0].next - S.t)}</span></div>` : '') +
    `<table><tr><th>Единица</th><th class="num">Имаш</th><th class="num">Атака</th><th class="num">Защита</th><th class="num">Товар</th><th></th></tr>${Object.keys(T.U).filter(u => T.U[u].at === at).map(u => { const d = T.U[u], why = T.unitBlock(S, u); return `<tr><td>${G.unit(u)}<b>${d.n}</b>${cost(d.cost)}<span class="cap">Време: ${dur(T.unitTime(S, u))}</span></td><td class="num val">${S.units[u] || 0}</td><td class="num">${d.att}</td><td class="num">${d.def}</td><td class="num">${d.load}</td><td>${why ? `<span class="why">Нужно е: ${why}</span>` : `<form class="row" data-form="unit" data-v="${u}"><input type="number" name="n" min="1" value="1" aria-label="Брой: ${d.n}"><button class="b">Обучи</button></form>`}</td></tr>`; }).join('')}</table>`, 'Военни единици', 1);
};
P.sci = () => panel('Научни открития', `<p>Академия: <b class="val">ниво ${S.b.acad}</b>. ${S.b.acad ? 'Всяко ниво отключва нови открития.' : link('Построй академия', 'mil', 'acad') + ', за да започнеш.'}</p>` + (S.q.sci ? `<div class="queue">Проучва се: <b>${T.SCI[S.q.sci.id].n}</b> ${prog(S.q.sci.start, S.q.sci.end)}</div>` : '') + `<table><tr><th>Откритие</th><th class="num">Академия</th><th>Цена и време</th><th></th></tr>${Object.keys(T.SCI).map(k => { const d = T.SCI[k], why = T.sciBlock(S, k); return `<tr><td>${G.sci(k)}<b>${d.n}</b></td><td class="num">${d.a}</td><td>${cost(d.cost)}<span class="cap">Време: ${dur(d.time * T.MIN)}</span></td><td>${S.sci[k] ? '<span class="plus">Открито</span>' : btn('Проучи', 'sci', k, !!why) + (why ? `<span class="why">${why}</span>` : '')}</td></tr>`; }).join('')}</table>`, 'по архива', 1);
P.market = () => panel('Пазар', !S.b.market ? `<p class="center">Още нямаш пазар. ${link('Построй пазар', 'civ', 'market')}</p>` : `<p>Купуваш по 2 злато за единица и продаваш по 1 злато за 2 единици.</p><form class="row" data-form="trade"><select name="dir" aria-label="Действие"><option value="buy">Купи</option><option value="sell">Продай</option></select><input type="number" name="n" min="1" value="100" aria-label="Количество"><select name="i" aria-label="Ресурс">${[1, 2, 3].map(i => `<option value="${i}">${T.RES[i]}</option>`).join('')}</select><button class="b">Размени</button></form>`, '', 1);
P.map = () => panel('Карта на Тракия', `<div class="maptop"><div><form class="row" data-form="jump"><span>Придвижване до</span>${['x', 'y'].map(k => `<label>${k.toUpperCase()} <input type="number" name="${k}" min="1" max="${T.SIZE}" value="${(mark || view)[k] + 1}" required></label>`).join('')}<button class="b">Давай</button></form><p>Гледаш позиция <b class="val" id="pos">${spot(view.x, view.y)}</b>. Моят град: <b class="val">${spot(S.x, S.y)}</b>.<br><span id="way">${wayHome()}</span></p>${btn('Моят град', 'home')}</div>
  <div class="pad">${['up', 'left', 'right', 'down'].map(d => `<button class="b ${d}" data-act="move" data-v="${d}" aria-label="${DIRS[d][2]}" title="${DIRS[d][2]}"${canMove(d) ? '' : ' disabled'}>${DIRS[d][3]}</button>`).join('')}</div>
  <figure>${overview()}<figcaption><span style="color:#ff8080">●</span> твоят град <span class="val">◇</span> тук гледаш</figcaption></figure></div>` + map() + '<p class="center" style="margin:8px 0 0">Местиш се с бутоните или със стрелките на клавиатурата, по един блок на натискане.<br>Червени покриви: владетели, които можеш да нападнеш. Сиви: славата им е твърде малка или твърде голяма.' + (G.on ? '<br>Колкото по-голям е градът, толкова по-славен е владетелят и по-високо е нивото на крепостта му.' : '') + '</p>', 'Тракия', 1);
P.whois = () => {
  const n = S.npcs[arg]; if (!n) return P.map(); const ok = T.inRange(S, n.fame), have = Object.keys(S.units).filter(u => S.units[u] > 0);
  return panel(n.c, `${G.townImg(T.npcFort(n.fame), ok)}<div class="two"><div>${[['Владетел', n.n], ['Съюз', n.ally ? esc(n.ally) : 'няма'], ['Слава', fmt(n.fame)]].map(kv).join('')}</div><div>${[['Крепост', 'ниво ' + T.npcFort(n.fame)], ['Защита по разузнаване', 'около ' + fmt(T.npcDef(n))], ['Поход', '30 минути в посока']].map(kv).join('')}</div></div>
  <h4>Атака</h4>${!ok ? `<p>Можеш да нападаш само владетели със слава от ${fmt(Math.ceil(S.fame / 2))} до ${fmt(S.fame * 2)}.</p>` : !have.length ? `<p>Нямаш войници в града. ${link('Обучи войници', 'train', 'barr')}</p>` : `<form data-form="attack" data-v="${n.id}"><table><tr><th>Единица</th><th class="num">В града</th><th class="num">Атака</th><th>Изпрати</th></tr>${have.map(u => `<tr><td>${T.U[u].n}</td><td class="num">${S.units[u]}</td><td class="num">${T.U[u].att}</td><td><input type="number" name="${u}" min="0" max="${S.units[u]}" value="${S.units[u]}" data-att="${T.U[u].att}" aria-label="Изпрати: ${T.U[u].n}"></td></tr>`).join('')}</table><p style="margin-top:8px">Обща атака: <b class="val" id="pow"></b></p><button class="b">Атакувай</button></form>`}<p style="margin-top:12px">${link('Назад към картата', 'map', 'back')}</p>`, 'Владетел', 1);
};
P.army = () => { const u = Object.keys(S.units).filter(k => S.units[k] > 0); return panel('Армия', (queues() || '') + (u.length ? `<table><tr><th>Единица</th><th class="num">Брой</th><th class="num">Атака</th><th class="num">Защита</th></tr>${u.map(k => `<tr><td>${G.unit(k)}${T.U[k].n}</td><td class="num val">${S.units[k]}</td><td class="num">${fmt(S.units[k] * T.U[k].att)}</td><td class="num">${fmt(S.units[k] * T.U[k].def)}</td></tr>`).join('')}</table>` : `<p class="center">В града няма войници. ${link('Обучи войници', 'train', 'barr')}</p>`) + `<p style="margin-top:10px">За атака избери град от ${link('картата', 'map')}.</p>`, 'Армия', 1); };
P.msgs = () => panel('Съобщения', S.msgs.length ? `<p class="row">${btn('Изтрий всички', 'clear')}</p>` + S.msgs.map(m => `<details class="msg" data-msg="${m.id}"><summary class="${m.read ? '' : 'unread'}"><span class="${m.kind === 'win' ? 'plus' : m.kind === 'loss' || m.kind === 'hunger' ? 'minus' : ''}">${esc(m.s)}</span><time>${when(m.t)}</time></summary><pre>${esc(m.x)}</pre></details>`).join('') : '<p class="center">Няма съобщения.</p>', 'Поща', 1);
P.rank = () => { const L = S.npcs.map(n => ({n: n.n, c: n.c, a: n.ally, f: n.fame, id: n.id})).concat({n: S.user, c: S.city, a: S.ally ? S.ally.n : '', f: S.fame, me: 1}).sort((a, b) => b.f - a.f); return panel('Класация', `<table><tr><th class="num">№</th><th>Владетел</th><th>Тракийски град</th><th>Съюз</th><th class="num">Слава</th></tr>${L.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td class="num">${i + 1}</td><td>${r.me ? '<b>' + esc(r.n) + '</b>' : link(r.n, 'whois', r.id)}</td><td>${esc(r.c)}</td><td>${esc(r.a)}</td><td class="num val">${fmt(r.f)}</td></tr>`).join('')}</table>`, 'Владетели', 1); };
P.ally = () => {
  const A = S.ally; if (!A) return panel('Съюзи', `<h4>Основи съюз</h4><form class="row" data-form="found"><label for="an">Име:</label><input id="an" name="n" minlength="3" maxlength="24" required><button class="b">Основи</button></form><h4>Присъедини се</h4><table><tr><th>Съюз</th><th class="num">Членове</th><th class="num">Обща слава</th><th></th></tr>${T.ALLIES.map(a => { const m = S.npcs.filter(n => n.ally === a); return `<tr><td><b>${a}</b></td><td class="num">${m.length}</td><td class="num">${fmt(m.reduce((x, n) => x + n.fame, 0))}</td><td>${btn('Присъедини се', 'join', a)}</td></tr>`; }).join('')}</table>`, 'Съюзи', 1);
  const sel = `<select name="i" aria-label="Ресурс">${T.RES.map((r, i) => `<option value="${i}">${r}</option>`).join('')}</select><input type="number" name="n" min="1" max="1000" value="500" aria-label="Количество">`;
  return panel('Съюз ' + esc(A.n), `${A.info ? '<p>' + esc(A.info) + '</p>' : ''}<h4>Каса (най-много ${fmt(T.ALLY_CAP)} от ресурс)</h4><div class="row">${A.box.map((v, i) => `<span class="row">${ri(i).replace('<svg', '<svg width="16" height="16"')}<b class="val">${fmt(v)}</b></span>`).join('')}</div><p style="margin-top:8px">Наведнъж се даряват най-много ${fmt(T.ALLY_GIFT)}.</p><form class="row" data-form="give">${sel}<button class="b">Дари на съюза</button></form>${A.mine ? `<form class="row" data-form="take" style="margin-top:8px">${sel}<button class="b">Вземи от касата</button></form><h4>Описание</h4><form class="row" data-form="info"><input name="n" maxlength="160" size="50" value="${esc(A.info)}" aria-label="Описание"><button class="b">Запази</button></form>` : ''}<h4>Членове</h4><table><tr><th>Владетел</th><th class="num">Слава</th><th></th></tr><tr class="me"><td>${esc(S.user)}</td><td class="num">${fmt(S.fame)}</td><td>${A.mine ? 'Основател' : 'Съюзник'}</td></tr>${A.members.map(i => S.npcs[i]).map(n => `<tr><td>${n.n}</td><td class="num">${fmt(n.fame)}</td><td>${A.mine ? btn('Изгони', 'kick', n.id) : ''}</td></tr>`).join('')}</table>${A.mine ? `<h4>Покани владетел без съюз</h4><div class="row">${S.npcs.filter(n => !n.ally).map(n => btn(n.n + ' (' + fmt(n.fame) + ')', 'invite', n.id)).join('') || 'Няма свободни владетели.'}</div>` : ''}<p style="margin-top:14px">${btn('Напусни съюза', 'leave')}</p>`, 'Съюзи', 1);
};
P.help = () => panel('Как се играе', `
<h4>Първи стъпки</h4><ol><li>Построй златна мина, желязна мина, дъскорезница и ферма.</li><li>Построй жилища и наеми селяни.</li><li>Обучи селяните за миньори, дървари и фермери. Без хора сградите не добиват.</li><li>Вдигни казарма и крепост ниво 2, после построй академия.</li><li>Открий „Меч“ и обучи първите войници.</li><li>Избери противник от картата и го нападни.</li></ol>
<h4>Крепост</h4><table><tr><th>Ниво</th><th class="num">Нужна слава</th><th class="num">Ресурси на час</th><th class="num">Защита</th></tr>${[1, 2, 3, 4, 5, 6, 7].map(l => `<tr><td>${l}</td><td class="num">${l > 1 ? fmt(T.FORT_FAME[l]) : ''}</td><td class="num">+${l * 10} от всеки</td><td class="num">+${l * 100}</td></tr>`).join('')}</table>
<h4>Храна</h4><p>Всеки човек и войник яде 1 храна на час. Свърши ли храната, хората умират или бягат.</p>
<h4>Атака</h4><p>Можеш да нападаш само владетели със слава от половината до двойната на твоята. Походът трае около 30 минути, а докладът идва, когато армията се върне.</p>
<h4>Карта</h4><p>Светът е ${T.SIZE} на ${T.SIZE} блока, а на екрана се виждат ${T.VIEW} на ${T.VIEW}. Местиш се по един блок със стрелките и търсиш други градове. Бутонът „Моят град“ винаги те връща вкъщи, а числата по краищата показват позицията.</p>
<h4>Съюзи</h4><p>Касата побира до 10 000 от всеки ресурс. Наведнъж се даряват до 1 000.</p>`, 'по архива', 1);
P.src = () => {
  const o = '<span class="tag o">от архива</span>', g = '<span class="tag g">догадка</span>';
  const R = [[o, 'Лого, рамки, фонове и трите малки снимки', 'Файловете са от 2010 и 2011 г.'], [o, 'Разположение на страниците и главното меню', 'По запазената начална страница от 2011 г.'], [o, 'Сградите, максималните им нива и условията', '12 цивилни и 7 военни'], [o, 'Крепост: слава, ресурси и защита по нива', ''], [o, 'Стена, скривалище и складове', 'По 100 защита, 2000 скрити и 5000 място на ниво'], [o, '20 души на жилище и мина, по 10 добив на работник, 1 храна на човек', 'Дали е било „на час“, не е записано'], [o, 'Цена 100 злато за селянин или работник', 'През 2008 г. е била от 101 до 701 според крепостта'], [o, 'Десетте научни открития с цени и времена', ''], [o, 'Граница по слава, 30 минути поход и доклад при връщане', ''], [o, 'Карта със зелени стрелки, числа по краищата и полета за позиция', 'По малката снимка на картата. Надписите в нея не се четат сигурно'], [o, 'Лимити на съюзите', ''],
    [g, 'Цени и времена за строеж, слава от сгради', 'Няма запазени страници'], [g, '26-те военни единици', 'Броят е верен. Имената са съставени от откритията, а числата са измислени'], [g, 'Формула за битка, плячка, слава и опит', ''], [g, 'Цени на пазара и начални ресурси', ''], [g, 'Рисунките на града, картата, сградите и войниците', 'И новата, и старата графика са нарисувани наново по снимките от 100 пиксела'], [g, 'Размерът на света и местата на градовете', '31 на 31 блока, от които се виждат 11 на 11'], [g, 'Компютърните владетели', 'Заместват истинските играчи. Имената са на тракийски царе и градове'], [g, 'Скоростта на играта', 'Оригиналът е бил в реално време']];
  const H = [['12.2006', 'Първа запазена версия, 2.00.'], ['08.2007', 'Версия 3.00.'], ['12.2007', 'Над 500 регистрирани.'], ['02.2008', 'Нов сайт в бета версия. Броячът тръгва отначало.'], ['05.2008', 'Форумът се мести на forum.trakite.net.'], ['09.2008', 'Играта е рестартирана.'], ['05.2009', 'Над 1 000 владетели.'], ['01.2010', '1 954 владетели.'], ['01.2011', '2 937 владетели.'], ['12.2011', '3 208 владетели. Последното запазено копие на играта.'], ['04.2012', 'Последната намерена реклама, в web-tourist.net.'], ['2013 и 2014', 'На адреса вече няма игра.']];
  return panel('Оригинал и догадки', `<table><tr><th>Източник</th><th>Част</th><th>Бележка</th></tr>${R.map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table>`, 'източници', 1) + panel('История на играта', `<table>${H.map(h => `<tr><td class="num val">${h[0]}</td><td>${h[1]}</td></tr>`).join('')}</table><p style="margin-top:10px">Запазените копия са в <a href="https://web.archive.org/web/*/trakite.net" target="_blank" rel="noopener">Интернет архива</a>.</p>`, 'история');
};
P.set = () => panel('Настройки', `<form class="row" data-form="speed"><label for="sp">Скорост на играта:</label><select id="sp" name="n">${[[1, 'като оригинала (1×)'], [10, '10×'], [60, '60×: 1 минута е 1 час'], [300, '300×'], [1000, '1000×: за тестове']].map(o => `<option value="${o[0]}"${o[0] === S.speed ? ' selected' : ''}>${o[1]}</option>`).join('')}</select><button class="b">Запази</button></form><p style="margin-top:8px">Докато играта е затворена, градът се развива със скорост 1×.</p><p><label><input type="checkbox" data-act="raids"${S.raids ? ' checked' : ''}> Компютърните владетели могат да ме нападат</label></p><h4>Запис</h4><p>Акаунтите се пазят в този браузър. Свали копие, ако ще сменяш браузър или компютър.</p><p class="row">${btn('Свали копие', 'export')}<label>Качи копие: <input type="file" accept=".json,application/json" data-act="import"></label></p><h4>Нова игра</h4><p>${btn(arg === 'reset' ? 'Сигурен ли си? Натисни пак' : 'Започни града отначало', 'reset')}</p>`, 'Настройки', 1);

/* ---- frame ---- */
function menu() {
  const un = S ? S.msgs.filter(m => !m.read).length : 0;
  const it = (l, p) => `<button class="link" data-go="${p}" data-a=""${p === page ? ' aria-current="page"' : ''}>${l}</button>`;
  const A = S ? [['Градът', 'city'], ['Цивилни сгради', 'civ'], ['Военни сгради', 'mil'], ['Селяни и работници', 'people'], ['Обучение', 'train'], ['Научни открития', 'sci'], ['Пазар', 'market'], ['Армия', 'army'], ['Карта', 'map'], ['Съюзи', 'ally'], ['Класация', 'rank'], ['Съобщения' + (un ? ' (' + un + ')' : ''), 'msgs'], ['Настройки', 'set']] : [['Начало', 'home'], ['Вход', 'login'], ['Регистрация', 'register']];
  const B = [['Как се играе?', 'help'], ['Оригинал и догадки', 'src']];
  $('#menu').innerHTML = panel('Меню', A.map(a => it(...a)).join('') + (S ? '<button class="link" data-act="logout">Изход</button>' : '')) + panel('Помощ', B.map(a => it(...a)).join('') + (S ? '<button class="link" data-act="export" title="Записва града във файл. Качи го от началната страница на друг браузър или компютър.">Свали града</button>' : '') + `<button class="link" data-act="gfx" title="Сменя рисунките. Градът и записите остават същите.">Графика: ${G.on ? 'нова' : 'стара'}</button>` + '<button class="link" data-act="fresh" title="Зарежда най-новата версия, като Ctrl+F5. Записите остават.">Обнови играта</button><button class="link" data-act="wipe" title="Изтрива всички градове в този браузър">Изтрий записите</button>');
}
function belt() { if (!S) { $('#belt').innerHTML = ''; return; } const c = T.cap(S); $('#belt').innerHTML = S.res.map((v, i) => `<span class="lab ${v >= c[i] ? 'full' : ''}" title="${T.RES[i]}: ${fmt(v)} от ${fmt(c[i])}">${ri(i)}<b data-res="${i}">${fmt(v)}</b></span>`).join('') + `<span class="lab">Слава: ${fmt(S.fame)}</span><span class="lab" data-clock>${when(S.t)}</span>`; }
let sig = '';
const signature = () => S ? JSON.stringify([S.b, S.work, S.vill, S.units, S.sci, S.q.build, S.q.sci, ['civ', 'barr', 'range', 'stab', 'work'].map(k => S.q[k].map(q => q.left)), S.march.length, S.march.map(m => m.back), S.raid && 1, S.fame, S.msgs.length, S.msgId, S.ally]) : '';
function render() { menu(); belt(); $('#main').innerHTML = (P[page] || P.home)(); sig = signature(); power(); }
const PUB = ['home', 'login', 'register', 'help', 'src'];
function go(p, a) { if (!S && !PUB.includes(p)) p = 'login'; if (S && ['home', 'login', 'register'].includes(p)) p = 'city'; page = p; arg = a === '' || a == null ? null : a; if (p === 'map' && arg !== 'back') { view = {x: S.x, y: S.y}; mark = null; } render(); const t = a && document.getElementById('b-' + a); if (t) t.scrollIntoView({block: 'center'}); else window.scrollTo(0, 0); }
function power() { const e = $('#pow'); if (e) e.textContent = fmt([...document.querySelectorAll('[data-att]')].reduce((a, i) => a + (Number(i.value) || 0) * i.dataset.att, 0) * (1 + 0.02 * (T.level(S) - 1))); }
function done(err, ok) { if (err) toast(err); else { if (ok) toast(ok, true); store(); } if (S) render(); }

/* While someone types, or the page has open messages, only numbers refresh. */
const busy = () => { const a = document.activeElement; return (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName)) || !!$('.msg[open]') || (a && a.closest && a.closest('#main') && /BUTTON|A|a/.test(a.tagName) && a.matches(':focus-visible')); };
function tick() {
  if (!S) return; const now = Date.now(), d = Math.max(0, now - last); last = now;
  T.advance(S, d > 5 * T.MIN ? d : d * S.speed);
  document.querySelectorAll('[data-res]').forEach(e => { e.textContent = fmt(S.res[e.dataset.res]); });
  document.querySelectorAll('[data-left]').forEach(e => { e.textContent = dur(e.dataset.left - S.t); });
  document.querySelectorAll('[data-p]').forEach(e => { const [a, b] = e.dataset.p.split(','); e.style.width = Math.min(100, (S.t - a) / (b - a) * 100) + '%'; });
  const c = $('[data-clock]'); if (c) c.textContent = when(S.t);
  if (signature() !== sig || ++tick.n % 5 === 0 && ['civ', 'mil', 'sci', 'people'].includes(page)) { if (!busy()) render(); else { menu(); belt(); } }
}
tick.n = 0;

document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); return go(g.dataset.go, g.dataset.a); }
  const b = e.target.closest('button[data-act], svg [data-act]'); if (!b || b.disabled) return; const v = b.dataset.v;
  switch (b.dataset.act) {
    case 'fresh': b.disabled = true; b.textContent = 'Обновява се…';   // like Ctrl+F5: fetch the files again, saves are not touched
      return void Promise.allSettled(['./', 'style.css', 'game.js', 'gfx.js', 'ui.js'].map(f => fetch(f, {cache: 'reload'}))).then(() => location.reload());
    case 'wipe': {
      load(); const n = Object.keys(db); if (!n.length) return toast('Няма записани градове');
      if (!confirm('Да изтрия ли всички записи в този браузър?\n\nВладетели: ' + n.join(', ') + '\n\nТова не може да се върне.')) return;
      try { localStorage.removeItem(KEY); sessionStorage.removeItem(SES); } catch (x) {} db = {}; S = null; toast('Записите са изтрити', true); return go('home');
    }
    case 'gfx': G.set(G.on ? 'old' : 'new'); toast(G.on ? 'Нова графика' : 'Стара графика', true); return render();
    case 'logout': store(); S = null; try { sessionStorage.removeItem(SES); } catch (x) {} return go('home');
    case 'build': return done(T.build(S, v), 'Строежът започна');
    case 'sci': return done(T.research(S, v), 'Проучването започна');
    case 'join': return done(T.allyJoin(S, v)); case 'leave': return done(T.allyLeave(S));
    case 'invite': return done(T.allyInvite(S, +v), 'Поканата е приета'); case 'kick': return done(T.allyKick(S, +v));
    case 'clear': S.msgs = []; return done('');
    case 'reset': if (arg !== 'reset') { arg = 'reset'; return render(); } { const sp = S.speed; S = T.create(S.user, S.city); S.speed = sp; store(); toast('Новата игра започна', true); return go('city'); }
    case 'export': return download();
    case 'move': return move(v); case 'home': return look(S.x, S.y);
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('svg a[data-go]')) go(e.target.dataset.go, e.target.dataset.a);
  if (e.key === 'Enter' && e.target.matches('svg [data-act=move]')) move(e.target.dataset.v);
  const d = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'}[e.key];
  if (d && S && page === 'map' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) move(d); }   // one block per press
});
document.addEventListener('input', e => { if (e.target.dataset.att) power(); });
document.addEventListener('toggle', e => { const id = e.target.dataset && e.target.dataset.msg; if (id && e.target.open && S) { const m = S.msgs.find(x => x.id === +id); if (m && !m.read) { m.read = true; e.target.querySelector('summary').className = ''; menu(); store(); } } }, true);
document.addEventListener('change', e => {
  if (e.target.dataset.act === 'raids') { S.raids = e.target.checked; if (!S.raids) S.raid = null; store(); }
  if (e.target.dataset.act === 'import' && e.target.files[0]) {
    const f = e.target.files[0], lp = $('#lp'), pass = lp ? lp.value : ''; e.target.value = '';                                          // the same file can be chosen again
    f.text().then(t => importTown(t, pass), () => toast('Файлът не може да се прочете'));
  }
});
document.addEventListener('submit', e => {
  const f = e.target, d = Object.fromEntries(new FormData(f)), v = f.dataset.v; e.preventDefault(); if (document.activeElement) document.activeElement.blur();
  const num = Number(d.n);
  switch (f.dataset.form) {
    case 'login': {
      const n = d.user.trim(), k = find(n);
      if (k) { const p = PASSWORDS && db[k].pass; if (p && !d.pass) return toast('Този владетел е с парола. Въведи я.'); if (p && p !== hash(d.pass)) return toast('Грешна парола'); return enter(k); }
      if (d.pass) return toast('Няма такъв владетел. За нов град остави паролата празна или се регистрирай.');
      const bad = badName(n); return bad ? toast(bad) : found(n, '', '');
    }
    case 'register': { const n = d.user.trim(), bad = badName(n); if (bad) return toast(bad); if (find(n)) return toast('Това име е заето'); if (d.pass !== d.pass2) return toast('Паролите не съвпадат'); return found(n, d.city, d.pass); }
    case 'hire': return done(T.hire(S, num), 'Селяните пристигнаха');
    case 'worker': return done(T.trainWorker(S, +v, num), 'Обучението започна');
    case 'dismiss': return done(T.dismiss(S, +v, num));
    case 'unit': return done(T.trainUnit(S, v, num), 'Обучението започна');
    case 'trade': return done(T.trade(S, d.dir, d.i, num), 'Размяната е готова');
    case 'attack': { const r = T.attack(S, +v, d); if (!r) { toast('Армията тръгна', true); store(); return go('army'); } return done(r); }
    case 'found': return done(T.allyFound(S, d.n)); case 'give': return done(T.allyMove(S, 'give', d.i, num), 'Дарението е прието'); case 'take': return done(T.allyMove(S, 'take', d.i, num));
    case 'info': S.ally.info = d.n.slice(0, 160); return done('', 'Запазено');
    case 'jump': { const c = v => Math.max(0, Math.min(T.SIZE - 1, Math.round(Number(v) || 1) - 1)); return look(c(d.x), c(d.y), true); }
    case 'speed': S.speed = [1, 10, 60, 300, 1000].includes(num) ? num : 60; return done('', 'Скоростта е сменена');
  }
});
window.addEventListener('beforeunload', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
window.addEventListener('storage', e => { if (e.key === KEY && e.newValue === null && S) { S = null; db = {}; try { sessionStorage.removeItem(SES); } catch (x) {} go('home'); } }); // wiped in another tab
load(); dropTest();
let ses = null; try { ses = sessionStorage.getItem(SES); } catch (e) {}
if (ses && Object.prototype.hasOwnProperty.call(db, ses)) enter(ses); else render();
setInterval(tick, 1000); setInterval(() => { if (S) store(); }, 15000);
})();
