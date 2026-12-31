/* Траките: the new pictures and the switch between new and old graphics.
   SIZE: picture -> [pixels per unit at 1024 px, ground point x, ground point y]. */
(function () {
'use strict';
const SIZE = {"base":[98.8,0.4249,0.6707],"stena":[147.6,0.3912,0.6974],"laboratory":[141.2,0.4353,0.6637],"barracks":[151.6,0.466,0.6358],"archeryschool":[150.9,0.5278,0.6724],"stable":[131.8,0.4868,0.6004],"rabotilnica":[148.3,0.4516,0.657],"flats":[218.8,0.4241,0.694],"windgenerator":[180.9,0.4417,0.6167],"metalextractor":[180.9,0.4417,0.6167],"solarbattery":[155.9,0.4836,0.6649],"foodplanting":[170.7,0.4839,0.6341],"bank":[202.5,0.4946,0.5733],"market":[147.5,0.4674,0.5994],"goldsilo":[175.2,0.455,0.6485],"metalsilo":[181.8,0.4367,0.6673],"siliconsilo":[186.9,0.4226,0.6608],"foodsilo":[181.7,0.437,0.6739],"colonists":[454.3,0.3919,0.8613],"bx1":[384.3,0.4656,0.7379],"bx2":[384.3,0.4656,0.7379],"bx5":[353.8,0.437,0.684],"bx10":[396.2,0.4119,0.7394],"mech":[298.4,0.3543,0.6581],"kopie":[258.8,0.4612,0.5419],"bradva":[263.2,0.4403,0.5254],"lak":[262.2,0.4375,0.5459],"dalagmech":[247.9,0.3333,0.6799],"dalgokopie":[175.1,0.4674,0.5351],"lekabrona":[314.3,0.5,0.4778],"tejkabrona":[219.4,0.5,0.5004],"kolesnica":[384.0,0.4083,0.5847],"elitnakolesnica":[384.0,0.4083,0.5847],"tree":[257.9,0.4034,0.83],"oak":[305.1,0.3865,0.8202],"boat":[412.3,0.3965,0.7802],"u-sword":[434.0,0.4265,0.8362],"u-swordL":[434.0,0.4265,0.8217],"u-swordH":[425.1,0.4189,0.8438],"u-spear":[413.7,0.3802,0.8514],"u-spearL":[413.7,0.3802,0.8514],"u-spearH":[412.7,0.3717,0.8496],"u-axe":[451.3,0.451,0.8559],"u-axeL":[467.3,0.4476,0.8529],"u-axeH":[435.1,0.4512,0.8589],"u-lsword":[410.9,0.4539,0.8277],"u-lswordL":[410.9,0.4539,0.8277],"u-lswordH":[402.9,0.4462,0.8258],"u-lspear":[318.7,0.4077,0.8718],"u-lspearL":[318.7,0.4077,0.8718],"u-lspearH":[318.1,0.4011,0.8703],"u-bow":[377.8,0.5456,0.813],"u-bowL":[376.6,0.5441,0.812],"u-bowH":[376.6,0.5441,0.812],"u-hsword":[296.0,0.4332,0.797],"u-hbow":[309.5,0.4884,0.7904],"u-hspear":[333.2,0.4476,0.779],"u-knight":[316.8,0.4502,0.7869],"u-cspear":[221.3,0.401,0.7075],"u-cbow":[215.6,0.4483,0.7134],"u-espear":[213.7,0.4044,0.7154],"u-ebow":[213.7,0.4488,0.7154],"town1":[144.8,0.489,0.6522],"town1far":[144.8,0.489,0.6522],"town2":[88.8,0.44,0.6465],"town2far":[88.8,0.44,0.6465],"town3":[68.5,0.4802,0.5728],"town3far":[68.5,0.4802,0.5728],"town4":[49.4,0.4628,0.5778],"town4far":[49.4,0.4628,0.5778],"town5":[46.3,0.4624,0.5876],"town5far":[46.3,0.4624,0.5876],"town6":[38.7,0.4612,0.59],"town6far":[38.7,0.4612,0.59],"town7":[32.3,0.4632,0.5873],"town7far":[32.3,0.4632,0.5873]};
const KEY = 'trakite.graphics', DIR = 'images/new/';
const PIC = {fort: 'base', wall: 'stena', acad: 'laboratory', barr: 'barracks', range: 'archeryschool', stab: 'stable', work: 'rabotilnica', house: 'flats', m0: 'windgenerator', m1: 'metalextractor', m2: 'solarbattery', m3: 'foodplanting', hide: 'bank', market: 'market', s0: 'goldsilo', s1: 'metalsilo', s2: 'siliconsilo', s3: 'foodsilo'};
const SCI = {sword: 'mech', spear: 'kopie', axe: 'bradva', bow: 'lak', lsword: 'dalagmech', lspear: 'dalgokopie', light: 'lekabrona', heavy: 'tejkabrona', char: 'kolesnica', echar: 'elitnakolesnica'};
/* enemy towns: one picture for each fortress level, 1 to 7; TOWN is the scale on the map */
const TOWN = [0, 7.6, 6.4, 5.4, 4.5, 4.2, 3.7, 3.3], town = (l, ok) => 'town' + l + (ok ? '' : 'far');
const WORK = ['bx1', 'bx2', 'bx5', 'bx10'];
let old = false; try { old = localStorage.getItem(KEY) === 'old'; } catch (e) {}
const G = window.GFX = {
  DIR, get on() { return !old; },
  set(v) { old = v === 'old'; try { localStorage.setItem(KEY, old ? 'old' : 'new'); } catch (e) {} },
  // picture inside an svg, standing on x,y; k = svg units per model unit
  put(id, x, y, k) { const [u, ax, ay] = SIZE[id], s = k / u * 1024; return `<image href="${DIR}${id}.webp" x="${(x - ax * s).toFixed(1)}" y="${(y - ay * s).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" pointer-events="none"/>`; },
  // what reacts to the mouse: the ground plus this block, never the see-through corners of a picture
  hit: (x, y, w, h) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" fill="transparent"/>`,
  img(id, c) { return `<img class="${c || 'pic'}" src="${DIR}${id}.webp" alt="" width="52" height="52">`; },
  bld: (id, x, y, k) => G.put(PIC[id], x, y, k),
  town: (l, ok, x, y) => G.put(town(l, ok), x, y, TOWN[l]), townImg: (l, ok) => old ? '' : G.img(town(l, ok), 'ic town'),
  icon: id => G.img(PIC[id], 'ic'),
  // small pictures next to names in the tables; nothing with the old graphics
  sci: id => old ? '' : G.img(SCI[id]), work: i => old ? '' : G.img(WORK[i]), unit: id => old ? '' : G.img('u-' + id), vill: () => old ? '' : G.img('colonists')
};
})();
