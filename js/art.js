'use strict';
/* Drawing helpers, plants and decorations. Every sprite is drawn with its base at (0,0), y going up the screen. */

const TAU = Math.PI * 2;
function rng(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mixMemo = new Map();
function mix(a, b, t) {
  const k = a + b + t; let v = mixMemo.get(k); if (v) return v;
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b);
  v = '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
  if (mixMemo.size > 4000) mixMemo.clear();
  mixMemo.set(k, v); return v;
}
const dk = (c, t = .25) => mix(c, '#1f2a55', t);
const lt = (c, t = .35) => mix(c, '#fffbe0', t);

const pe = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
const P = fn => { const p = new Path2D(); fn(p); return p; };
function ell(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill(); }
function line(c, pts, col, w) {
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
}
/* A solid form lit from the upper left: base colour, shadow plane on the lower right, light edge on the upper left. */
function form(c, p, col, s = 3, rim = 1.2, d, l) {
  c.save(); c.clip(p);
  c.fillStyle = d || dk(col, .22); c.fill(p);
  c.translate(-s, -s); c.fillStyle = col; c.fill(p); c.translate(s, s);
  if (rim) { c.translate(rim, rim); c.strokeStyle = l || lt(col, .45); c.lineWidth = rim * 1.7; c.stroke(p); }
  c.restore();
}
function leaf(c, x, y, len, w, ang, col) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .45, -w, len, 0); c.quadraticCurveTo(len * .45, w, 0, 0); c.fillStyle = col; c.fill();
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .45, w, len, 0); c.quadraticCurveTo(len * .5, w * .1, 0, 0); c.fillStyle = dk(col, .2); c.fill();
  c.restore();
}
function scallop(cx, cy, rx, ry, n = 9, b = .2, rot = .3) {
  return P(p => {
    for (let i = 0; i <= n; i++) {
      const a = rot + i / n * TAU, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      if (!i) p.moveTo(x, y);
      else { const m = a - TAU / n / 2, k = 1 + b * 1.7; p.quadraticCurveTo(cx + Math.cos(m) * rx * k, cy + Math.sin(m) * ry * k, x, y); }
    }
    p.closePath();
  });
}
function foliage(c, cx, cy, rx, ry, col, o = {}) {
  const p = scallop(cx, cy, rx * .86, ry * .86, o.n || 9, .2, o.rot ?? .3);
  form(c, p, col, Math.min(rx, ry) * .26, 1.5);
  c.save(); c.clip(p);
  const r = rng(o.seed || Math.abs(cx * 7 + cy * 3) + 5);
  for (let i = 0; i < (o.k ?? 10); i++) {
    const a = r() * TAU, d = Math.sqrt(r()) * .8, x = cx + Math.cos(a) * rx * d - rx * .1, y = cy + Math.sin(a) * ry * d - ry * .12;
    c.beginPath(); c.arc(x, y, 2.5 + r() * rx * .1, Math.PI * .95, Math.PI * 1.75);
    c.strokeStyle = i % 3 ? lt(col, .3) : dk(col, .22); c.lineWidth = 1.8; c.lineCap = 'round'; c.stroke();
  }
  if (o.snow) {
    c.fillStyle = '#c9dcec'; c.fill(scallop(cx - rx * .05, cy - ry * .62, rx * .98, ry * .5, 7, .16, .9));
    c.fillStyle = '#fbfdff'; c.fill(scallop(cx - rx * .1, cy - ry * .72, rx * .95, ry * .48, 7, .16, .9));
  }
  c.restore();
}
function petals(c, x, y, n, r, w, col, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (o.rot || 0) + i / n * TAU;
    c.save(); c.translate(x, y); c.scale(1, o.sq ?? .92); c.rotate(a);
    c.beginPath(); c.ellipse(r * .58, 0, r * .46, w, 0, 0, TAU);
    c.fillStyle = Math.sin(a) > .35 || Math.cos(a) > .75 ? dk(col, .12) : Math.sin(a) < -.4 ? lt(col, .18) : col; c.fill();
    c.restore();
  }
}

/* ---------------------------------------------------------------- plants */
const G = { mid: '#4c9b4a', deep: '#2f7a48', soft: '#7fb069', grey: '#8fae8b', lime: '#8cc152' };

function sprout(c, big) {
  const s = big ? 1.25 : .7;
  for (const [x, y] of [[-12, -3], [11, -2], [0, 4]]) {
    line(c, [x, y, x, y - 11 * s], G.mid, 2.6);
    leaf(c, x, y - 9 * s, 14 * s, 6 * s, -.55, G.lime); leaf(c, x, y - 9 * s, 14 * s, 6 * s, Math.PI + .55, G.lime);
  }
}
function cup(c, x, y, col, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k);
  ell(c, 0, -10, 5.5, 9, dk(col, .28));
  form(c, P(p => { p.moveTo(-10, -14); p.quadraticCurveTo(-12, -1, 0, 1); p.quadraticCurveTo(12, -1, 10, -14); p.quadraticCurveTo(6, -11, 4.6, -8); p.quadraticCurveTo(2, -16, 0, -18); p.quadraticCurveTo(-2, -16, -4.6, -8); p.quadraticCurveTo(-6, -11, -10, -14); }), col, 3, 1.3);
  c.restore();
}
const three = [[-14, -5, 30], [13, -4, 33], [-1, 4, 40]];
const PLANT_ART = {
  tulip(c, st, v) {
    const col = ['#f0436b', '#ffc72e', '#a957d8', '#ff7f45'][v];
    for (const [x, y, h] of three) {
      const t = st < 3 ? h * .72 : h;
      leaf(c, x, y, t * .8, 7, -Math.PI / 2 - .42, G.mid); leaf(c, x, y, t * .7, 7, -Math.PI / 2 + .45, G.mid);
      line(c, [x, y, x + 1, y - t * .5, x, y - t], G.mid, 3);
      if (st < 3) form(c, pe(x, y - t - 4, 4.2, 7), mix(G.lime, col, .35), 2, 1); else cup(c, x, y - t, col);
    }
  },
  daffodil(c, st, v) {
    const col = ['#ffe04a', '#fff3b0', '#ffd21f', '#fffbe6'][v];
    for (const [x, y, h] of three) {
      const t = st < 3 ? h * .75 : h * 1.02;
      for (const a of [-.35, -.12, .3]) leaf(c, x, y, t * .85, 3.6, -Math.PI / 2 + a, G.deep);
      line(c, [x, y, x, y - t], G.mid, 2.6);
      if (st < 3) { form(c, pe(x + 2, y - t - 2, 3.6, 6.5, .5), '#d8d860', 2, 1); continue; }
      petals(c, x, y - t - 2, 6, 14, 4.6, col, { rot: .3 });
      form(c, pe(x, y - t - 2, 6, 5.6), '#ff9a2e', 2, 1); ell(c, x + .5, y - t - 1.6, 3.4, 3, '#d9681a');
    }
  },
  hyacinth(c, st, v) {
    const col = ['#5f7df0', '#ee6fb0', '#8d5fe0', '#f4f2ff'][v];
    for (const [x, y] of [[-14, -5], [14, -4], [0, 5]]) {
      for (const a of [-.55, -.25, .25, .55]) leaf(c, x, y, 22, 5, -Math.PI / 2 + a, G.mid);
      line(c, [x, y, x, y - 34], G.mid, 4);
      const rows = st < 3 ? 4 : 7, cc = st < 3 ? mix(col, G.lime, .6) : col;
      for (let i = 0; i < rows; i++) {
        const w = st < 3 ? 4 : 9 - Math.abs(i - 2) * 1.1, yy = y - 11 - i * 4.8;
        for (const k of [-1, 1, 0]) { const px = x + k * w * .72, r = st < 3 ? 2.8 : 4; ell(c, px, yy + Math.abs(k) * 1, r, r, dk(cc, k > 0 ? .25 : .1)); ell(c, px - .8, yy - .9 + Math.abs(k), r * .72, r * .72, k ? cc : lt(cc, .3)); }
      }
    }
  },
  sunflower(c, st, v) {
    const col = ['#ffc91f', '#ffb01a', '#ffdc45', '#f08a24'][v];
    for (const [x, y, h, r] of [[12, -5, 50, 14], [-8, 4, 74, 18]]) {
      const t = st < 3 ? h * .7 : h;
      line(c, [x, y, x + 3, y - t * .5, x, y - t], G.mid, 4.4);
      leaf(c, x, y - t * .25, 23, 10, -.45, G.mid); leaf(c, x, y - t * .42, 22, 10, Math.PI + .5, lt(G.mid, .12)); leaf(c, x + 1, y - t * .62, 17, 8, -.5, lt(G.mid, .12));
      if (st < 3) { form(c, scallop(x, y - t, 7, 7, 7, .25), G.lime, 2.5, 1); continue; }
      petals(c, x, y - t, 13, r, r * .2, dk(col, .12), { rot: .24 }); petals(c, x, y - t, 13, r * .96, r * .19, col);
      form(c, pe(x, y - t, r * .5, r * .48), '#7a4526', 2.5, 1.1);
      for (let i = 0; i < 12; i++) { const a = i * 2.4, d = r * .11 * Math.sqrt(i); ell(c, x + Math.cos(a) * d, y - t + Math.sin(a) * d, .9, .9, '#4c2916'); }
    }
  },
  lavender(c, st, v) {
    const col = ['#9a6ae6', '#7f74ee', '#b583ec', '#8a5bd0'][v], r = rng(v + 3);
    foliage(c, 0, -6, 25, 12, G.grey, { k: 8 });
    for (let i = 0; i < 15; i++) {
      const u = (i / 14 - .5) * 2, j = (i * 7) % 15 / 15, h = 26 + r() * 10 + (1 - Math.abs(u)) * 10, x0 = u * 15, y0 = -4 + j * 5, x1 = u * 29, y1 = y0 - h * (st < 3 ? .75 : 1);
      line(c, [x0, y0, (x0 + x1) / 2, y0 - h * .5, x1, y1], G.soft, 1.8);
      const n = st < 3 ? 2 : 5;
      for (let q = 0; q < n; q++) ell(c, x1 - (x1 - x0) * q * .07, y1 + q * 3.5, 2.2 + q * .22, 2.5, st < 3 ? mix(col, G.grey, .6) : q % 2 ? dk(col, .12) : lt(col, .12));
    }
  },
  mum(c, st, v) {
    const col = ['#f2a022', '#d9463c', '#e45fa0', '#fff0c9'][v];
    foliage(c, 0, -14, 27, 19, G.deep, { k: 12 });
    for (const [x, y, r] of [[-15, -19, 8], [14, -21, 8.4], [-1, -28, 8.4], [-20, -8, 7.4], [20, -9, 7.4], [-5, -13, 8.6], [8, -8, 8]]) {
      if (st < 3) { form(c, pe(x, y, 3.6, 3.6), mix(col, G.lime, .5), 1.5, .8); continue; }
      c.fillStyle = dk(col, .24); c.fill(scallop(x + .8, y + 1.2, r, r * .92, 11, .2));
      c.fillStyle = col; c.fill(scallop(x, y, r * .9, r * .84, 10, .2, .1));
      c.fillStyle = lt(col, .28); c.fill(scallop(x - .6, y - .8, r * .58, r * .54, 8, .22, .5));
      c.fillStyle = dk(col, .1); c.fill(scallop(x - .4, y - .5, r * .25, r * .24, 5, .25));
    }
  },
  dahlia(c, st, v) {
    const col = ['#e93f6f', '#ff8a5c', '#b23aa8', '#ffd0dc'][v];
    for (const [x, y, h, r] of [[-15, -5, 30, 12.5], [15, -4, 34, 13], [0, 5, 46, 15]]) {
      const t = st < 3 ? h * .72 : h;
      line(c, [x, y, x, y - t], G.deep, 3.2);
      leaf(c, x, y - t * .2, 18, 8, -.5, G.deep); leaf(c, x, y - t * .3, 18, 8, Math.PI + .5, G.mid);
      if (st < 3) { form(c, pe(x, y - t, 5.4, 5), mix(col, G.mid, .5), 2, 1); continue; }
      petals(c, x, y - t, 12, r, r * .22, dk(col, .18)); petals(c, x, y - t, 10, r * .78, r * .2, col, { rot: .3 });
      petals(c, x - .4, y - t - .6, 8, r * .5, r * .16, lt(col, .25)); ell(c, x - .4, y - t - .6, r * .15, r * .15, '#ffd95a');
    }
  },
  rose(c, st, v) {
    const col = ['#e2304e', '#ff8fb0', '#fff4ee', '#ffb13d'][v];
    foliage(c, 0, -20, 27, 24, '#3b8a4c', { k: 14 });
    for (const [x, y, r] of [[-14, -27, 7.6], [12, -31, 7.8], [-2, -17, 8.6], [17, -14, 7.2], [-18, -11, 7]]) {
      if (st < 3) { form(c, pe(x, y, 3, 4.4), mix(col, G.mid, .35), 1.5, .8); continue; }
      form(c, scallop(x, y, r * .9, r * .84, 5, .2, .6), col, 2.2, 1.1);
      c.strokeStyle = dk(col, .28); c.lineWidth = 1.3; c.lineCap = 'round';
      for (const [q, a] of [[.6, .4], [.36, 2.6], [.16, 4.4]]) { c.beginPath(); c.arc(x - .3, y - .4, r * q, a, a + 4); c.stroke(); }
    }
  },
  pumpkin(c, st, v) {
    const col = ['#f5852a', '#e96f1e', '#f7a53a', '#e8ecd8'][v];
    line(c, [-24, -2, -6, -26, 22, -6], G.deep, 3);
    for (const [x, y, a, s] of [[-20, -8, -2.5, 22], [20, -12, -.6, 21], [-4, -24, -1.9, 20], [8, -20, -1.0, 20]]) leaf(c, x * .5, y * .6, s, 12, a, G.mid);
    if (st < 3) {
      form(c, pe(8, -6, 9, 7.6), '#9fc25a', 2.5, 1.1);
      petals(c, -11, -12, 5, 9, 3.6, '#ffc93c'); ell(c, -11, -12, 2.4, 2.4, '#e88d1c'); return;
    }
    const y = -12;
    for (const [x, w] of [[-15, 8], [15, 8], [-8, 9.5], [8, 9.5], [0, 10]]) form(c, pe(x, y, w, 15 - Math.abs(x) * .13), col, 3.2, 1.2, dk(col, .24));
    line(c, [0, y - 13, 1, y - 20, 6, y - 22], '#5f7a3a', 4.6);
  },
  snowdrop(c, st, v) {
    for (const [x, y, h, d] of [[-17, -3, 24, -1], [-7, -7, 30, -1], [7, -6, 32, 1], [17, -2, 25, 1], [-1, 5, 29, 1]]) {
      leaf(c, x, y, h * .75, 3.4, -Math.PI / 2 - .28, G.deep); leaf(c, x, y, h * .7, 3.4, -Math.PI / 2 + .3, G.mid);
      const t = st < 3 ? h * .75 : h, ex = x + d * 7, ey = y - t + 5;
      line(c, [x, y, x, y - t - 5, ex, ey], G.mid, 2.2);
      if (st < 3) { ell(c, ex, ey + 3, 2.4, 4.4, '#e9f5e4'); continue; }
      ell(c, ex - 4, ey + 6, 3.2, 7, '#dce9f5', .4); ell(c, ex + 4, ey + 6, 3.2, 7, '#c3d6ea', -.4); ell(c, ex, ey + 7, 3.6, 7.4, '#ffffff');
      ell(c, ex, ey + .6, 2.8, 2.4, G.lime); ell(c, ex, ey + 12, 1.5, 1.1, '#7cc05a');
    }
  },
  hellebore(c, st, v) {
    const col = ['#d77fa6', '#f7ead2', '#8e4272', '#c8dd9a'][v];
    for (let i = 0; i < 9; i++) leaf(c, (i - 4) * 2.4, -3, 27, 7, -Math.PI / 2 + (i - 4) * .33, i % 2 ? '#2f6b4d' : '#3c7d57');
    for (const [x, y, r] of [[-15, -20, 11], [15, -22, 11], [0, -32, 11.5], [2, -11, 11.5]]) {
      if (st < 3) { form(c, pe(x, y + 2, 4.2, 5), mix(col, G.soft, .5), 1.6, .9); continue; }
      petals(c, x, y, 5, r * 1.06, r * .38, col, { rot: -Math.PI / 2 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; ell(c, x + Math.cos(a) * 3.2, y + Math.sin(a) * 3, 1.1, 1.1, '#ffe16b'); } ell(c, x, y, 1.7, 1.7, G.lime);
    }
  },
  holly(c, st, v) {
    foliage(c, 0, -24, 25, 28, '#23694a', { k: 0, n: 13 });
    const r = rng(v + 11);
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .85; leaf(c, Math.cos(a) * 19 * d, -24 + Math.sin(a) * 22 * d, 11, 5, r() * TAU, i % 2 ? '#2f7d57' : '#3d9166'); }
    for (const [x, y] of [[-12, -36], [10, -38], [-2, -24], [15, -20], [-15, -15], [4, -10]])
      for (const [a, b] of [[-2.8, 0], [2.8, .4], [0, -3.6]]) form(c, pe(x + a, y + b, 3.3, 3.3), st < 3 ? '#9cc06a' : v === 3 ? '#ffc93c' : '#e5263f', 1.3, .8);
  },
};
/* resting outside its season: a tidy green cushion, russet in autumn, tucked under snow in winter */
function asleep(c, s) {
  if (s === 3) {
    ell(c, 4, 3, 24, 9, 'rgba(90,130,170,.34)');
    for (let i = 0; i < 9; i++) { const a = -Math.PI + (i + .5) / 9 * Math.PI; leaf(c, Math.cos(a) * 7, 0, 19 + i * 5 % 5, 7, a, i % 2 ? '#6f9a86' : '#86ae98'); }
    form(c, scallop(0, -8, 15, 8, 7, .16, .6), '#ffffff', 5, 0, '#b9d1e4'); return;
  }
  const col = ['#6fae5a', '#4f9a50', '#b98a3a'][s]; ell(c, 3, 3, 23, 8, 'rgba(20,60,40,.2)');
  for (let i = 0; i < 11; i++) { const a = -Math.PI + (i + .5) / 11 * Math.PI; leaf(c, Math.cos(a) * 6, -2, 20 + i * 5 % 6, 6.5, a, i % 2 ? col : lt(col, .16)); }
  for (let i = 0; i < 7; i++) { const a = -Math.PI + (i + .5) / 7 * Math.PI; leaf(c, Math.cos(a) * 4, 2, 15, 6, a * .9 - .16, i % 2 ? lt(col, .24) : lt(col, .08)); }
}
function soil(c, wet, winter) {
  const col = mix('#c19a6b', '#6a4431', wet);
  if (winter) { c.fillStyle = '#b9cddd'; c.fill(scallop(1, 2, 28, 20, 11, .1)); }
  form(c, scallop(0, 0, 25.5, 17.5, 11, .1), col, 3, 1.4, dk(col, .2), lt(col, .25));
  const r = rng(4);
  for (let i = 0; i < 13; i++) { const a = r() * TAU, d = Math.sqrt(r()); ell(c, Math.cos(a) * 20 * d, Math.sin(a) * 12.5 * d, 1.9, 1.2, i % 2 ? dk(col, .25) : lt(col, .25)); }
}

/* ---------------------------------------------------------------- jobs */
const MESS_ART = {
  weed(c, v) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i + .5) / 9 * Math.PI, L = 24 + (i * 5 % 9);
      c.save(); c.translate(0, -1); c.rotate(a);
      c.beginPath(); c.moveTo(0, -2);
      for (let k = 1; k < 5; k++) { c.lineTo(L * k / 5, -5.4 + k * .6); c.lineTo(L * k / 5 + 2, -1.8); }
      c.lineTo(L, 0); for (let k = 4; k > 0; k--) { c.lineTo(L * k / 5 + 2, 1.8); c.lineTo(L * k / 5, 5.4 - k * .6); } c.closePath();
      c.fillStyle = i % 2 ? '#5d6b2c' : '#7a8a35'; c.fill(); c.restore();
    }
    for (const [x, h, s] of v % 2 ? [[-7, 35, 1], [9, 27, .8]] : [[6, 37, 1], [-10, 26, .8]]) {
      line(c, [0, -2, x * .4, -h * .6, x, -h], '#6f7d33', 2.6);
      for (let i = 0; i < 7; i++) line(c, [x, -h, x + (i - 3) * 2.8 * s, -h - 10 * s + Math.abs(i - 3)], i % 2 ? '#a64bb5' : '#c66fd0', 2.4 * s);
      form(c, pe(x, -h + 1, 5.2 * s, 5.2 * s), '#75853a', 2, 1);
    }
  },
  leaves(c, v) {
    ell(c, 3, 1, 27, 10, 'rgba(80,50,20,.25)');
    form(c, scallop(0, -9, 24, 12, 10, .18, v), '#c96a28', 4, 0);
    const r = rng(v + 21), cs = ['#e8782c', '#f2a531', '#c8452c', '#dd5f2a', '#f7c14a'];
    for (let i = 0; i < 34; i++) { const a = r() * TAU, d = Math.sqrt(r()); leaf(c, Math.cos(a) * 23 * d, -9 + Math.sin(a) * 12 * d, 12, 5, r() * TAU, cs[i % 5]); }
  },
  snow(c, v) {
    ell(c, 4, 1, 28, 10, 'rgba(90,130,170,.35)');
    form(c, scallop(0, -9, 25, 14, 7, .16, v), '#f4f9fe', 7, 0, '#aecbe2');
    form(c, scallop(-7, -18, 12, 8, 6, .16, 1), '#ffffff', 4, 0, '#c5dbec');
    line(c, [9, -14, 15, -30], '#7b5a49', 2.6); line(c, [12, -22, 19, -27], '#7b5a49', 2);
  },
};

/* ---------------------------------------------------------------- decorations */
const WOOD = '#b9794d', STONE = '#c3c9d6';
function post(c, x, y, w, h, col) { form(c, P(p => p.roundRect(x - w / 2, y - h, w, h, w * .3)), col, 2, 1); }
const DECOR_ART = {
  paving(c, o) {
    const r = rng(o.v + 2), col = o.winter ? '#d3dbe6' : '#ded3bd';
    for (const [x, y, rx, ry] of [[-15, -19, 14, 10], [14, -20, 15, 10], [-16, 2, 13, 10], [13, 1, 16, 10], [0, -9, 8, 5]]) form(c, scallop(x, y, rx, ry, 6, .08, r() * 3), col, 2.4, 1.2, dk(col, .2));
  },
  fence(c, o) {
    const col = '#fbfaf4', sh = '#b9c4d8';
    const picket = (x, y, h) => form(c, P(p => { p.moveTo(x - 4.5, y); p.lineTo(x - 4.5, y - h + 6); p.lineTo(x, y - h); p.lineTo(x + 4.5, y - h + 6); p.lineTo(x + 4.5, y); p.closePath(); }), col, 2, 1, sh);
    const horiz = o.l || o.r || !(o.u || o.d);
    if (o.u || o.d) for (let y = o.u ? -34 : -4; y <= (o.d ? 26 : 0); y += 15) { picket(0, y, 33); if (y < 20) { c.fillStyle = '#e4e9f2'; c.fillRect(-1.6, y - 22, 3.2, 14); } }
    if (horiz) {
      const a = o.l || !o.r ? -32 : 0, b = o.r || !o.l ? 32 : 0;
      c.fillStyle = sh; c.fillRect(a, -25, b - a, 5); c.fillRect(a, -12, b - a, 5); c.fillStyle = '#eef1f7'; c.fillRect(a, -25, b - a, 3); c.fillRect(a, -12, b - a, 3);
      for (let x = -24; x <= 24; x += 12) if (x >= a && x <= b) picket(x, 2, 33);
    }
  },
  birdbath(c, o) {
    ell(c, 5, 0, 21, 7, 'rgba(20,40,60,.22)');
    form(c, pe(0, -3, 16, 6), STONE, 3); form(c, P(p => { p.moveTo(-8, -4); p.quadraticCurveTo(-3, -20, -7, -34); p.lineTo(7, -34); p.quadraticCurveTo(3, -20, 8, -4); }), STONE, 4);
    form(c, P(p => { p.ellipse(0, -38, 25, 9, 0, 0, Math.PI); p.ellipse(0, -38, 25, 8, 0, Math.PI, TAU); }), STONE, 4);
    ell(c, 0, -40, 20.5, 6, o.winter ? '#dcecf8' : '#57b5dd'); ell(c, -5, -41.4, 9, 2, 'rgba(255,255,255,.65)');
  },
  bench(c) {
    ell(c, 4, 1, 31, 8, 'rgba(20,40,60,.22)'); const col = '#2f97a6';
    for (const x of [-25, 25]) post(c, x, 2, 6, 42, dk(col, .12));
    for (const y of [-34, -25]) form(c, P(p => p.roundRect(-30, y - 5, 60, 7.5, 3)), col, 2);
    form(c, P(p => p.roundRect(-31, -18, 62, 8, 3)), lt(col, .18), 2.4); for (const x of [-27, 27]) post(c, x, 4, 6, 18, col);
  },
  lantern(c) {
    ell(c, 4, 0, 13, 5, 'rgba(20,40,60,.22)'); const col = '#34506b';
    form(c, pe(0, -2, 9, 4), col, 2); post(c, 0, -2, 5, 48, col);
    form(c, P(p => { p.moveTo(-9, -50); p.lineTo(9, -50); p.lineTo(12, -72); p.lineTo(-12, -72); p.closePath(); }), '#ffe28a', 4, 1, '#f6b63c'); line(c, [0, -50, 0, -72], col, 2);
    form(c, P(p => { p.moveTo(-15, -71); p.quadraticCurveTo(0, -78, 0, -86); p.quadraticCurveTo(0, -78, 15, -71); p.closePath(); }), col, 3); c.fillStyle = col; c.fillRect(-10, -52, 20, 4);
  },
  arch(c, o) {
    const col = '#f7f7f2';
    for (const x of [-27, 27]) { post(c, x, 4, 6, 72, col); for (let y = -10; y > -64; y -= 12) line(c, [x - 3, y, x + 3, y - 6], '#c2cbdc', 1.6); }
    c.lineCap = 'butt'; for (const [w, k] of [[8, '#c2cbdc'], [5, col]]) { c.beginPath(); c.arc(0, -64, 27, Math.PI, 0); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
    const green = o.winter ? '#6d8a77' : o.s === 2 ? '#8c8f3c' : '#3f9150';
    for (let i = 0; i < 12; i++) { const u = i / 11, a = Math.PI + u * Math.PI, side = i < 2 ? -27 : i > 9 ? 27 : null; const x = side ?? Math.cos(a) * 28, y = side ? -18 - (i < 2 ? i : 11 - i) * 22 : -64 + Math.sin(a) * 28; foliage(c, x, y, 11, 10, green, { k: 3, snow: o.winter, seed: i + 2 }); }
    if (!o.winter) for (let i = 0; i < 13; i++) { const a = Math.PI + i / 12 * Math.PI, x = i % 5 === 0 ? (i < 6 ? -29 : 28) : Math.cos(a) * (26 + i % 3 * 4), y = i % 5 === 0 ? -24 - i * 2 : -64 + Math.sin(a) * (26 + i % 3 * 4); form(c, scallop(x, y, 4.6, 4.4, 5, .2), i % 2 ? '#ff7fa5' : '#ffd0dd', 1.6, .8); }
  },
  hive(c) {
    ell(c, 5, 1, 24, 8, 'rgba(20,40,60,.22)');
    for (const x of [-14, 14]) post(c, x, 3, 5, 12, WOOD);
    for (const [y, h, k] of [[-8, 17, '#ffd98a'], [-25, 16, '#fff0c2']]) form(c, P(p => p.roundRect(-20, y - h, 40, h, 2.5)), k, 4, 1.3, '#dba04a');
    form(c, P(p => { p.moveTo(-25, -40); p.lineTo(0, -54); p.lineTo(25, -40); p.lineTo(25, -36); p.lineTo(-25, -36); p.closePath(); }), '#e8657f', 4);
    c.fillStyle = '#6b3f22'; c.beginPath(); c.roundRect(-8, -14, 16, 5, 2.5); c.fill();
  },
  sprinkler(c) {
    ell(c, 3, 1, 14, 5, 'rgba(20,40,60,.22)');
    form(c, pe(0, -2, 12, 5), '#ff7f6b', 3); post(c, 0, -3, 6, 17, '#e9b949'); form(c, P(p => p.roundRect(-11, -25, 22, 6.5, 3.2)), '#ffd66b', 2);
  },
  fountain(c, o) {
    ell(c, 6, 2, 34, 11, 'rgba(20,40,60,.24)'); const water = o.winter ? '#dcecf8' : '#57b5dd';
    form(c, P(p => { p.ellipse(0, -4, 31, 10, 0, 0, Math.PI); p.lineTo(-31, -15); p.ellipse(0, -15, 31, 10, 0, Math.PI, TAU); p.lineTo(31, -4); }), STONE, 5);
    ell(c, 0, -16, 27, 7.8, '#9aa4b8'); ell(c, 0, -15, 25, 6.8, water);
    form(c, P(p => { p.moveTo(-7, -13); p.quadraticCurveTo(-3, -26, -5, -42); p.lineTo(5, -42); p.quadraticCurveTo(3, -26, 7, -13); }), STONE, 3);
    form(c, P(p => { p.ellipse(0, -44, 17, 8, 0, 0, Math.PI); p.ellipse(0, -44, 17, 5, 0, Math.PI, TAU); }), STONE, 4); ell(c, 0, -45, 14, 3.6, water);
    post(c, 0, -44, 5, 12, STONE); form(c, pe(0, -58, 5, 5), STONE, 2);
  },
  hare(c) {
    ell(c, 6, 1, 25, 8, 'rgba(20,40,60,.24)');
    form(c, P(p => p.roundRect(-21, -15, 42, 17, 3)), STONE, 4); form(c, P(p => p.roundRect(-17, -22, 34, 9, 2)), lt(STONE, .2), 3);
    const g = '#f6c33b', d = '#b87a18', l = '#fff3b8';
    for (const [p, s] of [[pe(-12, -31, 5, 5), 2], [pe(-2, -38, 14, 16, .25), 5], [pe(-5, -30, 10, 9), 3], [pe(3, -70, 4, 14, -.2), 2], [pe(11, -69, 4, 14, .2), 2], [pe(8, -55, 10, 9), 3], [pe(9, -28, 4, 7), 2]]) form(c, p, g, s, 1.4, d, l);
    ell(c, 12, -57, 1.7, 2, '#7a4a10');
  },
};

/* ---------------------------------------------------------------- little icons for thought bubbles and buttons */
const ICON = {
  drop(c) { form(c, P(p => { p.moveTo(0, -11); p.bezierCurveTo(3, -5, 8.5, -1, 8.5, 4); p.arc(0, 4, 8.5, 0, Math.PI); p.bezierCurveTo(-8.5, -1, -3, -5, 0, -11); }), '#3aa6e6', 3, 1.4); ell(c, -3, 4, 1.8, 3, 'rgba(255,255,255,.75)', .3); },
  heart(c) { form(c, P(p => { p.moveTo(0, 10); p.bezierCurveTo(-14, 1, -11, -10, -5, -9); p.bezierCurveTo(-2, -9, 0, -6, 0, -4); p.bezierCurveTo(0, -6, 2, -9, 5, -9); p.bezierCurveTo(11, -10, 14, 1, 0, 10); }), '#ff5d86', 3, 1.4); },
  carrot(c) { for (const a of [-2.2, -1.57, -.9]) leaf(c, 4, -5, 10, 4, a, '#57a945'); form(c, P(p => { p.moveTo(8, -4); p.quadraticCurveTo(9, -9, 2, -7); p.quadraticCurveTo(-6, 0, -9, 10); p.quadraticCurveTo(3, 7, 8, -4); }), '#ff8a2b', 2.5); line(c, [-1, -1, 2, 1], '#d9641a', 1.4); line(c, [-5, 4, -2, 5], '#d9641a', 1.4); },
  seeds(c) { for (const [x, y, r] of [[-5, 3, .5], [5, 4, -.4], [0, -5, .1], [-8, -5, -.6], [8, -5, .7]]) { form(c, pe(x, y, 3, 5, r), '#e3b25a', 1.5, 1); line(c, [x, y - 2, x, y + 2], '#8a5a22', 1.2); } },
  berries(c) { leaf(c, 1, -5, 11, 5, -.5, '#57a945'); leaf(c, 0, -5, 10, 5, Math.PI + .6, '#57a945'); for (const [x, y] of [[-5, 2], [5, 2], [0, 8], [0, -2]]) form(c, pe(x, y, 4.8, 4.8), '#7b4bd0', 2, 1.2); },
  worm(c) { for (const [w, k] of [[7.5, '#c25b72'], [5, '#f390a2']]) { c.beginPath(); c.moveTo(-9, 6); c.bezierCurveTo(-6, -8, 0, -6, 0, 1); c.bezierCurveTo(1, 10, 8, 6, 8, -6); c.strokeStyle = k; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); } ell(c, 7, -6, 1.1, 1.3, '#3a2030'); ell(c, 10, -6, 1.1, 1.3, '#3a2030'); },
  strawberry(c) { form(c, P(p => { p.moveTo(0, 11); p.bezierCurveTo(-12, 3, -11, -7, -4, -6); p.quadraticCurveTo(0, -5, 4, -6); p.bezierCurveTo(11, -7, 12, 3, 0, 11); }), '#f03a52', 3, 1.3); for (const [x, y] of [[-4, -1], [3, 0], [-1, 4], [5, -3], [2, 7]]) ell(c, x, y, .9, 1.3, '#ffe08a'); for (const a of [-2.6, -1.57, -.55]) leaf(c, 0, -5, 8, 4, a, '#57a945'); },
  fish(c) { form(c, P(p => { p.moveTo(-5, 0); p.lineTo(-12, -6); p.quadraticCurveTo(-9, 0, -12, 6); p.closePath(); }), '#4fa3cf', 2); form(c, pe(2, 0, 9.5, 6), '#6fc1e6', 2.5, 1.3); ell(c, 7, -1.4, 1.4, 1.6, '#1f2f44'); line(c, [3, -4, 1, 0, 3, 4], '#3f8db8', 1.4); },
  acorn(c) { form(c, P(p => { p.moveTo(-7, -2); p.quadraticCurveTo(-6, 8, 0, 12); p.quadraticCurveTo(6, 8, 7, -2); p.closePath(); }), '#d08a3c', 2.6); form(c, P(p => { p.moveTo(-9, -1); p.quadraticCurveTo(-8, -9, 0, -9); p.quadraticCurveTo(8, -9, 9, -1); p.closePath(); }), '#7c5030', 2.4); line(c, [0, -9, 2, -13], '#7c5030', 2.4); },
  apple(c) { form(c, P(p => { p.moveTo(0, -5); p.bezierCurveTo(-12, -10, -12, 8, -3, 10); p.quadraticCurveTo(0, 8.6, 3, 10); p.bezierCurveTo(12, 8, 12, -10, 0, -5); }), '#e2404a', 3, 1.4); line(c, [0, -5, 1, -11], '#6b4a2c', 2); leaf(c, 1, -8, 9, 4, -.4, '#57a945'); },
};
function icon(c, name, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); ICON[name](c); c.restore(); }
