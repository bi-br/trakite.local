/* Траките: game rules. "orig" = taken from the archived trakite.net help pages,
   "guess" = invented for this rebuild because no saved page gives the value. */
(function (root) {
'use strict';
const MIN = 60000, HOUR = 3600000;
const RES = ['Злато', 'Желязо', 'Дърва', 'Храна'];

/* ---- original tables ---- */
const FORT_FAME = [0, 0, 100, 1000, 5000, 10000, 15000, 25000];       // orig: fame needed for fortress level
const FORT_RES = l => l * 10;                                          // orig: +10 of each resource per level
const FORT_DEF = l => l * 100;                                         // orig
const WALL_DEF = l => l * 100;                                         // orig
const CIV_PRICE = () => 100;                                           // orig: 2010 help page (in 2008 it was 101 to 701, by fortress level)
const HIDE = l => l * 2000;                                            // orig: hidden amount of each resource
const STORE0 = [5000, 5000, 2000, 2000], STORE_STEP = 5000;            // orig
const PER_HOUSE = 20, PER_MINE = 20, PER_WORKER = 10;                  // orig (10 x workers: news of 2006-12-12)
const MARCH = 30 * MIN;                                                // orig: "about 30 minutes"
const ALLY_CAP = 10000, ALLY_GIFT = 1000;                              // orig

/* max(S) follows the original level tables; cost, time and fame are guesses */
const B = {
  fort:  {n: 'Крепост', max: () => 7, cost: [600, 600, 700, 400], g: 2.1, time: 60, tg: 1.9, fame: 20, mil: 1,
          d: 'Основната сграда и символ на града. Дава ресурси и защита и отключва нови сгради.'},
  wall:  {n: 'Крепостна стена', max: S => S.b.fort, need: 'mines', cost: [200, 300, 350, 100], g: 1.9, time: 35, tg: 1.6, fame: 6, mil: 1,
          d: 'Пази крепостта. Всяко ниво дава 100 защита.'},
  acad:  {n: 'Академия', max: S => S.b.fort - 1, cost: [400, 300, 400, 200], g: 1.9, time: 45, tg: 1.6, fame: 8, mil: 1,
          d: 'Тук се правят научните открития. Иска крепост ниво 2.'},
  barr:  {n: 'Казарма', max: S => S.b.fort, need: 'mines', cost: [250, 250, 300, 150], g: 1.8, time: 30, tg: 1.6, fame: 6, mil: 1,
          d: 'Обучава пехота с меч, копие и брадва.'},
  range: {n: 'Стрелбище', max: S => S.b.fort, need: 'mines', cost: [250, 200, 350, 150], g: 1.8, time: 30, tg: 1.6, fame: 6, mil: 1,
          d: 'Обучава стрелци с лък.'},
  stab:  {n: 'Конюшня', max: S => S.b.fort - 3, cost: [2500, 2000, 2500, 3000], g: 1.8, time: 120, tg: 1.6, fame: 15, mil: 1,
          d: 'Обучава конници. Иска крепост ниво 4.'},
  work:  {n: 'Работилница', max: S => S.b.fort - 5, cost: [8000, 9000, 9000, 6000], g: 1.8, time: 240, tg: 1.6, fame: 25, mil: 1,
          d: 'Прави колесници. Иска крепост ниво 6.'},
  house: {n: 'Жилища', max: () => 999, cost: [60, 30, 90, 30], g: 1.05, time: 6, tg: 1.04, fame: 1,
          d: 'Всяко жилище побира 20 селяни.'},
  m0:    {n: 'Златна мина', max: () => 30, cost: [80, 60, 100, 30], g: 1.18, time: 8, tg: 1.12, fame: 4, d: 'Всяко ниво дава работа на 20 миньори. Самата сграда не добива нищо.'},
  m1:    {n: 'Желязна мина', max: () => 30, cost: [80, 40, 100, 30], g: 1.18, time: 8, tg: 1.12, fame: 4, d: 'Всяко ниво дава работа на 20 миньори. Самата сграда не добива нищо.'},
  m2:    {n: 'Дъскорезница', max: () => 30, cost: [80, 60, 60, 30], g: 1.18, time: 8, tg: 1.12, fame: 4, d: 'Всяко ниво дава работа на 20 дървари. Самата сграда не добива нищо.'},
  m3:    {n: 'Ферма', max: () => 30, cost: [70, 40, 90, 10], g: 1.18, time: 8, tg: 1.12, fame: 4, d: 'Всяко ниво дава работа на 20 фермери. Самата сграда не добива нищо.'},
  hide:  {n: 'Скривалище', max: () => 7, cost: [200, 150, 300, 80], g: 1.6, time: 20, tg: 1.4, fame: 3, d: 'Крие по 2000 от всеки ресурс на ниво от вражески набези.'},
  market:{n: 'Пазар', max: () => 1, cost: [400, 200, 500, 200], g: 1, time: 30, tg: 1, fame: 5, d: 'Купува и продава желязо, дърва и храна срещу злато.'},
  s0:    {n: 'Склад за злато', max: () => 999, cost: [150, 150, 250, 50], g: 1.08, time: 10, tg: 1.1, fame: 1, d: 'Всяко ниво добавя 5000 място за злато.'},
  s1:    {n: 'Склад за желязо', max: () => 999, cost: [150, 150, 250, 50], g: 1.08, time: 10, tg: 1.1, fame: 1, d: 'Всяко ниво добавя 5000 място за желязо.'},
  s2:    {n: 'Склад за дърва', max: () => 999, cost: [150, 150, 200, 50], g: 1.08, time: 10, tg: 1.1, fame: 1, d: 'Всяко ниво добавя 5000 място за дърва.'},
  s3:    {n: 'Склад за храна', max: () => 999, cost: [150, 150, 250, 50], g: 1.08, time: 10, tg: 1.1, fame: 1, d: 'Всяко ниво добавя 5000 място за храна.'}
};
const WORKERS = ['Миньор в златна мина', 'Миньор в желязна мина', 'Дървар', 'Фермер'];

/* orig: names, academy levels, times (minutes) and prices all come from the help page */
const SCI = {
  sword:  {n: 'Меч', a: 1, time: 150, cost: [100, 300, 150, 100]},
  spear:  {n: 'Копие', a: 1, time: 150, cost: [6000, 10000, 8000, 8000]},
  axe:    {n: 'Брадва', a: 2, time: 450, cost: [6000, 10000, 8000, 8000]},
  bow:    {n: 'Лък', a: 2, time: 450, cost: [6000, 8000, 10000, 10000]},
  lsword: {n: 'Дълъг меч', a: 3, time: 600, cost: [10000, 14000, 13000, 10000]},
  lspear: {n: 'Дълго копие', a: 3, time: 600, cost: [10000, 14000, 13000, 10000]},
  light:  {n: 'Лека броня', a: 4, time: 750, cost: [20000, 22000, 18000, 15000]},
  heavy:  {n: 'Тежка броня', a: 5, time: 850, cost: [22000, 25000, 20000, 17000]},
  char:   {n: 'Колесница', a: 6, time: 950, cost: [25000, 28000, 22000, 19000]},
  echar:  {n: 'Елитна колесница', a: 6, time: 1050, cost: [30000, 30000, 25000, 22000]}
};

/* The home page says there were 26 military units, but their pages were not saved.
   The names combine the saved research names; all numbers are guesses. */
const U = {};
(function () {
  const add = (id, n, at, lvl, sci, att, def, load, mix) => {
    const p = att + def;
    U[id] = {n, at, lvl, sci, att, def, load, cost: mix.map(m => Math.round(p * m / 5) * 5), time: p * 20 / 60};
  };
  const inf = [['sword', 'меч', 1, 10, 8], ['spear', 'копие', 1, 8, 13], ['axe', 'брадва', 2, 17, 8],
               ['lsword', 'дълъг меч', 3, 21, 14], ['lspear', 'дълго копие', 4, 14, 24]];
  const M = [1.6, 2, 0.8, 1.2], W = [1.6, 1, 2.2, 1.2];
  inf.forEach(([s, n, l, a, d]) => add(s, 'Воин с ' + n, 'barr', l, [s], a, d, 20, M));
  inf.forEach(([s, n, l, a, d], i) => add(s + 'L', 'Воин с ' + n + ' и лека броня', 'barr', i < 3 ? 5 : 6, [s, 'light'], a + 5, d + 12, 22, M));
  inf.forEach(([s, n, l, a, d], i) => add(s + 'H', 'Воин с ' + n + ' и тежка броня', 'barr', i < 3 ? 6 : 7, [s, 'heavy'], a + 8, d + 24, 18, M));
  add('bow', 'Воин с лък', 'range', 1, ['bow'], 14, 12, 15, W);
  add('bowL', 'Воин с лък и лека броня', 'range', 5, ['bow', 'light'], 21, 22, 17, W);
  add('bowH', 'Воин с лък и тежка броня', 'range', 6, ['bow', 'heavy'], 26, 32, 15, W);
  add('hsword', 'Конник с меч', 'stab', 1, ['lsword'], 42, 24, 45, [1.7, 1.6, 0.8, 2.4]);
  add('hbow', 'Конник с лък', 'stab', 2, ['bow'], 46, 30, 45, [1.7, 1, 1.8, 2.4]);
  add('hspear', 'Конник с копие', 'stab', 3, ['lspear'], 50, 40, 50, [1.7, 1.6, 0.8, 2.4]);
  add('knight', 'Рицар', 'stab', 4, ['heavy'], 72, 60, 40, [1.9, 2.1, 0.8, 2.4]);
  add('cspear', 'Колесница с копиеносец', 'work', 1, ['char'], 85, 65, 80, [2, 2, 2, 2]);
  add('cbow', 'Колесница със стрелец', 'work', 1, ['char', 'bow'], 95, 55, 80, [2, 1.8, 2.3, 2]);
  add('espear', 'Елитна колесница с копиеносец', 'work', 2, ['echar'], 120, 100, 100, [2.2, 2.2, 2, 2]);
  add('ebow', 'Елитна колесница със стрелец', 'work', 2, ['echar', 'bow'], 135, 85, 100, [2.2, 2, 2.3, 2]);
})();

const NAMES = ['Терес', 'Ситалк', 'Севт', 'Котис', 'Амадок', 'Берисад', 'Керсеблепт', 'Спарадок', 'Реметалк', 'Резос', 'Дромихет', 'Буребиста', 'Скорило', 'Диурпаней', 'Скостодок', 'Адей', 'Хебризелм', 'Раскупор', 'Мостис', 'Садала', 'Медок', 'Кетрипор', 'Ройгос', 'Абруполис', 'Орол', 'Мукапор', 'Питрос', 'Динис'];
const CITIES = ['Кабиле', 'Севтополис', 'Ускудама', 'Бизия', 'Кипсела', 'Одесос', 'Месамбрия', 'Перперикон', 'Хелис', 'Сердика', 'Пулпудева', 'Берое', 'Дурсупара', 'Маронея', 'Анхиало', 'Бергула', 'Дорискос', 'Визица', 'Козарка', 'Ейон', 'Абдера', 'Драма', 'Татул', 'Пистирос', 'Аполония', 'Салмидесос', 'Ясния', 'Десудава'];
const ALLIES = ['Одриси', 'Беси', 'Гети'];
/* The rest of the world: towns 28 to 99. Saves refer to towns by number, so the order must stay. */
const NAMES2 = ['Дизапор', 'Мукатрал', 'Бизос', 'Битис', 'Диза', 'Пиропор', 'Авлузен', 'Мукатра', 'Брузос', 'Епкентос', 'Котела', 'Долес', 'Тарула', 'Тарутин', 'Дентус', 'Ептезен', 'Дизатрал', 'Битикент', 'Зейпа', 'Зиака', 'Мукакент', 'Спарток', 'Перисад', 'Левкон', 'Сатир', 'Рабокент', 'Раскос', 'Терей', 'Ликург', 'Диомед', 'Харопс', 'Еагър', 'Пиер', 'Залмоксис', 'Децебал', 'Котизон', 'Комосик', 'Дурас', 'Рубобост', 'Москон', 'Залмодегик', 'Дапикс', 'Зиракс', 'Ролес', 'Диегис', 'Везина', 'Гезепор', 'Мукапуис', 'Сура', 'Сутас', 'Таруса', 'Бейт', 'Гетас', 'Дерон', 'Доким', 'Бергей', 'Мокас', 'Ситон', 'Кетриз', 'Берис', 'Монун', 'Бастарей', 'Скилас', 'Кердон', 'Зиселмий', 'Зибелмий', 'Адаий', 'Триспор', 'Дизацент', 'Муказен', 'Торкула', 'Битузен'];
const CITIES2 = ['Бесапара', 'Скаптопара', 'Пауталия', 'Германея', 'Перинт', 'Бизанте', 'Селимбрия', 'Полтимбрия', 'Енос', 'Ксантия', 'Датон', 'Кренида', 'Амфиполис', 'Аргилос', 'Мирцин', 'Драбеск', 'Тирида', 'Стриме', 'Зона', 'Сале', 'Кардия', 'Сестос', 'Калиполис', 'Лизимахия', 'Тирисис', 'Бизоне', 'Дионисополис', 'Карвуна', 'Калатис', 'Томи', 'Истрия', 'Залдапа', 'Абритус', 'Дуросторум', 'Трансмариска', 'Ятрус', 'Нове', 'Димум', 'Рациария', 'Бонония', 'Алмус', 'Монтана', 'Мелта', 'Сторгозия', 'Ескус', 'Сукидава', 'Буридава', 'Зиридава', 'Даусдава', 'Мурдела', 'Капидава', 'Аргедава', 'Тамасидава', 'Зисидава', 'Рамидава', 'Кумидава', 'Сатри', 'Арзос', 'Циле', 'Карасура', 'Диампол', 'Тонзос', 'Бурдипта', 'Дебелт', 'Тира', 'Бендипара', 'Кардопара', 'Берипара', 'Дингион', 'Гинула', 'Тарподизо', 'Бурдениде'];
/* The world is SIZE x SIZE blocks and the screen shows VIEW x VIEW of them. The first version of the map was
   only the middle part, so its 28 towns live there: OLD blocks wide, starting at block OFF. */
const SIZE = 31, VIEW = 11, OLD = 11, OFF = 10, HOME = 15;

let rnd = Math.random;
const setRandom = f => { rnd = f; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');

function create(user, city) {
  const spots = [];
  for (let x = OFF; x < OFF + OLD; x++) for (let y = OFF; y < OFF + OLD; y++) if (!river(x, y) && !(x === HOME && y === HOME)) spots.push([x, y]);
  const npcs = NAMES.map((n, i) => {
    const [x, y] = spots.splice(Math.floor(rnd() * spots.length), 1)[0];
    const fame = Math.round(25 * Math.pow(1.31, i) * (0.9 + rnd() * 0.2));
    return {id: i, n, c: CITIES[i], x, y, fame, ally: npcAlly(i), loot: 1};
  });
  return grow({v: 1, user, city, x: HOME, y: HOME, t: 0, speed: 60, raids: true,
    res: [5000, 3000, 2000, 2000], vill: 10, work: [0, 0, 0, 0], units: {},
    b: Object.assign(Object.fromEntries(Object.keys(B).map(k => [k, 0])), {fort: 1, house: 1}),
    sci: {}, q: {build: null, sci: null, civ: [], barr: [], range: [], stab: [], work: []},
    fame: 50, exp: 0, wins: 0, losses: 0, march: [], raid: null, nextRaid: 48 * HOUR, nextHour: HOUR,
    msgs: [{id: 1, t: 0, s: 'Добре дошъл в Тракия', read: false,
      x: 'Ти си владетел на малък тракийски град. Построй мини, дъскорезница и ферма, наеми селяни и ги обучи за работници. Самите сгради не добиват нищо без хора в тях.'}],
    msgId: 1, npcs, ally: null});
}
const npcAlly = i => i % 4 === 3 ? '' : ALLIES[i % 3];
/* Adds the outer towns to a game that has only the first 28, then spreads the towns out; changes nothing in a game that has both. */
function grow(S) {
  if (S.x === 5) { S.x = S.y = HOME; for (const n of S.npcs) { n.x += OFF; n.y += OFF; } }   // saved when the map was 11 x 11
  if (S.npcs.length !== NAMES.length) return spread(S);
  let spots = [];
  for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) if (!river(x, y) && !inner({x, y}) && !S.npcs.some(n => n.x === x && n.y === y)) spots.push([x, y]);
  NAMES2.forEach((n, j) => {
    const i = NAMES.length + j, [x, y] = spots[Math.floor(rnd() * spots.length)];
    const apart = spots.filter(p => Math.max(Math.abs(p[0] - x), Math.abs(p[1] - y)) > 1);    // no two new towns side by side
    spots = apart.length ? apart : spots.filter(p => p[0] !== x || p[1] !== y);
    const fame = Math.round(25 * Math.pow(1.31, 27 * (j * 29 % NAMES2.length) / (NAMES2.length - 1)) * (0.9 + rnd() * 0.2));   // weak and strong mixed
    S.npcs.push({id: i, n, c: CITIES2[j], x, y, fame, ally: npcAlly(i), loot: 1});
    if (S.ally && !S.ally.mine && S.ally.n === npcAlly(i)) S.ally.members.push(i);
  });
  return spread(S);
}
const inner = p => Math.min(p.x, p.y) >= OFF && Math.max(p.x, p.y) < OFF + OLD;
/* Once per game: the middle was crowded, so only NEAR towns stay there and the rest move further away. No two towns
   touch, and none touches the player's. Only places change: armies refer to towns by number. */
const NEAR = 12;
function spread(S) {
  if (S.spread) return S;
  const placed = [{x: HOME, y: HOME}], moving = [], free = (x, y) => placed.every(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) > 1);
  let near = 0;
  const outer = S.npcs.filter(n => !inner(n)), middle = S.npcs.filter(inner).sort((a, b) => inRange(S, b.fame) - inRange(S, a.fame) || a.id * 11 % 28 - b.id * 11 % 28);   // first those the player can attack, then weak and strong mixed
  for (const n of outer.concat(middle)) {
    const mid = inner(n);
    if (free(n.x, n.y) && !(mid && near >= NEAR)) { placed.push(n); if (mid) near++; } else moving.push(n);
  }
  for (const n of moving) {
    const spots = [];
    for (let x = 0; x < SIZE; x++) for (let y = 0; y < SIZE; y++) if (!river(x, y) && inner({x, y}) === near < NEAR && free(x, y)) spots.push({x, y});
    if (near < NEAR) near++;
    if (!spots.length) { placed.push(n); continue; }
    let best = null, room = -1;                                        // the roomiest of a few random places
    for (let k = 0; k < 6; k++) {
      const p = spots[Math.floor(rnd() * spots.length)], d = Math.min(...placed.map(o => Math.hypot(o.x - p.x, o.y - p.y)));
      if (d > room) { room = d; best = p; }
    }
    n.x = best.x; n.y = best.y; placed.push(n);
  }
  S.spread = 1; return S;
}
function river(x, y) { return y - x === 4 || (y - x === 5 && x % 2 === 0); }

/* ---- derived values ---- */
const cap = S => STORE0.map((s, i) => s + STORE_STEP * S.b['s' + i]);
const troops = S => Object.values(S.units).reduce((a, b) => a + b, 0);
const away = S => S.march.reduce((a, m) => a + Object.values(m.units).reduce((x, y) => x + y, 0), 0);
const civTraining = S => S.q.civ.reduce((a, q) => a + q.left, 0);
const civilians = S => S.vill + S.work.reduce((a, b) => a + b, 0) + civTraining(S);
const inTraining = S => ['barr', 'range', 'stab', 'work'].reduce((a, k) => a + S.q[k].reduce((x, q) => x + q.left, 0), 0);
const housing = S => S.b.house * PER_HOUSE;
const eaters = S => civilians(S) + troops(S) + away(S) + inTraining(S);
function rates(S) {
  const r = S.work.map(w => w * PER_WORKER + FORT_RES(S.b.fort));
  r[3] -= eaters(S);                                                   // orig: every unit eats 1 food
  return r;
}
const level = S => Math.floor(Math.sqrt(S.exp / 100)) + 1;
const armyPower = (S, units, k) => Object.entries(units).reduce((a, [u, n]) => a + U[u][k] * n, 0) * (1 + 0.02 * (level(S) - 1));
const cityDef = S => FORT_DEF(S.b.fort) + WALL_DEF(S.b.wall);
const npcFort = f => { let l = 1; while (l < 7 && f >= FORT_FAME[l + 1]) l++; return l; };
const npcDef = n => FORT_DEF(npcFort(n.fame)) * 1 + n.fame * 1.6;
const inRange = (S, f) => f >= S.fame / 2 && f <= S.fame * 2;          // orig

function buildCost(id, l) { return B[id].cost.map(c => Math.round(c * Math.pow(B[id].g, l) / 10) * 10); }
function buildTime(id, l) { return Math.round(B[id].time * Math.pow(B[id].tg, l)) * MIN; }
const afford = (S, c) => c.every((v, i) => S.res[i] >= v);
const pay = (S, c) => c.forEach((v, i) => { S.res[i] -= v; });
function msg(S, s, x, kind) {
  S.msgs.unshift({id: ++S.msgId, t: S.t, s, x, kind: kind || '', read: false});
  if (S.msgs.length > 100) S.msgs.length = 100;
}

/* Why something cannot be done now, or '' */
function buildBlock(S, id) {
  const l = S.b[id], d = B[id];
  if (id === 'fort' && l < 7 && S.fame < FORT_FAME[l + 1]) return 'Нужна е слава ' + fmt(FORT_FAME[l + 1]);
  if (id === 'fort' && l >= 7) return 'Най-високо ниво';
  if (d.need === 'mines' && ['m0', 'm1', 'm2', 'm3'].some(m => !S.b[m])) return 'Иска златна и желязна мина, дъскорезница и ферма';
  if (l >= d.max(S)) {
    if (id === 'stab' && S.b.fort < 4) return 'Нужна е крепост ниво 4';
    if (id === 'work' && S.b.fort < 6) return 'Нужна е крепост ниво 6';
    if (id === 'acad' && S.b.fort < 2) return 'Нужна е крепост ниво 2';
    return (d.mil && S.b.fort < 7) ? 'Нужно е по-високо ниво на крепостта' : 'Най-високо ниво';
  }
  if (S.q.build) return 'Строителите са заети';
  const c = buildCost(id, l), cp = cap(S);
  if (c.some((v, i) => v > cp[i])) return 'Нужен е по-голям склад';
  if (!afford(S, c)) return 'Не стигат ресурси';
  return '';
}
function build(S, id) {
  const e = B[id] ? buildBlock(S, id) : 'Няма такава сграда'; if (e) return e;
  pay(S, buildCost(id, S.b[id]));
  const len = buildTime(id, S.b[id]);
  S.q.build = {id, start: S.t, end: S.t + len}; return '';
}
function sciBlock(S, id) {
  const d = SCI[id];
  if (S.sci[id]) return 'Открито';
  if (S.b.acad < d.a) return 'Нужна е академия ниво ' + d.a;
  if (S.q.sci) return 'Учените са заети';
  if (d.cost.some((v, i) => v > cap(S)[i])) return 'Нужен е по-голям склад';
  if (!afford(S, d.cost)) return 'Не стигат ресурси';
  return '';
}
function research(S, id) {
  const e = SCI[id] ? sciBlock(S, id) : 'Няма такова откритие'; if (e) return e;
  pay(S, SCI[id].cost); S.q.sci = {id, start: S.t, end: S.t + SCI[id].time * MIN}; return '';
}
const whole = n => { n = Math.floor(Number(n)); return Number.isFinite(n) && n > 0 ? n : 0; };
function hire(S, n) {
  n = whole(n); if (!n) return 'Въведи брой';
  if (civilians(S) + n > housing(S)) return 'Няма място в жилищата';
  const c = n * CIV_PRICE(S.b.fort); if (S.res[0] < c) return 'Не стига злато';
  S.res[0] -= c; S.vill += n; return '';
}
function trainWorker(S, i, n) {
  n = whole(n); if (!n) return 'Въведи брой';
  if (!(i in S.work)) return 'Няма такава единица';
  const queued = S.q.civ.filter(q => q.id === i).reduce((a, q) => a + q.left, 0);
  if (S.work[i] + queued + n > S.b['m' + i] * PER_MINE) return 'Няма свободни работни места';
  if (S.vill < n) return 'Не стигат селяни';
  const c = n * CIV_PRICE(S.b.fort); if (S.res[0] < c) return 'Не стига злато';
  S.res[0] -= c; S.vill -= n; S.q.civ.push({id: i, left: n, each: MIN, next: 0});
  if (S.q.civ.length === 1) S.q.civ[0].next = S.t + MIN; return '';
}
function dismiss(S, i, n) {
  n = whole(n); if (!n || !(i in S.work) || S.work[i] < n) return 'Няма толкова работници';
  S.work[i] -= n; S.vill += n; return '';
}
function unitBlock(S, id) {
  const d = U[id];
  if (S.b[d.at] < d.lvl) return B[d.at].n + ' ниво ' + d.lvl;
  const miss = d.sci.find(s => !S.sci[s]); if (miss) return 'Откритие: ' + SCI[miss].n;
  return '';
}
function unitTime(S, id) { return U[id].time * MIN / (1 + 0.15 * Math.max(0, S.b[U[id].at] - 1)); }
function trainUnit(S, id, n) {
  n = whole(n); if (!n) return 'Въведи брой';
  if (!U[id]) return 'Няма такава единица';
  const e = unitBlock(S, id); if (e) return 'Нужно е ' + e;
  if (S.vill < n) return 'Не стигат селяни';                            // orig: 1 villager = 1 military unit
  const c = U[id].cost.map(v => v * n); if (!afford(S, c)) return 'Не стигат ресурси';
  pay(S, c); S.vill -= n; const Q = S.q[U[id].at], each = unitTime(S, id);
  Q.push({id, left: n, each, next: 0}); if (Q.length === 1) Q[0].next = S.t + each; return '';
}
function trade(S, dir, i, n) {
  n = whole(n); i = Number(i); if (!n) return 'Въведи брой';
  if (!S.b.market) return 'Нужен е пазар';
  if (![1, 2, 3].includes(i)) return 'Няма такъв ресурс';
  const cp = cap(S);
  if (dir === 'buy') {
    if (S.res[0] < n * 2) return 'Не стига злато';
    if (S.res[i] + n > cp[i]) return 'Няма място в склада';
    S.res[0] -= n * 2; S.res[i] += n;
  } else {
    if (S.res[i] < n) return 'Не стига ' + RES[i].toLowerCase();
    const g = Math.floor(n / 2); if (S.res[0] + g > cp[0]) return 'Няма място в склада за злато';
    S.res[i] -= n; S.res[0] += g;
  }
  return '';
}
function attack(S, nid, units) {
  const n = S.npcs[nid]; if (!n) return 'Няма такъв град';
  if (!inRange(S, n.fame)) return 'Славата на противника трябва да е между половината и двойната на твоята';
  const u = {}; for (const [k, v] of Object.entries(units)) { const c = whole(v); if (c && U[k]) { if ((S.units[k] || 0) < c) return 'Нямаш толкова войници'; u[k] = c; } }
  if (!Object.keys(u).length) return 'Избери войници';
  if (S.march.some(m => m.to === nid && !m.back)) return 'Вече имаш армия на път към този град';
  for (const k in u) S.units[k] -= u[k];
  S.march.push({to: nid, units: u, start: S.t, end: S.t + MARCH, back: false, loot: [0, 0, 0, 0], rep: null}); return '';
}
const list = u => Object.entries(u).filter(e => e[1] > 0).map(([k, n]) => U[k].n + ': ' + n).join(', ') || 'няма';

function battle(S, m) {
  const n = S.npcs[m.to], A = armyPower(S, m.units, 'att') * (0.9 + rnd() * 0.2), D = npcDef(n) * (0.9 + rnd() * 0.2);
  const win = A > D, lossRate = win ? 0.7 * Math.pow(D / A, 1.5) : clamp(1 - 0.3 * A / D, 0.7, 1);
  const lost = {}; let load = 0;
  for (const k in m.units) { lost[k] = Math.min(m.units[k], Math.round(m.units[k] * lossRate)); m.units[k] -= lost[k]; load += m.units[k] * U[k].load; }
  let fame, exp = Math.round(Math.min(A, D) / 5);
  if (win) {
    fame = Math.max(5, Math.round(n.fame * 0.1));
    const have = [0, 1, 2, 3].map(() => (300 + n.fame * 4) * n.loot * (0.8 + rnd() * 0.4)), tot = have.reduce((a, b) => a + b, 0), f = Math.min(1, load / tot);
    m.loot = have.map(h => Math.floor(h * f)); n.loot = Math.max(0.1, n.loot * (1 - 0.8 * f)); n.fame = Math.max(20, Math.round(n.fame * 0.95)); S.wins++;
  } else { fame = -Math.min(S.fame - 20, Math.max(2, Math.round(S.fame * 0.04))); exp = Math.round(exp / 2); S.losses++; }
  m.rep = {win, lost, fame, exp, enemy: Math.round((win ? 0.6 : 0.35 * A / D) * n.fame / 8), name: n.n, city: n.c};
  m.back = true; m.start = m.end; m.end += MARCH;
  if (!Object.values(m.units).some(v => v > 0)) { report(S, m); return true; }
  return false;
}
function report(S, m) {                                                 // orig: the report arrives when the army is home
  const r = m.rep, cp = cap(S);
  m.loot.forEach((v, i) => { S.res[i] = Math.max(S.res[i], Math.min(cp[i], S.res[i] + v)); });
  for (const k in m.units) S.units[k] = (S.units[k] || 0) + m.units[k];
  S.fame = Math.max(20, S.fame + r.fame); S.exp += r.exp;
  msg(S, (r.win ? 'Победа' : 'Загуба') + ' при ' + r.city, 'Противник: ' + r.name + '\nТвоите жертви: ' + list(r.lost) + '\nЗагуби на врага: около ' + r.enemy + ' войници\nПлячка: ' +
    m.loot.map((v, i) => RES[i].toLowerCase() + ' ' + fmt(v)).join(', ') + '\nСлава: ' + (r.fame >= 0 ? '+' : '') + r.fame + '\nОпит: +' + r.exp, r.win ? 'win' : 'loss');
}
function raidLands(S) {
  const n = S.npcs[S.raid.from]; const A = n.fame * 1.2 * (0.6 + rnd() * 0.7), D = cityDef(S) + armyPower(S, S.units, 'def');
  S.raid = null;
  const held = D >= A, rate = held ? 0.4 * Math.pow(A / D, 1.5) : 0.5, lost = {};
  for (const k in S.units) { lost[k] = Math.round(S.units[k] * rate); S.units[k] -= lost[k]; }
  let x = 'Нападател: ' + n.n + ' от ' + n.c + '\nТвоите жертви: ' + list(lost);
  if (held) { const f = Math.max(3, Math.round(n.fame * 0.04)); S.fame += f; S.exp += Math.round(A / 6); x += '\nСлава: +' + f; }
  else {
    const h = HIDE(S.b.hide), took = S.res.map(r => Math.floor(Math.max(0, r - h) * 0.3)); took.forEach((v, i) => { S.res[i] -= v; });
    const f = Math.min(S.fame - 20, Math.round(S.fame * 0.04)); S.fame -= f;
    x += '\nОткраднати: ' + took.map((v, i) => RES[i].toLowerCase() + ' ' + fmt(v)).join(', ') + '\nСлава: -' + f;
  }
  msg(S, held ? 'Градът устоя на нападение' : 'Градът беше ограбен', x, held ? 'win' : 'loss');
}
function hourly(S) {
  if (S.res[3] <= 0 && rates(S)[3] < 0) {                               // orig: without food people die or leave
    let gone = 0; const cut = v => { const c = Math.ceil(v * 0.05); gone += c; return v - c; };
    S.vill = cut(S.vill); S.work = S.work.map(cut); for (const k in S.units) S.units[k] = cut(S.units[k]);
    if (gone) { const last = S.msgs[0]; if (last && last.kind === 'hunger') { last.n += gone; last.t = S.t; last.x = 'Храната свърши. Умрели или избягали: ' + last.n; } else { msg(S, 'Глад в града', 'Храната свърши. Умрели или избягали: ' + gone, 'hunger'); S.msgs[0].n = gone; } }
  }
  for (const n of S.npcs) { n.loot = Math.min(1, n.loot + 0.03); if (n.fame < 40000 && rnd() < 0.05) n.fame += Math.max(1, Math.round(n.fame * 0.004)); }
  if (S.ally && S.ally.mine) S.ally.box = S.ally.box.map(v => Math.min(ALLY_CAP, v + S.ally.members.length * 5));
  if (S.raids && !S.raid && S.t >= S.nextRaid) {
    S.nextRaid = S.t + (48 + rnd() * 72) * HOUR;
    const c = S.npcs.filter(n => inRange(S, n.fame));
    if (S.fame >= 150 && c.length) S.raid = {from: c[Math.floor(rnd() * c.length)].id, end: S.t + MARCH};
  }
}
function accrue(S, dt) {
  const r = rates(S), cp = cap(S), h = dt / HOUR;
  r.forEach((v, i) => { const d = v * h; S.res[i] = d > 0 ? Math.max(S.res[i], Math.min(cp[i], S.res[i] + d)) : Math.max(0, S.res[i] + d); });
}
const QS = ['civ', 'barr', 'range', 'stab', 'work'];
function advance(S, dt) {
  const end = S.t + dt;
  while (S.t < end) {
    let nx = Math.min(end, S.nextHour);
    if (S.q.build) nx = Math.min(nx, S.q.build.end);
    if (S.q.sci) nx = Math.min(nx, S.q.sci.end);
    if (S.raid) nx = Math.min(nx, S.raid.end);
    for (const k of QS) if (S.q[k].length) nx = Math.min(nx, S.q[k][0].next);
    for (const m of S.march) nx = Math.min(nx, m.end);
    nx = Math.max(nx, S.t); accrue(S, nx - S.t); S.t = nx;
    if (S.q.build && S.q.build.end <= S.t) { const id = S.q.build.id; S.b[id]++; S.fame += B[id].fame; S.q.build = null; msg(S, 'Готово: ' + B[id].n, B[id].n + ' вече е ниво ' + S.b[id] + '. Слава: +' + B[id].fame, 'build'); }
    if (S.q.sci && S.q.sci.end <= S.t) { const id = S.q.sci.id; S.sci[id] = 1; S.q.sci = null; msg(S, 'Откритие: ' + SCI[id].n, 'Учените откриха „' + SCI[id].n + '“.', 'build'); }
    for (const k of QS) while (S.q[k].length && S.q[k][0].next <= S.t) {
      const q = S.q[k][0]; q.left--; if (k === 'civ') S.work[q.id]++; else S.units[q.id] = (S.units[q.id] || 0) + 1;
      if (q.left > 0) q.next += q.each; else { const at = q.next; S.q[k].shift(); if (S.q[k].length) S.q[k][0].next = at + S.q[k][0].each; }
    }
    S.march = S.march.filter(m => { if (m.end > S.t) return true; if (!m.back) return !battle(S, m); report(S, m); return false; });
    if (S.raid && S.raid.end <= S.t) raidLands(S);
    if (S.nextHour <= S.t) { S.nextHour += HOUR; hourly(S); }
  }
}
/* ---- alliances ---- */
function allyJoin(S, name) {
  if (S.ally) return 'Вече си в съюз'; if (!ALLIES.includes(name)) return 'Няма такъв съюз';
  S.ally = {n: name, mine: false, box: [4000, 3000, 3500, 5000], info: 'Съюз на компютърни владетели.', members: S.npcs.filter(n => n.ally === name).map(n => n.id)}; return '';
}
function allyFound(S, name) {
  name = String(name || '').trim().slice(0, 24); if (S.ally) return 'Вече си в съюз'; if (name.length < 3) return 'Името трябва да е поне 3 знака';
  if (ALLIES.includes(name)) return 'Това име е заето'; S.ally = {n: name, mine: true, box: [0, 0, 0, 0], info: '', members: []}; return '';
}
function allyInvite(S, id) {
  const n = S.npcs[id]; if (!S.ally || !S.ally.mine) return 'Само основателят кани'; if (!n || n.ally) return 'Този владетел вече е в съюз';
  if (n.fame > S.fame * 1.5) return n.n + ' отказва: славата ти е твърде малка'; n.ally = S.ally.n; S.ally.members.push(n.id); return '';
}
function allyKick(S, id) { if (!S.ally || !S.ally.mine) return 'Само основателят гони'; S.ally.members = S.ally.members.filter(m => m !== id); S.npcs[id].ally = ''; return ''; }
function allyLeave(S) { if (!S.ally) return 'Не си в съюз'; if (S.ally.mine) S.ally.members.forEach(m => { S.npcs[m].ally = ''; }); S.ally = null; return ''; }
function allyMove(S, dir, i, n) {
  n = whole(n); i = Number(i); if (!S.ally) return 'Не си в съюз'; if (!n) return 'Въведи брой'; if (!(i in S.res)) return 'Няма такъв ресурс';
  if (n > ALLY_GIFT) return 'Най-много ' + ALLY_GIFT + ' наведнъж';
  if (dir === 'give') { if (S.res[i] < n) return 'Не стигат ресурси'; if (S.ally.box[i] + n > ALLY_CAP) return 'Касата на съюза е пълна'; S.res[i] -= n; S.ally.box[i] += n; }
  else { if (!S.ally.mine) return 'Само основателят раздава от касата'; if (S.ally.box[i] < n) return 'Няма толкова в касата'; if (S.res[i] + n > cap(S)[i]) return 'Няма място в склада'; S.ally.box[i] -= n; S.res[i] += n; }
  return '';
}
/* The test menu: adds up to n of a resource, never above the storage. Returns how much the shown number grew. */
function testAdd(S, i, n) {
  const was = Math.floor(S.res[i]); S.res[i] += Math.min(n, Math.max(0, cap(S)[i] - S.res[i]));
  return Math.floor(S.res[i]) - was;
}
root.T = {MIN, HOUR, RES, B, U, SCI, WORKERS, ALLIES, SIZE, VIEW, OFF, HOME, OLD_TOWNS: NAMES.length, grow, FORT_FAME, CIV_PRICE, FORT_DEF, PER_MINE, ALLY_CAP, ALLY_GIFT, setRandom, fmt, create, river, cap, troops, away, civilians, housing, eaters, rates, level,
  armyPower, cityDef, npcFort, npcDef, inRange, buildCost, buildTime, buildBlock, build, sciBlock, research, hire, trainWorker, dismiss, unitBlock, unitTime, trainUnit, trade, attack, advance, HIDE,
  allyJoin, allyFound, allyInvite, allyKick, allyLeave, allyMove, testAdd, list};
})(typeof window !== 'undefined' ? window : globalThis);
