'use strict';
/* The fixed world: layout, ground, cottage, trees, well, treat cart, pond. */

const COTTAGE = { x: 800, y: 262 }, WELL = { x: 4.5 * TILE, y: 6 * TILE }, CART = { x: 18 * TILE, y: 5 * TILE }, POND = { x: 20.4 * TILE, y: 11.6 * TILE, rx: 2.55 * TILE, ry: 1.6 * TILE };
const TREES = [{ kind: 'cherry', x: 3.5 * TILE, y: 12 * TILE, k: 1.18 }, { kind: 'oak', x: 22.5 * TILE, y: 5.9 * TILE, k: 1.2 }];
const GATES = [{ x: -34, y: 8.5 * TILE, ix: 1.5 * TILE, iy: 8.5 * TILE }, { x: W + 34, y: 8.5 * TILE, ix: 24.5 * TILE, iy: 8.5 * TILE }, { x: 12.5 * TILE, y: H + 40, ix: 12.5 * TILE, iy: 15.5 * TILE }];
const PATHS = [[[800, 250], [802, 560], [796, 820], [800, 1130]], [[800, 480], [640, 520], [430, 420], [300, 400]], [[800, 480], [960, 500], [1060, 372], [1150, 350]], [[800, 560], [1000, 600], [1080, 700], [1140, 720]]];

/* cell types: 0 free, 1 solid, 2 water, 3 path */
const GRID = new Uint8Array(COLS * ROWS);
const cellAt = (x, y) => x < 0 || y < 0 || x >= COLS || y >= ROWS ? 1 : GRID[y * COLS + x];
{
  const set = (x, y, v) => { GRID[y * COLS + x] = v; };
  const bez = (p, t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map(i => k.reduce((s, q, j) => s + q * p[j][i], 0)); };
  for (const p of PATHS) for (let i = 0; i <= 80; i++) { const [x, y] = bez(p, i / 80); const cx = Math.floor(x / TILE), cy = Math.floor(y / TILE); if (cy < ROWS && cy >= 0) set(cx, cy, 3); }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    if (x === 0 || x === COLS - 1 || y < 2 || y === ROWS - 1) set(x, y, 1);
    const dx = ((x + .5) * TILE - POND.x) / POND.rx, dy = ((y + .5) * TILE - POND.y) / POND.ry;
    const q = dx * dx + dy * dy; if (q < 1.02) set(x, y, 2); else if (q < 1.6 && GRID[y * COLS + x] === 0) set(x, y, 3);   // keep the bank clear
  }
  for (let x = 10; x <= 14; x++) for (let y = 1; y <= 3; y++) set(x, y, 1);
  set(4, 5, 1); set(17, 4, 1); set(18, 4, 1);
  for (const t of TREES) set(Math.floor(t.x / TILE), Math.floor(t.y / TILE - .5), 1);
  GRID.bez = bez;
}

function pine(c, k, winter, col) {
  c.save(); c.scale(k, k); form(c, P(p => p.roundRect(-6, -18, 12, 20, 3)), '#7a5240', 3);
  for (const [y, w, h] of [[-12, 40, 46], [-40, 32, 42], [-66, 23, 40]]) {
    const p = P(p => { p.moveTo(0, y - h); p.quadraticCurveTo(w * .4, y - h * .45, w, y); p.quadraticCurveTo(w * .66, y + 5, w * .4, y + 1); p.quadraticCurveTo(w * .1, y + 8, -w * .25, y + 2); p.quadraticCurveTo(-w * .6, y + 7, -w, y); p.quadraticCurveTo(-w * .4, y - h * .45, 0, y - h); });
    form(c, p, col, w * .28, 1.4);
    if (winter) { c.save(); c.clip(p); ell(c, -w * .2, y - h * .72, w * .8, h * .42, '#f7fbff', .5); c.restore(); }
  }
  c.restore();
}
const CANOPY = { cherry: [['#f58fb6', '#ffb3cf', '#ffd3e2'], ['#3f8f4c', '#55a657', '#74bd66'], ['#cf4a2c', '#e66d33', '#f2953c']], oak: [['#5ba64a', '#7cbf57', '#a0d46c'], ['#2f7c46', '#40934d', '#5aa957'], ['#c9872a', '#e3a836', '#f4c853']] };
function tree(c, kind, s) {
  const bark = '#8c5f4b';
  form(c, P(p => { p.moveTo(-18, 2); p.quadraticCurveTo(-9, -8, -9, -44); p.lineTo(-18, -84); p.lineTo(-9, -86); p.lineTo(-2, -62); p.lineTo(7, -90); p.lineTo(16, -86); p.lineTo(9, -46); p.quadraticCurveTo(9, -8, 20, 2); p.quadraticCurveTo(0, 9, -18, 2); }), bark, 5);
  if (s === 3) {
    const r = rng(kind.length + 4), tips = [];
    const grow = (x, y, a, L, w, d) => { const x1 = x + Math.cos(a) * L, y1 = y + Math.sin(a) * L; line(c, [x, y, x1, y1], d % 2 ? bark : dk(bark, .08), w); tips.push([x, y, x1, y1, w]); if (d) for (const q of [-.5, .12, .55]) grow(x1, y1, a + q + (r() - .5) * .3, L * .72, w * .62, d - 1); };
    for (const a of [-2.3, -1.6, -.85]) grow(a * 8 + 13, -78, a, 40, 8, 3);
    for (const [x, y, x1, y1, w] of tips) if (Math.abs(x1 - x) > Math.abs(y1 - y) * .35) line(c, [x, y - w * .45, x1, y1 - w * .45], '#f6fafe', Math.max(1.4, w * .5));
    return;
  }
  const [a, b, d] = CANOPY[kind][s];
  for (const [x, y, rx, ry, k] of [[-52, -98, 42, 34, a], [54, -100, 42, 34, a], [4, -90, 46, 30, a], [-28, -138, 46, 38, b], [34, -136, 46, 38, b], [-58, -116, 30, 25, b], [0, -116, 44, 32, b], [2, -164, 40, 30, d], [-32, -152, 30, 22, d], [-12, -124, 30, 20, d]]) foliage(c, x, y, rx, ry, k, { seed: x + 99 + y, k: 13 });
  if (kind === 'cherry' && s === 0) { const r = rng(8); for (let i = 0; i < 60; i++) { const q = r() * TAU, e = Math.sqrt(r()); petals(c, Math.cos(q) * 78 * e, -124 + Math.sin(q) * 54 * e, 5, 5, 1.9, '#fff2f7'); } }
  if (kind === 'oak' && s === 1) { const r = rng(5); for (let i = 0; i < 12; i++) { const q = r() * TAU, e = Math.sqrt(r()) * .85; form(c, pe(Math.cos(q) * 78 * e, -118 + Math.sin(q) * 50 * e, 5.4, 5.4), '#e9404f', 2); } }
}
function cottage(c, s, lit) {
  const w = 282, h = 112, winter = s === 3, red = '#e2604f', teal = '#2b8d99';
  ell(c, 14, 2, w / 2 + 12, 13, 'rgba(20,45,60,.2)');
  form(c, P(p => p.roundRect(70, -250, 34, 70, 3)), '#c98372', 6); form(c, P(p => p.roundRect(65, -256, 44, 11, 3)), '#dd9a86', 3); if (winter) form(c, P(p => p.roundRect(64, -262, 46, 9, 4)), '#fff', 2, 0, '#c5dbec');
  form(c, P(p => p.rect(-w / 2, -h, w, h)), '#fff6dd', 8, 1.4, '#e6cfb4');
  for (let i = 0; i < 11; i++) form(c, P(p => p.roundRect(-w / 2 + i * w / 11, -15, w / 11 - 1.6, 15, 3)), i % 2 ? '#b8c0cf' : '#a9b2c4', 2.5, 1);
  const glass = lit ? '#ffd873' : '#8fd0e6';
  const win = (x, y, ww, hh, box) => {
    if (box) for (const q of [-1, 1]) form(c, P(p => p.roundRect(x + q * (ww / 2 + 9) - 8, y - 2, 16, hh + 4, 2.5)), teal, 3);
    form(c, P(p => p.roundRect(x - ww / 2 - 4, y - 4, ww + 8, hh + 8, 4)), '#fff', 2, 0, '#c8cfdd'); c.fillStyle = glass; c.fillRect(x - ww / 2, y, ww, hh);
    c.fillStyle = lit ? '#fff0b8' : '#c9ecf7'; c.beginPath(); c.moveTo(x - ww / 2, y + hh * .7); c.lineTo(x - ww / 2, y); c.lineTo(x + ww * .15, y); c.fill();
    c.fillStyle = '#fff'; c.fillRect(x - 1.6, y, 3.2, hh); c.fillRect(x - ww / 2, y + hh / 2 - 1.6, ww, 3.2);
    if (box) { form(c, P(p => p.roundRect(x - ww / 2 - 6, y + hh + 7, ww + 12, 11, 2.5)), '#b9794d', 3); const cs = [['#ff7fa5', '#ffd43f', '#fff'], ['#e2304e', '#ff8fb0', '#ffc72e'], ['#f2a022', '#d9463c', '#ffd98a'], ['#f7fbff', '#e5263f', '#f7fbff']][s]; for (let i = 0; i < 9; i++) { const px = x - ww / 2 - 1 + i * (ww + 2) / 8; leaf(c, px, y + hh + 8, 9, 4, -2 + i * .2, '#3f8f4c'); form(c, pe(px, y + hh + 3 - i % 2 * 4, 4.4, 4.2), cs[i % 3], 1.4, .8); } }
  };
  win(-88, -80, 46, 38, 1); win(88, -80, 46, 38, 1);
  form(c, P(p => { p.moveTo(-27, 0); p.lineTo(-27, -54); p.bezierCurveTo(-27, -88, 27, -88, 27, -54); p.lineTo(27, 0); p.closePath(); }), '#fff', 3, 0, '#c8cfdd');
  form(c, P(p => { p.moveTo(-21, 0); p.lineTo(-21, -53); p.bezierCurveTo(-21, -80, 21, -80, 21, -53); p.lineTo(21, 0); p.closePath(); }), teal, 4); for (const x of [-7, 7]) line(c, [x, -3, x, -68], dk(teal, .18), 1.4);
  c.fillStyle = glass; c.beginPath(); c.arc(0, -50, 8.5, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); ell(c, 14, -30, 2.6, 2.6, '#ffd447'); form(c, P(p => p.roundRect(-33, -5, 66, 9, 3)), '#c3c9d6', 3);
  const roof = P(p => { p.moveTo(-w / 2 - 26, -h + 14); p.quadraticCurveTo(-w / 2 + 4, -h - 34, -w / 2 + 30, -h - 108); p.lineTo(w / 2 - 30, -h - 108); p.quadraticCurveTo(w / 2 - 4, -h - 34, w / 2 + 26, -h + 14); p.quadraticCurveTo(0, -h + 23, -w / 2 - 26, -h + 14); });
  c.fillStyle = 'rgba(60,40,90,.2)'; c.fillRect(-w / 2, -h + 14, w, 13); form(c, roof, red, 9, 1.8);
  c.save(); c.clip(roof); for (let y = 0; y < 8; y++) for (let x = -13; x < 13; x++) { const px = x * 15 + (y % 2) * 7.5, py = -h - 100 + y * 15; c.beginPath(); c.arc(px, py, 8, .1, Math.PI - .1); c.strokeStyle = dk(red, (x * 3 + y * 5) % 4 ? .16 : .3); c.lineWidth = 2; c.stroke(); } 
  if (winter) { c.fillStyle = '#c5dbec'; c.fill(scallop(4, -h - 84, w / 2 + 14, 62, 13, .08)); c.fillStyle = '#fbfdff'; c.fill(scallop(0, -h - 92, w / 2 + 12, 62, 13, .08)); } c.restore();
  form(c, P(p => { p.moveTo(-34, -h - 14); p.lineTo(-34, -h - 48); p.lineTo(0, -h - 80); p.lineTo(34, -h - 48); p.lineTo(34, -h - 14); p.closePath(); }), '#fff6dd', 5, 0, '#e6cfb4'); win(0, -h - 46, 26, 24);
  for (const q of [-1, 1]) line(c, [0, -h - 84, q * 43, -h - 43], winter ? '#fbfdff' : dk(red, .14), 9);
  if (!winter) { const g = s === 2 ? '#a5862f' : '#3f9150'; for (let i = 0; i < 9; i++) foliage(c, 132 + Math.sin(i * 2) * 9, -6 - i * 15, 13, 11, g, { k: 4, seed: i + 1 }); for (let i = 0; i < 12; i++) form(c, scallop(130 + Math.sin(i * 2.3) * 13, -10 - i * 10.6, 5, 4.8, 5, .2), i % 3 ? '#ff8fb0' : '#fff0f4', 1.6, .8); }
  if (s === 2) { c.save(); c.translate(-48, 4); c.scale(.8, .8); PLANT_ART.pumpkin(c, 3, 0); c.restore(); }
}
function well(c, winter) {
  ell(c, 7, 0, 37, 12, 'rgba(20,45,60,.24)');
  for (const x of [-27, 27]) form(c, P(p => p.roundRect(x - 3.5, -84, 7, 60, 2)), '#b9794d', 2);
  line(c, [-27, -66, 27, -66], '#8a5737', 5); line(c, [4, -66, 4, -46], '#e9dcc0', 1.8);
  form(c, P(p => { p.ellipse(0, -8, 33, 11, 0, 0, Math.PI); p.lineTo(-33, -33); p.ellipse(0, -33, 33, 11, 0, Math.PI, TAU); p.lineTo(33, -8); }), '#aab3c6', 7);
  for (const [y, o] of [[-9, 0], [-19, 9], [-28, 0]]) for (let x = -26; x < 30; x += 17) c.fillStyle = dk('#aab3c6', .14), c.beginPath(), c.roundRect(x + o - 6, y + 4 - Math.abs(x + o) * .07, 13, 2, 1), c.fill();
  ell(c, 0, -33, 26, 7.6, '#55607a'); ell(c, 0, -30, 23, 5.4, '#57b5dd'); ell(c, -7, -31, 7, 1.6, 'rgba(255,255,255,.6)');
  form(c, P(p => { p.moveTo(-4, -47); p.lineTo(12, -47); p.lineTo(10, -33); p.lineTo(-2, -33); p.closePath(); }), '#c98a55', 3);
  form(c, P(p => { p.moveTo(-41, -78); p.lineTo(-14, -108); p.lineTo(14, -108); p.lineTo(41, -78); p.quadraticCurveTo(0, -71, -41, -78); }), winter ? '#f7fbff' : '#3d7fc0', 5); if (!winter) for (const x of [-17, 0, 17]) line(c, [x * .5, -107, x * 1.5, -76], '#2f659d', 1.8);
}
function cart(c, winter) {
  ell(c, 6, 0, 58, 12, 'rgba(20,45,60,.24)');
  for (const x of [-46, 46]) form(c, P(p => p.roundRect(x - 3, -96, 6, 84, 2)), '#fff', 2, 0, '#c8cfdd');
  form(c, P(p => p.roundRect(-52, -46, 104, 32, 4)), '#e8b04b', 5, 1.4, '#c07f2c'); for (const y of [-36, -25]) line(c, [-50, y, 50, y], '#c98f36', 1.6);
  form(c, P(p => p.roundRect(-56, -51, 112, 8, 3)), '#f4c869', 3);
  icon(c, 'carrot', -38, -58, 1.15); icon(c, 'carrot', -27, -56, 1.1); icon(c, 'apple', -9, -57, 1.1); icon(c, 'strawberry', 6, -58, 1.05); icon(c, 'acorn', 21, -58, 1.05); icon(c, 'berries', 38, -57, 1.2);
  for (let i = 0; i < 8; i++) { const x = -60 + i * 15, col = winter ? (i % 2 ? '#f7fbff' : '#dfeaf5') : i % 2 ? '#fff7f0' : '#ff7f8f'; form(c, P(p => { p.moveTo(x * .84, -120); p.lineTo((x + 15) * .84, -120); p.lineTo(x + 15, -92); p.arc(x + 7.5, -92, 7.5, 0, Math.PI); p.closePath(); }), col, 2, 0); }
  for (const x of [-34, 34]) { c.beginPath(); c.arc(x, -11, 12, 0, TAU); c.strokeStyle = '#8a5737'; c.lineWidth = 4.4; c.stroke(); for (let a = 0; a < 3; a++) line(c, [x + Math.cos(a * 1.05) * 10, -11 + Math.sin(a * 1.05) * 10, x - Math.cos(a * 1.05) * 10, -11 - Math.sin(a * 1.05) * 10], '#8a5737', 2); ell(c, x, -11, 3.6, 3.6, '#ffd447'); }
}

function bezPath(c, ps) { c.beginPath(); for (const p of ps) { c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); } }
function paintGround(c, s) {
  const S = SEASONS[s], [base, light, dark] = S.grass, winter = s === 3, r = rng(s + 31);
  c.fillStyle = base; c.fillRect(0, 0, W, H + BELOW);
  for (let i = 0; i < 90; i++) { c.globalAlpha = .34; c.fillStyle = i % 2 ? light : dark; c.fill(scallop(r() * W, r() * (H + BELOW), 50 + r() * 120, 26 + r() * 50, 9, .12, r() * 6)); } c.globalAlpha = 1;
  for (let i = 0; i < (winter ? 260 : 1500); i++) { const x = r() * W, y = r() * (H + BELOW), k = r() < .5 ? dk(dark, .06) : light, hh = 5 + r() * 5; for (const a of [-3, 0, 3]) line(c, [x, y, x + a * .4, y - hh * .6, x + a, y - hh + Math.abs(a)], winter ? '#a9bfae' : k, 1.5); }
  if (s === 0 || s === 1) for (let i = 0; i < 190; i++) { const x = r() * W, y = r() * (H + BELOW); petals(c, x, y, 5, 4.4, 1.5, s ? ['#fff', '#ffe36b', '#f3c1ff'][i % 3] : ['#fff', '#ffd9e6'][i % 2]); ell(c, x, y, 1.2, 1.2, '#ffc72e'); }
  if (s === 2) for (let i = 0; i < 330; i++) leaf(c, r() * W, r() * (H + BELOW), 8 + r() * 5, 3.6, r() * TAU, ['#e8782c', '#f2a531', '#c8452c', '#f7c14a'][i % 4]);
  if (winter) for (let i = 0; i < 60; i++) { c.globalAlpha = .7; ell(c, r() * W, r() * (H + BELOW), 34 + r() * 50, 7 + r() * 9, '#ffffff'); c.globalAlpha = 1; }
  if (s === 0) for (let i = 0; i < 170; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 150; ell(c, TREES[0].x + Math.cos(a) * d, TREES[0].y + 8 + Math.sin(a) * d * .55, 3.4, 2, i % 2 ? '#ffc4da' : '#ffe3ed', r() * 3); }
  for (const t of TREES) ell(c, t.x + 26, t.y + 8, 116, 44, winter ? 'rgba(90,130,170,.22)' : 'rgba(20,60,50,.2)');
  // paths
  const gravel = winter ? '#dbe4ee' : '#ecd9ab', edge = winter ? '#b7cadb' : s === 2 ? '#a8904a' : '#8fa95c';
  c.lineCap = 'round'; for (const [w, k] of [[62, edge], [54, dk(gravel, .1)], [49, gravel]]) { bezPath(c, PATHS); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
  for (const [x, rx] of [[0, 60], [W, 60]]) { ell(c, x, 8.5 * TILE, rx + 6, 30, edge); ell(c, x, 8.5 * TILE, rx, 26, gravel); }
  ell(c, WELL.x + 2, WELL.y + 4, 62, 30, gravel); ell(c, CART.x, CART.y + 6, 80, 28, gravel);
  for (const p of PATHS) { const L = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]), n = Math.round(L / 23); for (let i = 0; i <= n; i++) { const [x, y] = GRID.bez(p, i / n), o = i % 2 ? 10 : -10, v = p === PATHS[0]; form(c, scallop(x + (v ? o : 0) + r() * 4, y + (v ? 0 : o * .9) + r() * 4, 11 + r() * 4, 8 + r() * 2.5, 6, .08, r() * 4), winter ? '#c3cfdd' : ['#fbf0d4', '#e0cfae', '#d9d3cf'][i % 3], 2.2, 1); } }
  // pond
  const { x, y, rx, ry } = POND;
  c.fillStyle = dk(dark, .12); c.fill(scallop(x, y + 3, rx + 15, ry + 13, 17, .05));
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; form(c, scallop(x + Math.cos(a) * (rx + 6), y + Math.sin(a) * (ry + 5), 14 + i * 7 % 5, 9 + i * 3 % 4, 6, .08, i), ['#b4bccb', '#c9cfdb', '#9fa9bc'][i % 3], 3, 1.2); }
  const g = c.createLinearGradient(0, y - ry, 0, y + ry); g.addColorStop(0, winter ? '#cfe6f5' : '#3f9fcf'); g.addColorStop(1, winter ? '#eef8ff' : '#7bd0e6');
  c.fillStyle = winter ? '#a9c6dc' : '#2c7ca8'; c.fill(pe(x, y - 2, rx - 2, ry - 2)); c.fillStyle = g; c.fill(pe(x, y + 3, rx - 5, ry - 6));
  if (winter) { for (const [a, b, d, e] of [[-60, -20, -10, 6], [-10, 6, 40, -8], [-10, 6, 0, 46], [60, 20, 100, 30]]) line(c, [x + a, y + b, x + d, y + e], '#ffffff', 1.8); }
  else { for (const [a, b, k] of [[-92, 26, 1], [-66, 44, .8], [84, -34, 1], [58, 52, .7]]) { c.beginPath(); c.moveTo(x + a, y + b); c.ellipse(x + a, y + b, 20 * k, 9 * k, 0, .4, TAU - .2); c.closePath(); c.fillStyle = s === 2 ? '#93a544' : '#4c9b4a'; c.fill(); if (s === 1) { petals(c, x + a, y + b - 3, 7, 10 * k, 3, '#ffd0e2', { sq: .6 }); ell(c, x + a, y + b - 3, 2, 1.5, '#ffd447'); } } }
  for (const [a, b] of [[-rx - 2, -10], [rx - 4, 24], [rx - 26, -ry * .72]]) for (let i = 0; i < 5; i++) { const px = x + a + i * 6 - 12, hh = 34 + i * 7 % 16; line(c, [px, y + b, px + 2, y + b - hh * .6, px + 3, y + b - hh], winter ? '#a08d70' : '#4c8b46', 2.4); ell(c, px + 3, y + b - hh, 2.8, 7, winter ? '#f6fafe' : '#8a5737'); }
  // woods and hedges around the edge
  const hc = S.hedge, snow = winter, hedge = (hx, hy, hr, i) => foliage(c, hx, hy, hr * 1.12, hr, i % 3 === 0 ? lt(hc, .1) : i % 3 === 1 ? hc : dk(hc, .1), { snow, seed: i + 3, k: 9, rot: i });
  for (let i = 0; i < 25; i++) { const px = i * 70 + (i * 37 % 20) - 14; c.save(); c.translate(px, 86 + i * 13 % 12); if (i % 3 === 1) { c.scale(.62, .62); tree(c, i % 2 ? 'oak' : 'cherry', s); } else pine(c, 1 + (i * 7 % 5) * .08, winter, s === 2 ? '#4f7d4c' : '#2f7354'); c.restore(); }
  for (let i = 0; i < 46; i++) hedge(i * 38 - 10, 104 + i * 11 % 7, 27, i);
  for (let yy = 150, i = 0; yy < H + BELOW; yy += 34, i++) { if (Math.abs(yy - 8.5 * TILE + 4) > 52) { hedge(16 + i * 7 % 8, yy, 30, i); hedge(W - 16 - i * 7 % 8, yy, 30, i + 1); } }
}
/* the front hedge is its own layer: it overlaps anyone standing behind it */
function paintFront(c, s) {
  const S = SEASONS[s], r = rng(9);
  for (let row = 0; row < 5; row++) for (let i = 0; i < 48; i++) {
    const x = i * 37 - 20 + (row % 2) * 18, y = H - 26 + row * 46; if (Math.abs(x - 800) < 62) continue;
    const k = [lt(S.hedge, .12), S.hedge, dk(S.hedge, .12), dk(S.hedge, .22), dk(S.hedge, .3)][row]; foliage(c, x, y, 34, 28, i % 3 ? k : lt(k, .07), { snow: s === 3, seed: i + row * 50, k: 8, rot: i });
    if (s < 2 && row < 2 && r() < .4) petals(c, x + r() * 20 - 10, y - 8, 5, 7.5, 2.8, ['#fff', '#ffc4da', '#ffe36b'][i % 3]);
  }
  for (const x of [736, 864]) { form(c, P(p => p.roundRect(x - 9, H - 78, 18, 84, 3)), '#fbfaf4', 4, 1.3, '#b9c4d8'); form(c, pe(x, H - 82, 9, 8), s === 3 ? '#fff' : '#ffd447', 3); }
}
