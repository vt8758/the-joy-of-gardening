'use strict';
/* The tray, signs, dialogs, input and the main loop. */

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const put2 = (id, text) => { const e = $(id); if (e.textContent !== text) e.textContent = text; };
/* sharp small canvas; draw(c, w, h) in css pixels */
function paint(cv, w, h, draw) { const q = Math.min(3, (devicePixelRatio || 1) * 1.5); cv.width = w * q; cv.height = h * q; const c = cv.getContext('2d'); c.scale(q, q); draw(c, w, h); return cv; }

/* ---------------------------------------------------------------- notices */
function toast({ title, text, animal, big, plain, ms = 3600 }) {
  if (!playing) return; const t = el('div', 'toast' + (big ? ' big' : '') + (animal ? '' : ' plain'));
  if (animal) { const cv = paint(el('canvas'), 46, 46, (c, w, h) => { c.fillStyle = season().accent; c.fillRect(0, 0, w, h); portrait(c, animal, w, h); }); t.append(cv); }
  const d = el('div'); if (title) d.append(el('b', '', title)); if (text) d.append(document.createTextNode(text)); t.append(d); $('toasts').append(t);
  while ($('toasts').children.length > (VW < 821 ? 2 : 3)) $('toasts').firstChild.remove(); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 420); }, ms);
}
const touchy = () => document.body.classList.contains('touch');
const LESSONS = [
  { done: () => S.tot.moved > 90, say: () => touchy() ? 'Tap the ground to walk there.' : 'Walk with the arrow keys, or click where you want to go.' },
  { done: () => S.tot.weed >= 2, say: () => touchy() ? 'Tap a spiky purple weed to pull it out.' : 'Walk up to a spiky purple weed and press Space to pull it out.' },
  { done: () => S.tot.water >= 3, say: () => 'Plants with a blue drop are thirsty. Water them and they will grow.' },
  { done: () => S.tot.plant >= 1, say: () => sel && sel.k === 'plant' ? (touchy() ? 'Now tap a clear patch of ground.' : 'Now face a clear patch and press Space, or click one.') : 'Your turn to plant. Pick a seed packet below.' },
  { done: () => S.tot.care >= 2, say: () => animals.some(a => a.need) ? 'A visitor wants something. Check its thought bubble and go over to help.' : '' },
];
function hint() { let s = ''; if (S.tut < LESSONS.length) { if (LESSONS[S.tut].done()) S.tut++; else s = LESSONS[S.tut].say(); } put2('hint', s); }

/* ---------------------------------------------------------------- tray */
let tab = 'plants', packetList = [];
function renderTray() {
  const box = $('packets'), r = rank(), list = tab === 'plants' ? PLANTS : DECOR, now4 = p => p.bloom && p.bloom.includes(S.season) ? 0 : 1; box.textContent = '';
  const items = list.slice().sort((a, b) => (a.rank > r) - (b.rank > r) || (a.rank > r ? a.rank - b.rank : tab === 'plants' ? now4(a) - now4(b) : 0)); packetList = items.filter(p => p.rank <= r);
  for (const p of items) {
    const locked = p.rank > r, b = el('button', 'packet' + (locked ? ' locked' : '')), k = tab === 'plants' ? 'plant' : 'decor'; b.style.setProperty('--p', p.packet || ['#7cc4d8', '#f3a3b8', '#f2c94c', '#9fcf7a'][p.rank % 4]); b.dataset.id = p.id;
    const tip = locked ? `${RANKS[p.rank - 1].at} pts` : p.bloom ? p.bloom.map(s => SEASONS[s].name.slice(0, p.bloom.length > 1 ? 3 : 9)).join(', ') : ''; b.title = p.note || 'Flowers in ' + p.bloom.map(s => SEASONS[s].name.toLowerCase()).join(' and '); b.disabled = locked;
    b.append(paint(el('canvas'), 74, 56, c => { const tall = { sunflower: 100, arch: 108, hare: 92, lantern: 92, fountain: 72, paving: 40 }[p.id] || 66, q = 52 / tall; c.translate(37, p.id === 'paving' ? 42 : 52); c.scale(q, q); if (k === 'plant') PLANT_ART[p.id](c, 3, 0); else DECOR_ART[p.id](c, { v: 1, s: 0 }); }));
    const em = el('em', '', p.name); if (tip) em.append(document.createElement('br'), el('small', '', tip)); b.append(em); b.setAttribute('aria-pressed', !!(sel && sel.id === p.id)); b.onclick = () => choose(k, p.id); box.append(b);
  }
  $('tPlants').setAttribute('aria-pressed', tab === 'plants'); $('tDecor').setAttribute('aria-pressed', tab === 'decor'); $('tDig').setAttribute('aria-pressed', !!(sel && sel.k === 'dig'));
}
function choose(k, id) {
  sel = sel && sel.k === k && sel.id === id ? null : { k, id }; Sound.play('tap'); for (const b of $('packets').children) b.setAttribute('aria-pressed', !!(sel && sel.id === b.dataset.id)); $('tDig').setAttribute('aria-pressed', !!(sel && sel.k === 'dig'));
  if (sel && k === 'plant' && !plantById[id].bloom.includes(S.season)) toast({ text: `${plantById[id].name} sleeps until ${SEASONS[plantById[id].bloom[0]].name.toLowerCase()}. You can plant it now, ready for then.`, plain: true });
}
$('tPlants').onclick = () => { tab = 'plants'; sel = null; renderTray(); }; $('tDecor').onclick = () => { tab = 'decor'; sel = null; renderTray(); }; $('tDig').onclick = () => choose('dig');
paint($('canIcon'), 38, 38, c => { c.translate(16, 23); c.scale(1.05, 1.05); can(c, 0, 0, 0); });
paint($('treatIcon'), 38, 38, c => { icon(c, 'apple', 13, 22, 1); icon(c, 'carrot', 25, 20, 1.05); });

/* ---------------------------------------------------------------- signs */
let shownGoals = '';
function hud() {
  put2('season', season().name); put2('day', `Day ${dayN()}, year ${S.year}`); $('hand').setAttribute('transform', `rotate(${(S.season + S.t / SEASON_SECONDS) * 90} 32 32)`);
  const moon = dark() > .2; $('orb').setAttribute('fill', moon ? '#e8eefc' : '#ffd447'); $('bite').setAttribute('opacity', moon ? 1 : 0);
  put2('points', S.pts.toLocaleString('en')); const r = rank(), a = RANKS[r - 1], b = RANKS[r]; put2('rank', b ? (VW < 821 ? '' : a.name + '. ') + `${(b.at - S.pts).toLocaleString('en')} to ${VW < 821 ? 'next rank' : 'go'}` : a.name); $('rankBar').style.width = (b ? (S.pts - a.at) / (b.at - a.at) * 100 : 100) + '%';
  put2('beauty', `Garden beauty ${beauty}%`); $('beautyBar').style.width = beauty + '%'; put2('canText', `${S.can}/${maxCan()}`); put2('treatText', `${S.treats}/${maxTreats()}`); $('canGauge').classList.toggle('low', !S.can); $('treatGauge').classList.toggle('low', !S.treats);
  const j = me.goal || target; if (j) put2('actText', j.label); $('act').classList.toggle('idle', !j);
  const sig = S.season + JSON.stringify(S.goals); if (sig !== shownGoals) { shownGoals = sig; const ul = $('goalList'); ul.textContent = ''; for (const g of S.goals) { const li = el('li', g.done ? 'done' : ''); li.append(el('span', '', GOAL_TEXT[g.type](g)), el('span', '', g.done ? 'Done' : g.type === 'animal' ? '' : g.type === 'beauty' ? g.have + '%' : `${g.have}/${g.n}`)); const m = el('div', 'meter'), i = el('i'); i.style.width = g.have / g.n * 100 + '%'; m.append(i); li.append(m); ul.append(li); } put2('goalCount', `${S.goals.filter(g => g.done).length} of ${S.goals.length}`); }
  const L = $('goals').getBoundingClientRect(), R = $('buttons').getBoundingClientRect(); Object.assign(SAFE, { l: (L.bottom || 90) + 32, lx: L.right + 26, r: R.bottom + 32, rx: R.left - 26 });
  hint();
}
$('goalsToggle').onclick = e => { const b = e.currentTarget; b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); };

/* ---------------------------------------------------------------- dialogs */
const paused = () => !!document.querySelector('dialog[open]');
function open(id) { for (const k in keys) keys[k] = false; const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; }
for (const d of document.querySelectorAll('dialog')) { d.addEventListener('click', e => { if (e.target === d && d.id !== 'seasonBox') d.close(); }); d.querySelector('.shut')?.addEventListener('click', () => d.close()); d.addEventListener('close', () => { save(); last = 0; }); }
const TIPS = ['Spring showers will water the beds for you now and then.', 'Summer heat dries the soil faster, so keep your can topped up.', 'Leaves pile up in autumn. Clear them for points and to make room for planting.', 'Summer flowers are asleep under the snow. More animals than usual need your help in winter.'];
function seasonCard(st, prev) {
  const s = season(), mine = ANIMALS.filter(a => a.season === S.season); $('seasonBox').style.setProperty('--accent', s.accent); put2('sbTitle', s.name);
  put2('sbLead', `${SEASONS[prev].name} is over. ${st.pts > 500 ? 'What a season!' : st.pts > 200 ? 'Lovely work.' : 'A gentle start.'} Here is how it went.`); put2('sbTip', TIPS[S.season]);
  const dl = $('sbStats'); dl.textContent = ''; for (const [k, v] of [['points', st.pts], ['flowers opened', st.bloom], ['jobs done', st.weed + st.water], ['happy visitors', st.happy]]) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v.toLocaleString('en'))); dl.append(d); }
  const f = $('sbAnimals'); f.textContent = ''; for (const a of mine) { const g = el('figure'); g.append(paint(el('canvas'), 170, 104, (c, w, h) => portrait(c, a.id, w, h)), el('b', '', a.name), el('span', '', 'Likes ' + a.foodName)); f.append(g); }
  open('seasonBox'); const w = $('sbArt').clientWidth || 600;
  paint($('sbArt'), w, 190, c => { c.fillStyle = lt(s.accent, .35); c.beginPath(); c.arc(w * .76, 96, 74, 0, TAU); c.fill(); c.fillStyle = s.grass[2]; c.fill(scallop(w * .25, 206, w * .5, 62, 13, .05)); c.fillStyle = s.grass[0]; c.fill(scallop(w * .72, 214, w * .55, 66, 13, .05)); c.save(); c.translate(w * .9, 186); c.scale(.78, .78); tree(c, S.season === 2 ? 'oak' : 'cherry', S.season); c.restore(); const ps = PLANTS.filter(p => p.bloom.includes(S.season)); for (let i = 0; i < 7; i++) { c.save(); c.translate(w * (.07 + i * .105), 180 + i % 2 * 8); c.scale(.82, .82); PLANT_ART[ps[i % ps.length].id](c, 3, i % 4); c.restore(); } });
}
$('sbGo').onclick = () => $('seasonBox').close();
function showJournal() {
  const g = $('jGrid'); g.textContent = ''; const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-2 12 3 2 8 3c2.500 0 4 2.500 4 4 0-1.500 1.500-4 4-4 5-1 10 9-4 18z"/></svg>';
  for (const a of ANIMALS) { const j = S.journal[a.id] || { seen: 0, n: 0 }, met = j.seen > 0, f = el('figure'); f.append(paint(el('canvas'), 150, 92, (c, w, h) => { c.fillStyle = met ? SEASONS[a.season].accent : '#2a5a48'; c.fillRect(0, 0, w, h); if (met) return portrait(c, a.id, w, h); c.drawImage(paint(el('canvas'), w, h, t => { portrait(t, a.id, w, h, true); t.globalCompositeOperation = 'source-in'; t.fillStyle = '#12352a'; t.fillRect(0, 0, w, h); }), 0, 0, w, h); }), el('b', '', met ? a.name : 'Not met yet'), el('span', '', met ? 'Likes ' + a.foodName : 'Visits in ' + SEASONS[a.season].name.toLowerCase())); const h = el('div', 'hearts'); h.innerHTML = heart.repeat(FRIEND_AT); [...h.children].forEach((s, i) => i < j.n && s.classList.add('full')); h.setAttribute('role', 'img'); h.setAttribute('aria-label', `${Math.min(j.n, FRIEND_AT)} of ${FRIEND_AT} hearts`); f.append(h); g.append(f); }
  open('journal');
}
$('bJournal').onclick = showJournal; $('bMenu').onclick = () => { put2('wipe', 'Start a new garden'); armed = false; open('menu'); }; $('resume').onclick = () => $('menu').close();
let armed = false;
$('wipe').onclick = () => { if (!armed) { armed = true; put2('wipe', 'Really? This clears your garden'); return; } $('menu').close(); begin(null); };
function setSound(on) { Sound.set(on); $('bSound').setAttribute('aria-pressed', on); try { localStorage.setItem(SAVE_KEY + '-sound', on ? '1' : '0'); } catch { /* not kept */ } }
$('bSound').onclick = () => setSound(!Sound.on);

/* ---------------------------------------------------------------- input */
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'act', KeyE: 'act', Enter: 'act' };
addEventListener('keydown', e => {
  if (!playing || paused() || e.ctrlKey || e.metaKey || e.altKey) return; const onButton = document.activeElement && document.activeElement.tagName === 'BUTTON', k = KEYS[e.code];
  if (k && !(k === 'act' && onButton)) { e.preventDefault(); keys[k] = true; hover = null; document.body.classList.remove('touch'); Sound.wake(); if (k !== 'act' && onButton) document.activeElement.blur(); return; } if (e.repeat) return;
  if (/^Digit[1-9]$/.test(e.code)) { const p = packetList[+e.code[5] - 1]; if (p) { choose(tab === 'plants' ? 'plant' : 'decor', p.id); [...$('packets').children].find(b => b.dataset.id === p.id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } }
  else if (e.code === 'KeyJ') showJournal(); else if (e.code === 'KeyM') $('bSound').click(); else if (e.code === 'KeyP') $('bMenu').click(); else if (e.code === 'Escape') { if (sel) { sel = null; renderTray(); } else $('bMenu').click(); }
});
addEventListener('keyup', e => { const k = KEYS[e.code]; if (k) keys[k] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let ptr = null; const world = e => [e.clientX / ZOOM + cam.x, e.clientY / ZOOM + cam.y];
view.addEventListener('pointerdown', e => { if (!playing || e.button) return; Sound.wake(); document.body.classList.toggle('touch', e.pointerType !== 'mouse'); try { view.setPointerCapture(e.pointerId); } catch { /* fine without */ } ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), cx: e.clientX, cy: e.clientY, drag: false }; });
view.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const [x, y] = world(e); hover = { x, y, sx: e.clientX, sy: e.clientY }; } if (!ptr || ptr.id !== e.pointerId) return; ptr.cx = e.clientX; ptr.cy = e.clientY; if (Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y) > 14) ptr.drag = true; });
view.addEventListener('pointerup', e => { if (!ptr || ptr.id !== e.pointerId) return; if (!ptr.drag && performance.now() - ptr.at < 320) tap(e.clientX, e.clientY); else { me.path = null; } ptr = null; }); view.addEventListener('pointercancel', () => { ptr = null; }); view.addEventListener('pointerleave', () => { hover = null; });
view.addEventListener('contextmenu', e => e.preventDefault());
/* holding or dragging: keep walking towards the finger */
function follow() { if (hover) { hover.x = hover.sx / ZOOM + cam.x; hover.y = hover.sy / ZOOM + cam.y; } if (ptr && (ptr.drag || performance.now() - ptr.at > 320)) { const x = ptr.cx / ZOOM + cam.x, y = ptr.cy / ZOOM + cam.y; if (Math.hypot(x - me.x, y - me.y) > 20) walkTo(x, y); } }
$('act').addEventListener('pointerdown', e => { e.preventDefault(); Sound.wake(); keys.act = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('act').addEventListener(n, () => { keys.act = false; }); $('act').addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#hud button'); if (b && e.detail > 0) b.blur(); });

/* ---------------------------------------------------------------- start and loop */
function begin(saved) {
  S = saved || fresh(); animals = []; parts = []; floats = []; flutter = []; weather = []; sel = null; target = null; tab = 'plants'; rain = 0; fade = 1; spawnIn = S.stat.care ? 4 : 14; messIn = 8; Object.assign(me, { x: S.px, y: S.py, dir: 0, flip: 1, path: null, goal: null, act: null });
  playing = true; document.body.classList.remove('titled'); beauty = measureBeauty(); shownGoals = ''; $('toasts').textContent = ''; renderTray(); hud(); resize(); save(); Sound.wake(); if (document.activeElement) document.activeElement.blur();
}
$('start').onclick = () => begin(stored); 
let sure = false; $('restart').onclick = () => { if (sure) return begin(null); sure = true; put2('restart', 'Really clear my old garden?'); };
let last = 0, hudAt = 0, saveAt = 0, stored = null;
function frame(t) {
  requestAnimationFrame(frame); const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t; if (playing && paused()) return;
  follow(); update(dt); draw(); if (playing && t - hudAt > 90) { hudAt = t; hud(); } if (playing && t - saveAt > 5000) { saveAt = t; save(); }
}
addEventListener('resize', resize); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Sound.ctx?.suspend().catch(() => {}); } else if (Sound.on) Sound.wake(); last = 0; });
function boot(data) {
  stored = (data && data.v === 1 && data.tiles ? data : null) || load(); if (matchMedia('(pointer: coarse)').matches) { document.body.classList.add('touch'); put2('keys', 'Tap the ground to walk. Tap a weed, a plant or an animal to look after it.'); }
  if (innerWidth < 821) $('goalsToggle').setAttribute('aria-expanded', 'false');
  try { if (localStorage.getItem(SAVE_KEY + '-sound') === '0') setSound(false); } catch { /* default on */ }
  if (stored) { S = stored; me.x = -500; $('start').textContent = 'Back to my garden'; $('restart').hidden = false; } else showcase();
  beauty = measureBeauty(); resize(); requestAnimationFrame(frame); document.fonts?.load('800 20px Grandstander').catch(() => {});
}
{ const hot = window.claude && window.claude.hot; hot?.snapshot?.(() => playing ? (save(), S) : {}); if (hot?.ready) hot.ready(boot); else boot(hot?.data); }
