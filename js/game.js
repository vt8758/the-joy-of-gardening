'use strict';
/* State, rules and rendering. ui.js handles everything outside the canvas. */

const view = document.getElementById('view'), vc = view.getContext('2d');
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const key = (x, y) => x + ',' + y, cx = k => +k.split(',')[0], cy = k => +k.split(',')[1];

let S = null;                    // the saved garden
let playing = false, sel = null; // sel: what is picked in the tray: {k:'plant'|'decor', id} or {k:'dig'}
let now = 0, tick = 0, beauty = 0, target = null, hover = null, rain = 0, fade = 1, fadeFrom = 0;
const SAFE = { l: 96, r: 96, lx: 0, rx: 9e9 };   // screen corners covered by signs
let VW = 800, VH = 600, ZOOM = 1, SS = 1, TRAY = 130;
const me = { x: 800, y: 340, dir: 0, flip: 1, ph: 0, mv: false, path: null, goal: null, act: null };
const cam = { x: 0, y: 0 }, keys = {};
let animals = [], parts = [], floats = [], flutter = [], weather = [], spawnIn = 6, messIn = 6, markers = [];

/* ---------------------------------------------------------------- state */
const blankStat = () => ({ pts: 0, water: 0, weed: 0, bloom: 0, care: 0, happy: 0, who: {} });
function fresh() {
  const g = { v: 1, pts: 0, season: 0, year: 1, t: 3, tiles: {}, can: 10, treats: 5, px: 800, py: 345, journal: {}, stat: blankStat(), tot: { moved: 0, weed: 0, water: 0, plant: 0, care: 0 }, tut: 0, goals: [], rains: [], rained: 0 };
  S = g;
  for (const [x, y, id, v] of [[9, 5, 'tulip', 0], [10, 5, 'tulip', 1], [11, 5, 'tulip', 2], [13, 5, 'daffodil', 0], [14, 5, 'daffodil', 1], [15, 6, 'daffodil', 0]]) if (canPlace(x, y)) g.tiles[key(x, y)] = { k: 'plant', id, g: .3 + (x % 3) * .12, w: x === 11 || x === 13 ? .7 : .2, v };
  for (const [x, y] of [[11, 7], [9, 9], [14, 10], [7, 10], [15, 8], [6, 8], [14, 13], [10, 12], [20, 8]]) if (canPlace(x, y)) g.tiles[key(x, y)] = { k: 'mess', id: 'weed', a: 1, v: (x + y) % 4 };
  g.goals = [{ type: 'weed', n: 8, have: 0 }, { type: 'bloom', n: 4, have: 0 }, { type: 'animal', id: 'rabbit', n: 1, have: 0 }];
  planRain(); return g;
}
/* the lush garden behind the title screen */
function showcase() {
  S = fresh(); S.tiles = {}; S.t = 14;
  const put = (x, y, id, v) => canPlace(x, y) && (S.tiles[key(x, y)] = { k: 'plant', id, g: 1, w: 1, v });
  for (let x = 8; x <= 17; x++) { put(x, 4, x % 2 ? 'tulip' : 'hyacinth', x % 3); put(x, 5, 'tulip', (x * 2) % 4); put(x, 6, x < 12 ? 'hyacinth' : 'daffodil', x % 3); }
  for (let y = 9; y <= 14; y++) for (const x of [9, 10, 11, 14, 15, 16]) put(x, y, ['daffodil', 'tulip', 'hyacinth', 'hellebore'][(y + (x > 12 ? 1 : 0)) % 4], (x + y) % 4);
  for (const [x, y, id] of [[7, 9, 'birdbath'], [7, 11, 'bench'], [17, 9, 'hive'], [12, 11, 'arch'], [6, 13, 'fountain']]) if (id === 'arch' || canPlace(x, y)) S.tiles[key(x, y)] = { k: 'decor', id, v: 1 };
  S.rains = []; me.x = 878; me.y = 585; me.dir = 1; me.flip = 1; animals = [];
  for (const [id, x, y] of [['rabbit', 985, 548], ['duck', 1290, 730], ['bluebird', 752, 528], ['deer', 1125, 585]]) { const a = newAnimal(id); Object.assign(a, { x, y, state: 'roam', needs: [], next: 9e9, show: true }); animals.push(a); }
}
const rank = () => { let i = 0; while (i + 1 < RANKS.length && S.pts >= RANKS[i + 1].at) i++; return i + 1; };
const maxCan = () => rank() >= 3 ? 16 : 10, maxTreats = () => rank() >= 3 ? 8 : 5;
const season = () => SEASONS[S.season], inSeason = t => plantById[t.id].bloom.includes(S.season);
const thirsty = t => t.k === 'plant' && inSeason(t) && t.w < .35;
const stage = t => t.g < .18 ? 0 : t.g < .5 ? 1 : t.g < 1 ? 2 : 3;
const dayT = () => S.t / (SEASON_SECONDS / DAYS) % 1, dayN = () => Math.min(DAYS, Math.floor(S.t / (SEASON_SECONDS / DAYS)) + 1);
function dark() { const d = dayT(); return .42 * (d < .06 ? 1 - d / .06 : d < .68 ? 0 : d < .82 ? (d - .68) / .14 : 1); }
function planRain() { const n = SEASONS[S.season].rain; S.rains = Array.from({ length: n }, (_, i) => Math.round(SEASON_SECONDS * (.3 + i * .38 + Math.random() * .12))); S.rained = 0; }
function save() { if (!playing) return; S.px = me.x; S.py = me.y; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch { /* private window: play on without saving */ } }
function load() { try { const g = JSON.parse(localStorage.getItem(SAVE_KEY)); return g && g.v === 1 && g.tiles ? g : null; } catch { return null; } }

/* ---------------------------------------------------------------- ground rules */
const solidDecor = (x, y) => { const t = S.tiles[key(x, y)]; return !!t && t.k === 'decor' && decorById[t.id].solid; };
const passable = (x, y, water) => { const c = cellAt(x, y); return (c === 0 || c === 3 || (water && c === 2)) && !solidDecor(x, y); };
const canPlace = (x, y) => cellAt(x, y) === 0 && !S.tiles[key(x, y)];
const pathCell = (x, y) => cellAt(x, y) === 3;
const mid = (x, y) => [(x + .5) * TILE, (y + .5) * TILE + 10];
function blocked(x, y) { for (const [a, b] of [[-13, -8], [13, -8], [-13, 5], [13, 5]]) if (!passable(Math.floor((x + a) / TILE), Math.floor((y + b) / TILE))) return true; return false; }
const clearLine = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 12); for (let i = 1; i <= n; i++) if (blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
/* breadth-first route to the reachable cell nearest the goal */
function route(x0, y0, x1, y1, water) {
  const sx = clamp(Math.floor(x0 / TILE), 0, COLS - 1), sy = clamp(Math.floor(y0 / TILE), 0, ROWS - 1), gx = Math.floor(x1 / TILE), gy = Math.floor(y1 / TILE), from = new Map([[key(sx, sy), null]]), q = [[sx, sy]];
  let best = [sx, sy], bd = Math.hypot(sx - gx, sy - gy);
  for (let i = 0; i < q.length && bd > 0; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny); if (from.has(k) || !passable(nx, ny, water)) continue;
      if (dx && dy && (!passable(nx, y, water) || !passable(x, ny, water))) continue;
      from.set(k, [x, y]); q.push([nx, ny]); const d = Math.hypot(nx - gx, ny - gy); if (d < bd) { bd = d; best = [nx, ny]; }
    }
  }
  const out = []; for (let n = best; n && !(n[0] === sx && n[1] === sy); n = from.get(key(...n))) out.unshift(mid(...n));
  if (bd === 0 && out.length) out[out.length - 1] = [x1, y1]; else if (bd === 0) out.push([x1, y1]);
  return out;
}

/* ---------------------------------------------------------------- points and goals */
function addPoints(n, x, y, why) {
  const was = rank(); S.pts += n; S.stat.pts += n;
  if (x !== undefined) floats.push({ x, y, text: '+' + n, sub: why, life: 1.5 });
  if (rank() > was) for (let r = was + 1; r <= rank(); r++) rankUp(r);
}
function rankUp(r) {
  const got = [...PLANTS, ...DECOR].filter(p => p.rank === r).map(p => p.name.toLowerCase()); Sound.play('rank');
  toast({ title: 'You are now a ' + RANKS[r - 1].name.toLowerCase(), text: [got.length ? 'New: ' + got.join(', ') + '.' : '', RANKS[r - 1].perk ? RANKS[r - 1].perk + '.' : ''].join(' ').trim(), big: true, ms: 6500 });
  S.can = maxCan(); S.treats = maxTreats(); confetti(me.x, me.y - 40, 40); renderTray();
}
const GOAL_TEXT = { water: g => `Water ${g.n} thirsty plants`, weed: g => [`Pull ${g.n} weeds`, `Pull ${g.n} weeds`, `Clear ${g.n} leaf piles or weeds`, `Clear ${g.n} snowdrifts`][S.season], bloom: g => `Bring ${g.n} plants into flower`, care: g => `Answer ${g.n} animal requests`, animal: g => `Make a ${animalById[g.id].name.toLowerCase()} happy`, beauty: g => `Reach ${g.n}% garden beauty` };
function newGoals() {
  const y = S.year, pool = [{ type: 'water', n: 14 + 4 * y }, { type: 'weed', n: 8 + 2 * y }, { type: 'bloom', n: 4 + 2 * y }, { type: 'care', n: 5 + y }, ...(beauty < 85 ? [{ type: 'beauty', n: Math.min(95, Math.ceil((beauty + 15) / 5) * 5) }] : [])].sort(() => Math.random() - .5);
  S.goals = [...pool.slice(0, 2), { type: 'animal', id: pick(ANIMALS.filter(a => a.season === S.season)).id, n: 1 }].map(g => ({ ...g, have: 0 }));
}
function progress(type, n = 1, id) {
  for (const g of S.goals) if (!g.done && g.type === type && (!g.id || g.id === id)) {
    g.have = type === 'beauty' ? n : g.have + n;
    if (g.have >= g.n) { g.done = true; g.have = g.n; toast({ title: 'Goal done', text: `${GOAL_TEXT[type](g)}. +${POINTS.goal} points`, ms: 4200 }); Sound.play('rank'); addPoints(POINTS.goal, me.x, me.y - 90); }
  }
}
function measureBeauty() {
  let s = 0; const kinds = new Set(), dec = {};
  for (const k in S.tiles) { const t = S.tiles[k];
    if (t.k === 'plant') { if (!inSeason(t)) s += .5; else if (t.g >= 1) { s += t.w > .02 ? 4 : 2; kinds.add(t.id); } else s += 1.2; }
    else if (t.k === 'mess') s -= 2.5; else { const n = dec[t.id] = (dec[t.id] || 0) + 1; s += n === 1 ? 4 + decorById[t.id].rank * .7 : n < 7 ? 1 : 0; } }
  return clamp(Math.round((s + kinds.size * 4) / 1.5), 0, 100);
}

/* ---------------------------------------------------------------- jobs */
const MESS_LABEL = { weed: 'Pull weed', leaves: 'Rake leaves', snow: 'Clear snow' };
function jobAt(x, y) {
  const k = key(x, y), t = S.tiles[k], [px, py] = mid(x, y), j = { key: k, x: px, y: py };
  if (!t) return sel && sel.k !== 'dig' && canPlace(x, y) ? { ...j, type: 'place', label: (sel.k === 'plant' ? 'Plant ' : 'Place ') + (sel.k === 'plant' ? plantById : decorById)[sel.id].name.toLowerCase() } : null;
  if (t.k === 'mess') return { ...j, type: 'weed', label: MESS_LABEL[t.id] };
  if (sel && sel.k === 'dig') return { ...j, type: 'dig', label: 'Dig up ' + (t.k === 'plant' ? plantById : decorById)[t.id].name.toLowerCase() };
  if (thirsty(t)) return { ...j, type: 'water', label: S.can ? 'Water' : 'Can is empty' };
  return null;
}
function jobFor(a) { if (!a.need || a.state !== 'roam') return null; const d = animalById[a.id]; return { type: 'care', a, x: a.x, y: a.y, label: a.need === 'treat' ? (S.treats ? 'Give ' + d.foodName : 'No treats left') : a.need === 'drink' ? (S.can ? 'Give a drink' : 'Can is empty') : 'Cuddle' }; }
const fillJob = () => S.can < maxCan() ? { type: 'fill', x: WELL.x, y: WELL.y, label: 'Fill can' } : null;
const treatJob = () => S.treats < maxTreats() ? { type: 'treat', x: CART.x, y: CART.y, label: 'Take treats' } : null;
function inReach(j) {
  const dx = Math.abs(me.x - j.x), dy = Math.abs(me.y - j.y);
  if (j.type === 'fill') return dx < 78 && dy < 74; if (j.type === 'treat') return dx < 104 && dy < 66;
  if (j.type === 'care') return Math.hypot(dx, dy) < (j.a.id === 'duck' ? 150 : 88);
  if (j.type === 'place' && sel && sel.k === 'decor' && decorById[sel.id].solid && Math.floor(me.x / TILE) === cx(j.key) && [-8, 5].some(o => Math.floor((me.y + o) / TILE) === cy(j.key))) return false;
  return Math.hypot(dx, dy) < 80;
}
const FACE = [[0, 1], [1, 0], [0, -1]];
const ahead = () => { const [fx, fy] = FACE[me.dir]; return [Math.floor((me.x + fx * me.flip * 46) / TILE), Math.floor((me.y - 6 + fy * 46) / TILE)]; };
function findTarget() {
  let best = null, bs = 1e9; const consider = (j, bias) => { if (!j || !inReach(j)) return; const [fx, fy] = FACE[me.dir], d = Math.hypot(me.x - j.x, me.y - j.y), dot = ((j.x - me.x) * fx * me.flip + (j.y - me.y) * fy) / (d || 1), s = d + bias - dot * 16; if (s < bs) { bs = s; best = j; } };
  for (const a of animals) consider(jobFor(a), -50);
  const px = Math.floor(me.x / TILE), py = Math.floor(me.y / TILE);
  for (let y = py - 2; y <= py + 2; y++) for (let x = px - 2; x <= px + 2; x++) { const j = jobAt(x, y); if (j && j.type !== 'place') consider(j, j.type === 'weed' ? -8 : 0); }
  if (sel && sel.k !== 'dig') { const a = ahead(), j = jobAt(...a) || (sel.k === 'plant' ? jobAt(px, py) : null); if (j && j.type === 'place') consider(j, -4); }
  consider(fillJob(), S.can < 4 ? -50 : 10); consider(treatJob(), S.treats < 2 ? -50 : 10);
  return best;
}
function face(x, y) { const dx = x - me.x, dy = y - me.y; if (Math.abs(dx) > Math.abs(dy) * .8) { me.dir = 1; me.flip = dx < 0 ? -1 : 1; } else { me.dir = dy < 0 ? 2 : 0; me.flip = 1; } }
let lastNo = 0;
function refuse(text) { if (now - lastNo > 2.5) { Sound.play('no'); toast({ text, plain: true, ms: 3000 }); lastNo = now; } }
function perform(j) {
  if (me.act) return;
  const need = j.type === 'care' ? j.a.need : null; face(j.x, j.y);
  if ((j.type === 'water' || need === 'drink') && !S.can) return refuse('Your can is empty. Fill it at the blue-roofed well.');
  if (need === 'treat' && !S.treats) return refuse('No treats left. Collect more at the striped cart.');
  me.act = { type: need === 'drink' ? 'water' : j.type === 'fill' || j.type === 'treat' ? 'care' : j.type === 'place' ? 'plant' : j.type, job: j, u: 0, dur: j.type === 'care' ? .55 : j.type === 'fill' ? .5 : .34 };
}
function finish(j) {
  const { x, y } = j, t = j.key && S.tiles[j.key];
  if (j.type === 'weed' && t) {
    delete S.tiles[j.key]; S.stat.weed++; S.tot.weed++; Sound.play('weed'); addPoints(POINTS.weed, x, y - 36);
    burst(x, y - 8, 12, { weed: ['#7a8a35', '#8a5a3c', '#a64bb5'], leaves: ['#e8782c', '#f2a531', '#c8452c'], snow: ['#ffffff', '#cfe2f1', '#ffffff'] }[t.id], 130); progress('weed');
  } else if (j.type === 'water' && t) {
    S.can--; Sound.play('water'); const cells = [j.key];
    if (rank() >= 5) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) { const k = key(cx(j.key) + a, cy(j.key) + b); if (S.tiles[k] && thirsty(S.tiles[k])) cells.push(k); }
    for (const k of cells) { const q = S.tiles[k], [mx, my] = mid(cx(k), cy(k)); q.w = 1; S.stat.water++; S.tot.water++; progress('water'); addPoints(POINTS.water, mx, my - 40); burst(mx, my - 14, 9, ['#57b5dd', '#9adcf4', '#ffffff'], 70); }
  } else if (j.type === 'place' && sel && !t && canPlace(cx(j.key), cy(j.key))) {
    S.tiles[j.key] = sel.k === 'plant' ? { k: 'plant', id: sel.id, g: 0, w: .3, v: Math.floor(Math.random() * 4) } : { k: 'decor', id: sel.id, v: Math.floor(Math.random() * 9) };
    if (sel.k === 'plant') S.tot.plant++; Sound.play('plant'); burst(x, y, 7, ['#8a5a3c', '#b98d5f'], 70);
  } else if (j.type === 'dig' && t) { delete S.tiles[j.key]; Sound.play('weed'); burst(x, y - 6, 10, ['#8a5a3c', '#b98d5f', '#4c9b4a'], 110); }
  else if (j.type === 'fill') { S.can = maxCan(); Sound.play('fill'); burst(WELL.x, WELL.y - 40, 12, ['#57b5dd', '#9adcf4'], 90); }
  else if (j.type === 'treat') { S.treats = maxTreats(); Sound.play('treat'); burst(CART.x, CART.y - 50, 10, ['#ff8a2b', '#f03a52', '#ffd447'], 90); }
  else if (j.type === 'care' && j.a.need && j.a.state === 'roam') careFor(j.a);
}

/* ---------------------------------------------------------------- animals */
const jr = id => S.journal[id] || (S.journal[id] = { seen: 0, n: 0 });
function newAnimal(id) {
  const n = Math.random() < .45 ? 3 : 2, kinds = ['treat', 'drink', 'cuddle'].sort(() => Math.random() - .5), needs = kinds.slice(0, n); if (!needs.includes('treat')) needs[0] = 'treat';
  return { id, x: 0, y: 0, z: 0, ph: 0, mv: false, flip: 1, path: [], idle: 0, state: 'enter', needs, need: null, next: 2.5, patience: 0, stay: 0, hearts: 0, t: Math.random() * 9 };
}
function arrive() {
  if (animals.filter(a => a.state !== 'leave').length >= 3 + Math.floor(beauty / 30)) return;
  const here = new Set(animals.map(a => a.id)), goal = S.goals.find(g => g.type === 'animal' && !g.done), local = ANIMALS.filter(a => a.season === S.season && !here.has(a.id)), friends = ANIMALS.filter(a => a.season !== S.season && jr(a.id).n >= FRIEND_AT && !here.has(a.id));
  let d = friends.length && Math.random() < .28 ? pick(friends) : null;
  if (!d && goal && !here.has(goal.id) && (S.stat.happy === 0 || Math.random() < .5)) d = animalById[goal.id];
  if (!d) { const birds = Object.values(S.tiles).some(t => t.id === 'birdbath') ? local.filter(a => a.bird) : []; d = pick([...local, ...birds]); } if (!d) return;
  const a = newAnimal(d.id), first = !jr(d.id).seen; jr(d.id).seen++;
  if (d.bird) { const [tx, ty] = roamSpot(a, 800, 560, 7); Object.assign(a, { x: tx + pick([-700, 700]), y: ty - 420, z: 60, path: [[tx, ty]], state: 'enter' }); }
  else { const g = pick(d.id === 'duck' ? GATES.slice(1) : GATES); Object.assign(a, { x: g.x, y: g.y, path: [[g.ix, g.iy]] }); }
  animals.push(a); Sound.play('hello'); toast({ animal: d.id, title: first ? `New visitor: ${d.name.toLowerCase()}` : d.name, text: `A ${d.name.toLowerCase()} ${d.came}.` });
}
function roamSpot(a, x, y, r) {
  const water = a.id === 'duck';
  for (let i = 0; i < 30; i++) { const gx = Math.floor(x / TILE + rand(-r, r)), gy = Math.floor(y / TILE + rand(-r * .7, r * .7)), c = cellAt(gx, gy); if (gx < 1 || gy < 3 || gy > 14 || !passable(gx, gy, water)) continue; if (water && c !== 2 && i < 18) continue; return [(gx + rand(.25, .75)) * TILE, (gy + rand(.3, .75)) * TILE]; }
  return [x, y];
}
function careFor(a) {
  const pts = POINTS[a.need], d = animalById[a.id]; if (a.need === 'treat') S.treats--; if (a.need === 'drink') S.can--;
  S.stat.care++; S.tot.care++; a.hearts = 1.6; a.idle = 2; a.need = null; a.next = rand(5, 9); Sound.play('care'); addPoints(pts, a.x, a.y - 62); burst(a.x, a.y - 34, 8, ['heart'], 60); progress('care');
  if (!a.needs.length) {
    const j = jr(a.id); j.n++; a.state = 'happy'; a.stay = 16; a.hearts = 4; S.stat.happy++; S.stat.who[a.id] = 1; setTimeout(() => { if (playing) addPoints(POINTS.happy, a.x, a.y - 78, 'Happy!'); }, 450);
    if (j.n === FRIEND_AT) { addPoints(POINTS.friend); toast({ animal: a.id, title: 'Best friends!', text: `The ${d.name.toLowerCase()} will now visit in any season. +${POINTS.friend} points`, big: true, ms: 5500 }); }
    else if (j.n < FRIEND_AT) toast({ animal: a.id, title: `One happy ${d.name.toLowerCase()}`, text: `${FRIEND_AT - j.n} more happy ${FRIEND_AT - j.n === 1 ? 'visit' : 'visits'} to be best friends.` });
    progress('animal', 1, a.id);
  }
}
function sendHome(a) { a.state = 'leave'; a.need = null; const d = animalById[a.id]; if (d.bird) a.path = [[a.x + (a.x < W / 2 ? -900 : 900), a.y - 500]]; else { const g = GATES.slice().sort((p, q) => Math.hypot(p.ix - a.x, p.iy - a.y) - Math.hypot(q.ix - a.x, q.iy - a.y))[0]; a.path = [...route(a.x, a.y, g.ix, g.iy, true), [g.x, g.y]]; } }
function updateAnimal(a, dt) {
  const d = animalById[a.id]; a.t += dt; a.hearts = Math.max(0, a.hearts - dt); if (a.hearts > 0 && Math.random() < dt * 3 && !REDUCED) burst(a.x + rand(-12, 12), a.y - 40, 1, ['heart'], 26);
  const near = Math.hypot(me.x - a.x, me.y - a.y), wanted = a.need && (near < 150 || (me.goal && me.goal.a === a)); a.mv = false;
  if (a.path.length && !(wanted && a.state === 'roam' && !(d.bird && a.z > 2))) {
    const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, L = Math.hypot(dx, dy), v = d.speed * (a.state === 'leave' ? 1.35 : 1) * (d.bird ? 1.5 : 1), st = Math.min(L, v * dt);
    if (L < 2) a.path.shift(); else { a.x += dx / L * st; a.y += dy / L * st; a.mv = true; a.ph += st * (d.bird ? .12 : d.id === 'tortoise' ? .22 : .16); if (Math.abs(dx) > 4) a.flip = dx < 0 ? -1 : 1; }
    if (d.bird) { const goal = L > 60 || a.state === 'leave' ? 58 : L * .9; a.z += (goal - a.z) * Math.min(1, dt * 4); }
  } else if (d.bird) a.z = Math.max(0, a.z - dt * 120);
  if (wanted && a.state === 'roam' && near > 24) a.flip = me.x < a.x ? -1 : 1;
  if (a.show) return;
  if (a.state === 'enter' && !a.path.length) { a.state = 'roam'; a.idle = .3; }
  if (a.state === 'leave') { if (!a.path.length) a.gone = true; return; }
  if (a.state === 'happy') { a.stay -= dt; if (a.stay <= 0) return sendHome(a); }
  if (a.state === 'roam') {
    if (a.need) { a.patience -= dt * (near < 160 ? .25 : 1); if (a.patience <= 0) { toast({ animal: a.id, text: `The ${d.name.toLowerCase()} wandered off. Maybe next time.` }); return sendHome(a); } }
    else if ((a.next -= dt) <= 0 && !a.path.length) { a.need = a.needs.shift(); a.patience = 80; Sound.play('hello'); }
  }
  if (!a.path.length && a.state !== 'enter' && (a.idle -= dt) <= 0) {
    const [tx, ty] = roamSpot(a, a.id === 'duck' ? POND.x : a.x, a.id === 'duck' ? POND.y : a.y, a.id === 'duck' ? 2 : 4); a.path = d.bird ? [[tx, ty]] : route(a.x, a.y, tx, ty, a.id === 'duck'); if (!a.path.length) a.path = [[tx, ty]]; a.idle = rand(2, 5) + (a.need ? 4 : 0) + (dark() > .35 ? 3 : 0);
  }
}

/* ---------------------------------------------------------------- the world turns */
function slowTick(dt) {
  const s = season(), weeds = new Set(), hives = [], sprinklers = []; let messes = 0;
  for (const k in S.tiles) { const t = S.tiles[k]; if (t.k === 'mess') { messes++; t.a = Math.min(1, t.a + dt / 8); weeds.add(k); } else if (t.id === 'hive') hives.push([cx(k), cy(k)]); else if (t.id === 'sprinkler') sprinklers.push([cx(k), cy(k)]); }
  const by = (list, x, y) => list.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2);
  for (const k in S.tiles) {
    const t = S.tiles[k]; if (t.k !== 'plant' || !inSeason(t)) continue; const x = cx(k), y = cy(k), was = t.g;
    if (t.w > 0 && t.g < 1) { let v = 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (weeds.has(key(x + a, y + b))) v = .45; if (by(hives, x, y)) v *= 1.6; t.g = Math.min(1, t.g + dt * v / plantById[t.id].grow); }
    t.w = rain > .5 ? Math.min(1, t.w + dt * .3) : Math.max(0, t.w - dt * s.dry / 62); if (by(sprinklers, x, y) && t.w < .5) t.w = 1;
    if (was < 1 && t.g >= 1) { const [mx, my] = mid(x, y); S.stat.bloom++; addPoints(POINTS.bloom, mx, my - 56, 'In flower!'); confetti(mx, my - 40, 14); Sound.play('bloom'); progress('bloom'); }
  }
  if ((messIn -= dt) <= 0) { messIn = s.weedEvery * rand(.7, 1.3); if (messes < 15) addMess(pick(s.mess)); }
  if ((spawnIn -= dt) <= 0) { spawnIn = s.animalEvery * rand(.8, 1.25) / (.75 + beauty / 120); arrive(); }
  beauty = measureBeauty(); progress('beauty', beauty);
}
function addMess(id) {
  const plants = Object.keys(S.tiles).filter(k => S.tiles[k].k === 'plant');
  for (let i = 0; i < 40; i++) { let x = Math.floor(rand(1, COLS - 1)), y = Math.floor(rand(3, ROWS - 1)); if (plants.length && i < 14 && Math.random() < .6) { const k = pick(plants); x = cx(k) + pick([-1, 0, 1]); y = cy(k) + pick([-1, 0, 1]); } if (canPlace(x, y) && Math.hypot((x + .5) * TILE - me.x, (y + .5) * TILE - me.y) > 70) { S.tiles[key(x, y)] = { k: 'mess', id, a: 0, v: Math.floor(Math.random() * 4) }; return; } }
}
function nextSeason() {
  const prev = S.season, last = S.stat; S.season = (S.season + 1) % 4; if (!S.season) S.year++; S.t = 0; S.stat = blankStat();
  for (const k in S.tiles) { const t = S.tiles[k]; if (t.k === 'mess' && (S.season === 3 || t.id === 'snow' || (t.id === 'leaves' && S.season !== 2))) delete S.tiles[k]; else if (t.k === 'plant' && inSeason(t) && !plantById[t.id].bloom.includes(prev)) { t.g = .2; t.w = .5; } }
  for (const a of animals) if (a.state !== 'leave') sendHome(a);
  beauty = measureBeauty(); planRain(); newGoals(); spawnIn = 5; messIn = 4; fadeFrom = prev; fade = 0; weather = []; sel = null; renderTray(); seasonCard(last, prev); save();
}
function update(dt) {
  now += dt; if (fade < 1) fade = Math.min(1, fade + dt / 1.6);
  if (playing) {
    S.t += dt; if (S.t >= SEASON_SECONDS) return nextSeason();
    const due = S.rains[S.rained]; if (due !== undefined && S.t > due + 14) S.rained++; const wet = due !== undefined && S.t > due && S.t < due + 14;
    if (wet && rain === 0) toast({ text: 'Here comes the rain. It waters every plant for you.', plain: true }); rain = clamp(rain + (wet ? dt : -dt) / 1.5, 0, 1);
    if ((tick += dt) > .25) { slowTick(tick); tick = 0; }
    updatePlayer(dt); Sound.tune(S.season);
  }
  for (const a of animals) updateAnimal(a, dt); animals = animals.filter(a => !a.gone);
  for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } parts = parts.filter(p => p.life > 0);
  for (const f of floats) { f.life -= dt; f.y -= dt * 26; } floats = floats.filter(f => f.life > 0);
  updateFlutter(dt); updateWeather(dt); updateCamera(dt);
}
function updatePlayer(dt) {
  if (me.act) { const a = me.act, was = a.u; a.u += dt / a.dur; if (was < .55 && a.u >= .55) finish(a.job); if (a.u >= 1) me.act = null; me.mv = false; target = null; return; }
  let dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0); me.mv = false; const sp = 225;
  if (dx || dy) { me.path = me.goal = null; const L = Math.hypot(dx, dy); walk(dx / L * sp * dt, dy / L * sp * dt); }
  else if (me.goal || me.path) {
    if (me.goal) { let j = me.goal; if (j.type === 'care') { j = jobFor(j.a); if (!j) { me.goal = me.path = null; return; } if ((me.re = (me.re || 0) - dt) <= 0) { me.re = .4; me.path = route(me.x, me.y, j.x, j.y); } } if (inReach(j)) { me.goal = me.path = null; perform(j); return; } if (!me.path || !me.path.length) { me.goal = me.path = null; return; } }
    if (me.path.length) { while (me.path.length > 1 && clearLine(me.x, me.y, ...me.path[1])) me.path.shift(); const [tx, ty] = me.path[0], ex = tx - me.x, ey = ty - me.y, L = Math.hypot(ex, ey), st = sp * dt; if (L <= st + 1) me.path.shift(); else { const ox = me.x, oy = me.y; walk(ex / L * st, ey / L * st); if (Math.hypot(me.x - ox, me.y - oy) < st * .2) me.path.shift(); } } else me.path = null;
  }
  target = findTarget(); if (keys.act && target) perform(target);
}
function walk(dx, dy) {
  const stuck = blocked(me.x, me.y), ox = me.x, oy = me.y; if (stuck || !blocked(me.x + dx, me.y)) me.x += dx; else if (!dy || Math.abs(dy) < 1) for (const o of [-9, 9]) if (!blocked(me.x + dx, me.y + o)) { me.y += Math.sign(o) * Math.abs(dx) * .7; break; }
  if (stuck || !blocked(me.x, me.y + dy)) me.y += dy; else if (!dx || Math.abs(dx) < 1) for (const o of [-14, 14]) if (!blocked(me.x + o, me.y + dy)) { me.x += Math.sign(o) * Math.abs(dy) * .7; break; }
  me.x = clamp(me.x, TILE + 14, W - TILE - 14); me.y = clamp(me.y, TILE * 2, H - TILE - 6);
  if (Math.abs(dx) > Math.abs(dy) * .9) { me.dir = 1; me.flip = dx < 0 ? -1 : 1; } else { me.dir = dy < 0 ? 2 : 0; me.flip = 1; }
  const m = Math.hypot(me.x - ox, me.y - oy); me.mv = m > .2; me.ph += m * .085; S.tot.moved += m;
}
function go(j) { me.goal = j; me.re = 0; if (inReach(j)) { me.path = null; return; } let { x, y } = j; if (j.type === 'place' && Math.hypot(me.x - x, me.y - y) < 70) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [cx(j.key) + a, cy(j.key) + b]).find(c => passable(...c)); if (n) [x, y] = mid(...n); } me.path = route(me.x, me.y, x, y); }
function walkTo(x, y) { me.goal = null; me.path = route(me.x, me.y, clamp(x, TILE + 16, W - TILE - 16), clamp(y, TILE * 2, H - TILE - 8)); }
function tap(sx, sy) {
  for (const m of markers) if (Math.hypot(sx - m.sx, sy - m.sy) < 30) return m.a ? go(jobFor(m.a) || { type: 'care', a: m.a, x: m.a.x, y: m.a.y }) : go(m.job());
  const x = sx / ZOOM + cam.x, y = sy / ZOOM + cam.y, inBox = (o, w, h) => Math.abs(x - o.x) < w && y > o.y - h && y < o.y + 14;
  const a = animals.filter(a => Math.hypot(a.x - x, (a.y - 24 - a.z) - y) < 46).sort((p, q) => (q.need ? 1 : 0) - (p.need ? 1 : 0))[0];
  if (a) { const j = jobFor(a); if (j) return go(j); a.hearts = Math.max(a.hearts, .8); return walkTo(a.x, a.y + 20); }
  if (inBox(WELL, 44, 110)) return fillJob() ? go(fillJob()) : walkTo(WELL.x, WELL.y + 30); if (inBox(CART, 64, 120)) return treatJob() ? go(treatJob()) : walkTo(CART.x, CART.y + 30);
  const gx = Math.floor(x / TILE), gy = Math.floor(y / TILE), j = jobAt(gx, gy) || (S.tiles[key(gx, gy + 1)] && y % TILE > 18 ? jobAt(gx, gy + 1) : null); if (j) go(j); else walkTo(x, y);
}

/* ---------------------------------------------------------------- sparkle, weather, camera */
function burst(x, y, n, cols, v) { if (REDUCED) n = Math.min(n, 3); for (let i = 0; i < n; i++) { const h = cols[0] === 'heart'; parts.push({ x: x + rand(-8, 8), y: y + rand(-6, 6), vx: rand(-1, 1) * v * (h ? .4 : 1), vy: -rand(.3, 1) * v, g: h ? -10 : 320, life: rand(.4, .8) + (h ? .5 : 0), r: rand(2, 4.4), col: pick(cols), h }); } }
function confetti(x, y, n) { burst(x, y, n, ['#ff7fa5', '#ffd447', '#ffffff', '#9fd4f2', '#b583ec'], 190); }
function updateFlutter(dt) {
  const want = REDUCED || S.season > 1 || dark() > .3 || rain > .3 ? 0 : 2 + Math.floor(beauty / 14); if (flutter.length < want && Math.random() < dt * 1.5) flutter.push({ x: rand(0, W), y: -20, t: rand(0, 9), col: pick(['#ffffff', '#ffd447', '#ff9dbd', '#8fb8ff', '#ff9a4a']), to: null, rest: 0 });
  for (const f of flutter) { f.t += dt; if (f.rest > 0) { f.rest -= dt; continue; } if (!f.to) { const b = Object.keys(S.tiles).filter(k => S.tiles[k].k === 'plant' && S.tiles[k].g >= 1 && inSeason(S.tiles[k])); const k = b.length ? pick(b) : key(Math.floor(rand(2, 24)), Math.floor(rand(4, 15))); f.to = want ? [...mid(cx(k), cy(k))] : [f.x, -60]; f.to[1] -= want ? 46 : 0; } const dx = f.to[0] - f.x, dy = f.to[1] - f.y, L = Math.hypot(dx, dy); if (L < 6) { if (!want) f.dead = true; f.to = null; f.rest = rand(1, 4); } else { f.x += (dx / L * 62 + Math.sin(f.t * 5) * 34) * dt; f.y += (dy / L * 62 + Math.cos(f.t * 7) * 44) * dt; } }
  flutter = flutter.filter(f => !f.dead);
}
function updateWeather(dt) {
  if (REDUCED) return; const n = [22, 16, 30, 95][S.season]; while (weather.length < n) weather.push({ x: Math.random(), y: Math.random(), z: rand(.5, 1), t: rand(0, 9), v: Math.floor(rand(0, 4)) });
  for (const p of weather) { p.t += dt; const k = S.season; p.y += dt * p.z * [.045, -.012, .075, .085][k]; p.x += dt * (Math.sin(p.t * 1.3) * .03 + [.018, .004, .03, .006][k]); if (p.y > 1.04) { p.y = -.04; p.x = Math.random(); } if (p.y < -.05) p.y = 1.03; if (p.x > 1.04) p.x = -.04; if (p.x < -.05) p.x = 1.03; }
}
function updateCamera(dt, snap) {
  const w = VW / ZOOM, h = VH / ZOOM, tray = playing ? TRAY / ZOOM : 0; let tx = me.x - w / 2, ty = me.y - 30 - (h - tray) / 2;
  if (!playing) { tx = 800 - w * (VW > 700 ? .66 : .5); ty = VW > 700 ? 20 : 60; }
  tx = w > W ? (W - w) / 2 : clamp(tx, 0, W - w); ty = clamp(ty, 0, Math.max(0, H + Math.min(tray, BELOW - 20) - h)); const k = snap ? 1 : 1 - Math.exp(-dt * 5); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
}

/* ---------------------------------------------------------------- drawing */
const cache = new Map(), grounds = new Map(), night = document.createElement('canvas'), nc = night.getContext('2d');
function sprite(k, l, t, w, h, draw) { let s = cache.get(k); if (!s) { const cv = document.createElement('canvas'), q = Math.min(SS, 2.5); cv.width = Math.ceil(w * q); cv.height = Math.ceil(h * q); const c = cv.getContext('2d'); c.scale(q, q); c.translate(-l, -t); draw(c); s = { cv, l, t, w, h }; cache.set(k, s); } return s; }
function put(c, s, x, y, skew = 0, k = 1, sy = k) { if (!skew && k === 1 && sy === 1) return c.drawImage(s.cv, x + s.l, y + s.t, s.w, s.h); c.save(); c.translate(x, y); c.transform(k, 0, skew, sy, 0, 0); c.drawImage(s.cv, s.l, s.t, s.w, s.h); c.restore(); }
function ground(s) {
  let g = grounds.get(s); if (g) return g; const q = Math.min(SS, VW < 820 ? 1.25 : 1.75), mk = (h, y, f) => { const cv = document.createElement('canvas'); cv.width = W * q; cv.height = h * q; const c = cv.getContext('2d'); c.scale(q, q); c.translate(0, -y); f(c, s); return cv; };
  g = { q, base: mk(H + BELOW, 0, paintGround), front: mk(BELOW + 100, H - 100, paintFront) }; for (const k of grounds.keys()) if (k !== S.season && k !== fadeFrom) grounds.delete(k); grounds.set(s, g); return g;
}
function tint(c, w, h, col) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(-w, -h, w * 2, h * 2); c.globalCompositeOperation = 'source-over'; }
const HEIGHT = { sunflower: 98, rose: 56, holly: 64, hyacinth: 56, lavender: 52, tulip: 66, daffodil: 60, dahlia: 66 };
function drawPlant(c, k, t) {
  const [x, y] = mid(cx(k), cy(k)); if (!inSeason(t)) return put(c, sprite('sleep' + S.season, -40, -44, 80, 60, q => asleep(q, S.season)), x, y);
  const st = stage(t), dry = t.w <= .02, sway = REDUCED ? 0 : Math.sin(now * 1.6 + x * .02 + y * .013) * .035;
  if (st === 0) return put(c, sprite('seed' + t.id, -20, -34, 60, 44, q => { for (const [a, b] of [[-12, -2], [0, 4], [11, -3]]) { ell(q, a, b + 1.5, 5, 2.6, 'rgba(60,30,20,.35)'); ell(q, a, b, 3, 2, '#f3dfae'); } line(q, [17, 1, 17, -14], '#fff', 3); form(q, P(p => p.roundRect(8, -28, 19, 14, 2)), plantById[t.id].packet, 2); }), x, y);
  const s = sprite(`p${t.id}${st}${st > 1 ? t.v : ''}${dry}`, -54, -112, 108, 128, q => { if (st === 1) sprout(q, true); else PLANT_ART[t.id](q, st, t.v); if (dry) tint(q, 140, 140, 'rgba(176,140,74,.42)'); });
  const grow = st === 1 ? .8 + (t.g - .18) / .32 * .3 : st === 2 ? .82 + (t.g - .5) * .36 : 1.06; put(c, s, x, y, sway, grow, grow * (dry ? .84 : 1));
}
function decorInfo(k, t) { const x = cx(k), y = cy(k), f = (a, b) => { const q = S.tiles[key(x + a, y + b)]; return !!q && q.id === 'fence'; }; return { v: t.v, s: S.season, winter: S.season === 3, ...(t.id === 'fence' ? { l: f(-1, 0), r: f(1, 0), u: f(0, -1), d: f(0, 1) } : {}) }; }
function drawDecor(c, k, t) {
  const [x, y] = mid(cx(k), cy(k)), o = decorInfo(k, t); put(c, sprite(`d${t.id}${t.id === 'paving' ? t.v : ''}${o.s}${o.l}${o.r}${o.u}${o.d}`, -52, -116, 104, 150, q => DECOR_ART[t.id](q, o)), x, y);
  if (REDUCED || o.winter) return;
  if (t.id === 'fountain') { for (let i = 0; i < 14; i++) { const u = (now * .9 + i / 14) % 1, a = i * 2.4, r = u * 15; ell(c, x + Math.cos(a) * r, y - 66 - Math.sin(u * Math.PI) * 12 + u * 22, 1.8, 2.3, '#e3f6ff'); } for (let i = 0; i < 8; i++) { const u = (now * 1.2 + i / 8) % 1, sx = (i / 7 - .5) * 34; ell(c, x + sx * (1 + u * .2), y - 42 + u * u * 27, 1.5, 3, '#bfe9fa'); } }
  if (t.id === 'sprinkler') for (let i = 0; i < 20; i++) { const u = (now * .8 + i / 20) % 1, a = now * 1.4 + i * 1.9; ell(c, x + Math.cos(a) * u * 76, y - 22 + Math.sin(a) * u * 40 - Math.sin(u * Math.PI) * 22, 1.9, 1.9, 'rgba(225,246,255,.9)'); }
  if (t.id === 'hive' && S.season < 3) for (let i = 0; i < 4; i++) { const a = now * (1.4 + i * .3) + i * 2, bx = x + Math.cos(a) * (24 + i * 5), by = y - 30 + Math.sin(a * 1.7) * 20; ell(c, bx, by - 2, 2.6, 1.8, '#ffffffcc'); ell(c, bx, by, 3, 2.2, '#ffc72e'); ell(c, bx + .6, by, .9, 2.1, '#3a2a1a'); }
}
function bubble(c, x, y, name, left) {
  const b = REDUCED ? 0 : Math.sin(now * 3) * 2; y += b; ell(c, x - 7, y + 24, 3, 2.6, '#fff'); ell(c, x - 3, y + 20, 4.6, 3.8, '#fff'); ell(c, x + 1, y + 2, 21, 20, 'rgba(20,45,60,.2)'); ell(c, x, y, 20.5, 19.5, '#fff');
  c.beginPath(); c.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(left, 0, 1)); c.strokeStyle = left > .35 ? '#7fce74' : '#ff5d86'; c.lineWidth = 3; c.stroke(); icon(c, name, x, y, .98);
}
function ring(c, x, y, r) { c.save(); c.translate(x, y); c.scale(1, .68); c.beginPath(); c.arc(0, 0, r + (REDUCED ? 0 : Math.sin(now * 5) * 1.5), 0, TAU); c.strokeStyle = '#17402f88'; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffd447'; c.lineWidth = 3.6; c.stroke(); c.restore(); }
const needIcon = a => a.need === 'treat' ? animalById[a.id].food : a.need === 'drink' ? 'drop' : 'heart';

function draw() {
  const c = vc, sx = cam.x, sy = cam.y, sw = VW / ZOOM, sh = VH / ZOOM, seen = (x, y, m) => x > sx - m && x < sx + sw + m && y > sy - 40 && y < sy + sh + m + 60;
  c.setTransform(SS, 0, 0, SS, -sx * SS, -sy * SS); const vx = Math.max(0, sx), vw = Math.min(sw, W - vx), vh = Math.min(sh, H + BELOW - sy);
  const blit = (cv, q, y0, h) => { const a = Math.max(sy, y0), b = Math.min(sy + sh, y0 + h); if (b > a) c.drawImage(cv, vx * q, (a - y0) * q, vw * q, (b - a) * q, vx, a, vw, b - a); };
  if (sw > W || sh > vh) { c.fillStyle = dk(season().hedge, .3); c.fillRect(sx, sy, sw, sh); }
  if (fade < 1) { const g = ground(fadeFrom); blit(g.base, g.q, 0, H + BELOW); } const g = ground(S.season); c.globalAlpha = fade; blit(g.base, g.q, 0, H + BELOW); c.globalAlpha = 1;
  const winter = S.season === 3, list = [];
  if (!winter && !REDUCED) for (let i = 0; i < 9; i++) { const u = (now * .16 + i * .37) % 1, a = i * 2.2; c.globalAlpha = Math.sin(u * Math.PI) * .75; line(c, [POND.x + Math.cos(a) * 92 - 9, POND.y + Math.sin(a) * 52, POND.x + Math.cos(a) * 92 + 9 + u * 8, POND.y + Math.sin(a) * 52], '#e6f8ff', 2); } c.globalAlpha = 1;
  for (const k in S.tiles) {
    const t = S.tiles[k], [x, y] = mid(cx(k), cy(k)); if (!seen(x, y, 90)) continue;
    if (t.k === 'plant') { const w = Math.round(t.w * 4) / 4; if (inSeason(t)) put(c, sprite('soil' + w + winter, -36, -28, 72, 56, q => soil(q, w, winter)), x, y); list.push([y, () => drawPlant(c, k, t)]); }
    else if (t.id === 'paving') drawDecor(c, k, t);
    else if (t.k === 'decor') list.push([y + 4, () => drawDecor(c, k, t)]);
    else list.push([y, () => put(c, sprite(`m${t.id}${t.v}`, -44, -64, 88, 84, q => MESS_ART[t.id](q, t.v)), x, y, t.id === 'weed' && !REDUCED ? Math.sin(now * 1.4 + x) * .03 : 0, .55 + t.a * .5)]);
  }
  const ghost = playing && sel && hover && sel.k !== 'dig' ? [Math.floor(hover.x / TILE), Math.floor(hover.y / TILE)] : null, tg = me.goal || target;
  if (ghost) { const ok = canPlace(...ghost), [x, y] = mid(...ghost); if (cellAt(...ghost) !== 1) { c.globalAlpha = ok ? .65 : .3; if (ok) { if (sel.k === 'plant') { put(c, sprite('soil1' + winter, -36, -28, 72, 56, q => soil(q, 1, winter)), x, y); const inS = plantById[sel.id].bloom.includes(S.season); put(c, inS ? sprite(`p${sel.id}30false`, -54, -112, 108, 128, q => PLANT_ART[sel.id](q, 3, 0)) : sprite('sleep' + S.season, -40, -44, 80, 60, q => asleep(q, S.season)), x, y); } else drawDecor(c, key(...ghost), { id: sel.id, v: 1 }); } c.globalAlpha = 1; ring(c, x, y, 34); } }
  if (playing && tg) { const a = tg.a; if (a) ring(c, a.x, a.y - 1, 30); else if (!(ghost && tg.type === 'place')) ring(c, tg.x, tg.y - (tg.key ? 0 : 4), tg.type === 'fill' ? 50 : tg.type === 'treat' ? 74 : 34); }
  const lit = dark() > .12, stat = (k, l, t, w, h, f) => sprite(k + S.season, l, t, w, h, f);
  list.push([COTTAGE.y - 6, () => { put(c, stat('cottage' + lit, -210, -290, 420, 320, q => cottage(q, S.season, lit)), COTTAGE.x, COTTAGE.y); if (!REDUCED && S.season !== 1) for (let i = 0; i < 5; i++) { const u = (now * .16 + i / 5) % 1; c.globalAlpha = (1 - u) * .55; ell(c, COTTAGE.x + 87 + Math.sin(u * 5 + i) * 8 * u + u * 24, COTTAGE.y - 262 - u * 70, 6 + u * 14, 5 + u * 12, '#ffffff'); } c.globalAlpha = 1; }]);
  list.push([WELL.y, () => put(c, stat('well', -60, -120, 120, 140, q => well(q, winter)), WELL.x, WELL.y)], [CART.y, () => put(c, stat('cart', -80, -130, 160, 150, q => cart(q, winter)), CART.x, CART.y)]);
  for (const t of TREES) list.push([t.y, () => { const behind = playing && me.y < t.y - 14 && me.y > t.y - 240 && Math.abs(me.x - t.x) < 112; t.a = (t.a ?? 1) + ((behind ? .42 : 1) - (t.a ?? 1)) * .12; c.globalAlpha = t.a; put(c, stat('tree' + t.kind, -150, -260, 300, 290, q => { q.scale(t.k, t.k); tree(q, t.kind, S.season); }), t.x, t.y, REDUCED ? 0 : Math.sin(now * .8 + t.x) * .006); c.globalAlpha = 1; }]);
  for (const a of animals) if (seen(a.x, a.y, 120)) list.push([a.y, () => {
    const swim = a.id === 'duck' && cellAt(Math.floor(a.x / TILE), Math.floor(a.y / TILE)) === 2 && !winter; if (!swim) { const k = 1 - a.z / 130; ell(c, a.x + 3, a.y + 1, (a.id === 'deer' ? 26 : 21) * k, 6.5 * k, 'rgba(20,45,60,.26)'); }
    c.save(); c.translate(a.x, a.y - a.z); c.scale(a.flip, 1); const doze = !a.mv && !a.need && a.state !== 'happy' && dark() > .35; drawAnimal(c, a.id, a.ph, a.mv, { t: a.t, fly: a.z > 3, swim, shut: doze || a.hearts > 0 || Math.sin(a.t * 1.1) > .985 }); c.restore();
  }]);
  list.push([me.y, () => { c.save(); c.translate(me.x, me.y); c.scale(me.flip, 1); gardener(c, me.dir, me.ph, me.mv, me.act, now, winter); c.restore(); }]);
  list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
  blit(g.front, g.q, H - 100, BELOW + 100);
  for (const f of flutter) { const w = f.rest > 0 ? .35 + Math.abs(Math.sin(f.t * 2)) * .65 : Math.abs(Math.sin(f.t * 15)); ell(c, f.x - 5 * w, f.y - 2, 5.4 * w, 6, f.col, -.4); ell(c, f.x + 5 * w, f.y - 2, 5.4 * w, 6, dk(f.col, .1), .4); ell(c, f.x - 3.6 * w, f.y + 4, 3.6 * w, 4, f.col); ell(c, f.x + 3.6 * w, f.y + 4, 3.6 * w, 4, dk(f.col, .1)); ell(c, f.x, f.y, 1.4, 6, '#4a3040'); }
  for (const p of parts) { c.globalAlpha = Math.min(1, p.life * 3); if (p.h) icon(c, 'heart', p.x, p.y, p.r * .16); else ell(c, p.x, p.y, p.r, p.r * .85, p.col); } c.globalAlpha = 1;
  drawSky(c, sx, sy, sw, sh);
  // signals sit above the weather so they always read
  if (playing) {
    for (const k in S.tiles) { const t = S.tiles[k]; if (!thirsty(t)) continue; const [x, y] = mid(cx(k), cy(k)); if (!seen(x, y, 60)) continue; const st = stage(t), h = st === 0 ? 40 : st === 1 ? 42 : st === 2 ? (HEIGHT[t.id] || 52) * .74 + 12 : (HEIGHT[t.id] || 52) + 14, b = REDUCED ? 0 : Math.sin(now * 3 + x) * 2.5; put(c, sprite('drop', -16, -16, 32, 34, q => { q.save(); q.lineWidth = 6; q.strokeStyle = '#fff'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(0, -11); q.bezierCurveTo(3, -5, 8.5, -1, 8.5, 4); q.arc(0, 4, 8.5, 0, Math.PI); q.bezierCurveTo(-8.5, -1, -3, -5, 0, -11); q.stroke(); q.restore(); ICON.drop(q); }), x, y - h + b, 0, .92); }
    for (const a of animals) if (a.need) { const h = { deer: 96, cat: 66, fox: 66 }[a.id] || 70; bubble(c, a.x + a.flip * 6, a.y - h - a.z - 12, needIcon(a), a.patience / 80); }
    if (!S.can) bounce(c, WELL.x, WELL.y - 124); if (!S.treats) bounce(c, CART.x, CART.y - 138);
  }
  c.textAlign = 'center'; for (const f of floats) { c.globalAlpha = Math.min(1, f.life * 2); word(c, f.text, f.x, f.y, 25, '#ffd447'); if (f.sub) word(c, f.sub, f.x, f.y - 22, 17, '#fff'); } c.globalAlpha = 1;
  c.setTransform(SS / ZOOM, 0, 0, SS / ZOOM, 0, 0); if (playing) drawHelpers(c);
}
function word(c, s, x, y, px, col) { c.font = `800 ${px}px Grandstander, "Trebuchet MS", sans-serif`; c.lineJoin = 'round'; c.lineWidth = px * .3; c.strokeStyle = '#17402f'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }
function bounce(c, x, y) { const b = REDUCED ? 0 : Math.abs(Math.sin(now * 4)) * 10; form(c, P(p => { p.moveTo(x - 7, y - 24 - b); p.lineTo(x + 7, y - 24 - b); p.lineTo(x + 7, y - 10 - b); p.lineTo(x + 16, y - 10 - b); p.lineTo(x, y + 8 - b); p.lineTo(x - 16, y - 10 - b); p.lineTo(x - 7, y - 10 - b); p.closePath(); }), '#ffd447', 3, 1.4); }
function drawSky(c, sx, sy, sw, sh) {
  const k = S.season, d = dark();
  for (const p of weather) { if (k === 1 && d > .1) continue; const x = sx + p.x * sw, y = sy + p.y * sh; if (k === 0) ell(c, x, y, 4.4 * p.z, 2.6 * p.z, p.v % 2 ? '#ffc4da' : '#fff0f5', p.t * 1.6); else if (k === 1) { c.globalAlpha = .6; ell(c, x, y, 1.8, 1.8, '#fff8c8'); c.globalAlpha = 1; } else if (k === 2) leaf(c, x, y, 13 * p.z, 5 * p.z, p.t * 1.8, ['#e8782c', '#f2a531', '#c8452c', '#f7c14a'][p.v]); else { c.globalAlpha = .9; ell(c, x, y, 3.4 * p.z, 3.4 * p.z, '#ffffff'); c.globalAlpha = 1; } }
  if (rain > 0) { c.fillStyle = `rgba(50,80,130,${rain * .2})`; c.fillRect(sx, sy, sw, sh); c.beginPath(); for (let i = 0; i < 130 * rain; i++) { const r = (i * 97.31) % 1, u = (now * (1.1 + (i % 5) * .12) + i * .618) % 1, x = sx + ((i * 61.8 + i * i * 3.3) % (sw + 80)) - u * 40, y = sy + u * (sh + 60) - 30; c.moveTo(x, y); c.lineTo(x - 4, y + 17); } c.strokeStyle = 'rgba(225,242,255,.6)'; c.lineWidth = 1.8; c.stroke(); }
  const t = dayT(), gold = t > .56 && t < .78 ? Math.sin((t - .56) / .22 * Math.PI) : 0; if (gold > 0) { c.fillStyle = `rgba(255,138,60,${gold * .17})`; c.fillRect(sx, sy, sw, sh); }
  if (d <= 0) return;
  const q = .25; night.width = Math.ceil(sw * q); night.height = Math.ceil(sh * q); nc.setTransform(q, 0, 0, q, -sx * q, -sy * q); nc.fillStyle = `rgba(22,30,88,${d})`; nc.fillRect(sx, sy, sw, sh); nc.globalCompositeOperation = 'destination-out';
  const lamps = [[COTTAGE.x - 88, COTTAGE.y - 40, 120], [COTTAGE.x + 88, COTTAGE.y - 40, 120], [COTTAGE.x, COTTAGE.y - 20, 100], [me.x, me.y - 30, 120, 0, .5]]; for (const key0 in S.tiles) if (S.tiles[key0].id === 'lantern') { const [x, y] = mid(cx(key0), cy(key0)); lamps.push([x, y - 50, 170, 1]); }
  for (const [x, y, r, , soft] of lamps) { const g = nc.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${soft || .9})`); g.addColorStop(1, 'rgba(0,0,0,0)'); nc.fillStyle = g; nc.fillRect(x - r, y - r, r * 2, r * 2); } nc.globalCompositeOperation = 'source-over'; c.drawImage(night, sx, sy, sw, sh);
  c.globalCompositeOperation = 'lighter'; for (const [x, y, r, lamp] of lamps) { if (x === me.x) continue; const g = c.createRadialGradient(x, y - (lamp ? 12 : 0), 0, x, y, r * .6); g.addColorStop(0, `rgba(255,190,90,${d * .8})`); g.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  if (k === 1 && !REDUCED) for (let i = 0; i < 26; i++) { const x = (i * 277 + Math.sin(now * .5 + i) * 40) % W, y = 220 + (i * 173 + Math.cos(now * .4 + i * 2) * 30) % (H - 260), a = Math.max(0, Math.sin(now * 2 + i * 1.7)) * d * 2; ell(c, x, y, 8, 8, `rgba(190,230,70,${a * .28})`); ell(c, x, y, 2.4, 2.4, `rgba(240,255,150,${a})`); } c.globalCompositeOperation = 'source-over';
}
/* name of the nearest job, and pointers to anything off the edge of the screen */
function drawHelpers(c) {
  markers = []; const tp = VW < 821 ? 150 : 96, bt = TRAY + 44, side = 34;
  const flag = (x, y, o) => { const sx = (x - cam.x) * ZOOM, sy = (y - cam.y) * ZOOM; if (sx > 0 && sx < VW && sy > 30 && sy < VH - TRAY) return; const px = clamp(sx, side, VW - side), py = clamp(sy, px < SAFE.lx ? SAFE.l : px > SAFE.rx ? SAFE.r : tp, VH - bt), a = Math.atan2(sy - py, sx - px); c.save(); c.translate(px, py); c.save(); c.rotate(a); c.beginPath(); c.moveTo(32, 0); c.lineTo(17, -11); c.lineTo(17, 11); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.restore(); ell(c, 0, 0, 24, 24, '#fff'); ell(c, 0, 0, 21, 21, o.a ? '#ffd447' : '#17402f'); if (o.a) c.drawImage(face2(o.a.id), -20, -21, 40, 40); else icon(c, o.icon, 0, 0, 1.15); if (o.a) { ell(c, 17, 15, 11, 11, '#fff'); icon(c, needIcon(o.a), 17, 15, .56); } c.restore(); markers.push({ sx: px, sy: py, a: o.a, job: o.job }); };
  for (const a of animals) if (a.need) flag(a.x, a.y - 30, { a }); if (!S.can) flag(WELL.x, WELL.y - 40, { icon: 'drop', job: () => fillJob() }); if (!S.treats) flag(CART.x, CART.y - 40, { icon: 'carrot', job: () => treatJob() });
  if (!target || me.goal || document.body.classList.contains('touch')) return;
  const t = target, up = t.a ? ({ deer: 150 }[t.a.id] || 122) : t.type === 'fill' ? 132 : t.type === 'treat' ? 146 : t.type === 'place' ? 52 : S.tiles[t.key]?.k === 'plant' ? 84 : S.tiles[t.key]?.k === 'decor' ? 100 : 68; const under = !t.a && t.key && t.y > me.y + 12; let x = (t.x - cam.x) * ZOOM, y = (under ? t.y + 42 - cam.y : t.y - up - cam.y) * ZOOM;
  c.font = '800 16px Grandstander, "Trebuchet MS", sans-serif'; c.textAlign = 'left'; const k = 'Space', kw = c.measureText(k).width + 14, w = kw + c.measureText(t.label).width + 24; x = clamp(x - w / 2, 8, VW - w - 8); y = clamp(y, 44, VH - TRAY - 24);
  c.fillStyle = '#17402f'; c.beginPath(); c.roundRect(x, y - 17, w, 34, 10); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x + 6, y - 11, kw, 22, 6); c.fill(); c.fillStyle = '#17402f'; c.fillText(k, x + 13, y + 6); c.fillStyle = '#fff'; c.fillText(t.label, x + kw + 14, y + 6);
}
const faces = new Map();
function face2(id) { let f = faces.get(id); if (!f) { f = document.createElement('canvas'); f.width = f.height = 96; portrait(f.getContext('2d'), id, 96, 96); faces.set(id, f); } return f; }
/* an animal centred in a w by h box */
function portrait(c, id, w, h, shadow) {
  const tall = { deer: 88, bluebird: 42, robin: 42, frog: 34, tortoise: 40, hedgehog: 36, duck: 48, squirrel: 54, cat: 58, fox: 50, rabbit: 64, hare: 66 }[id], wide = { deer: 62, fox: 78, duck: 60, tortoise: 70, hedgehog: 64, cat: 56, squirrel: 52 }[id] || 54, k = Math.min(h * .8 / tall, w * .82 / wide) * .9, off = { fox: -7, squirrel: -8, duck: -2, tortoise: 5, cat: 0, bluebird: -5, robin: -5, deer: 3 }[id] || 0;
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.translate(w / 2 - off * k, h * .9); c.scale(k / animalById[id].size, k / animalById[id].size); if (!shadow) ell(c, 2, 0, 24, 5, 'rgba(20,45,60,.2)'); if (id === 'duck') { c.beginPath(); c.rect(-27, -70, 120, 90); c.clip(); } drawAnimal(c, id, 0, false, { t: 1 }); c.restore();
}
function resize() {
  VW = innerWidth; VH = innerHeight; const dpr = Math.min(devicePixelRatio || 1, VW < 821 ? 2 : 2.5), z = Math.max(clamp(Math.min(VW * 1.15, VH) / (TILE * 9.6), .74, 1.6), VH / (H + BELOW - 30), VW / W), ss = z * dpr; ZOOM = z; view.width = Math.round(VW * dpr); view.height = Math.round(VH * dpr);
  if (Math.abs(ss - SS) > .01) { SS = ss; cache.clear(); grounds.clear(); } TRAY = document.getElementById('tray').offsetHeight + 12; document.documentElement.style.setProperty('--tray', TRAY + 'px'); updateCamera(0, true); if (S) draw();
}
