'use strict';
/* The gardener and the animals. All face right; the game flips them. ph = walk phase, mv = moving. */

function eye(c, x, y, k = 1, shut) {
  if (shut) { c.beginPath(); c.arc(x, y - .6, 2.3 * k, .15 * Math.PI, .85 * Math.PI); c.strokeStyle = '#2a2233'; c.lineWidth = 1.5 * k; c.lineCap = 'round'; c.stroke(); return; }
  ell(c, x, y, 2 * k, 2.5 * k, '#2a2233'); ell(c, x + .7 * k, y - .9 * k, .8 * k, .8 * k, '#fff');
}
const blush = (c, x, y, k = 1) => ell(c, x, y, 3.2 * k, 2 * k, 'rgba(255,110,130,.38)');

function bunny(c, ph, mv, o, shut) {
  const hop = mv ? Math.abs(Math.sin(ph)) * 8 : 0, k = mv ? Math.sin(ph) : 0;
  c.translate(0, -hop); c.rotate(mv ? -k * .05 : 0);
  form(c, pe(-18, -12, 6, 6), o.tail, 2);
  form(c, pe(-8 - k * 3, -2, 9, 3.6), dk(o.col, .08), 1.5);
  form(c, pe(-4, -13, 15.5, 12, -.15), o.col, 4);
  form(c, pe(5, -8, 7, 8), o.belly, 2, 0);
  form(c, pe(-9, -9.5, 9, 9), lt(o.col, .08), 3);
  form(c, pe(8 + k * 3, -3, 3.4, 5), lt(o.col, .1), 1.5);
  form(c, pe(6, -43, 3.8, 12, -.2), dk(o.col, .12), 2); form(c, pe(13, -43, 4.4, 12.5, .12), o.col, 2); ell(c, 13.4, -42, 2, 8.5, '#f7b3c0', .12);
  if (o.tip) { ell(c, 4, -52, 2.8, 4, o.tip, -.2); ell(c, 14.4, -52.6, 3.2, 4, o.tip, .12); }
  form(c, pe(12, -25, 10.5, 9.4), o.col, 3); ell(c, 17, -22, 5, 4, o.belly);
  eye(c, 14, -27, 1, shut); blush(c, 11, -21.5); ell(c, 21.6, -24.6, 1.8, 1.4, '#f08a9b');
}

function quad(c, ph, mv, o, shut, t) {
  const sw = mv ? Math.sin(ph) * o.leg * .42 : 0, L = o.len, top = -o.leg - o.r;
  const leg = (x, s, col) => { line(c, [x, -o.leg - 3, x + s * .3, -o.leg * .5, x + s, -2], col, o.lw); line(c, [x + s * .55, -o.leg * .34, x + s, -2], o.sock, o.lw); };
  leg(-L + 6, -sw, dk(o.col, .2)); leg(L - 3, sw, dk(o.col, .2));
  c.save(); o.tail(c, -L, top, t, mv); c.restore();
  form(c, P(p => { p.moveTo(-L - 1, top + 2); p.quadraticCurveTo(-L * .2, top - o.r * .95, L, top - o.r * .55); p.quadraticCurveTo(L + o.r * .9, top, L + 1, top + o.r * .9); p.quadraticCurveTo(0, top + o.r * 1.25, -L, top + o.r * .95); p.quadraticCurveTo(-L - o.r * .7, top + o.r * .4, -L - 1, top + 2); }), o.col, o.r * .5);
  ell(c, L - 1, top + o.r * .45, o.r * .55, o.r * .62, o.belly);
  if (o.mark) o.mark(c, top);
  leg(-L + 2, sw, o.col); leg(L - 7, -sw, o.col);
  const hx = L + o.hx, hy = top - o.hy + (mv ? Math.sin(ph * 2) : Math.sin(t * 1.6) * .6);
  if (o.hy > 14) form(c, P(p => { p.moveTo(L - 9, top - 2); p.lineTo(hx - 6, hy); p.lineTo(hx + 5, hy + 3); p.lineTo(L + 5, top + 4); p.closePath(); }), o.col, 3, 0);
  c.translate(hx, hy); o.head(c, shut);
}
const QUADS = {
  cat: { len: 14, leg: 11, r: 9, lw: 5.6, hx: 4, hy: 11, col: '#f2a04a', sock: '#fff3e0', belly: '#fff3e0',
    mark: (c, y) => { for (const x of [-9, -3, 3]) line(c, [x, y - 8, x + 1.5, y - 1], '#d17a24', 2.6); },
    tail: (c, x, y, t) => { const w = Math.sin(t * 2) * 5; for (const [k, l] of [['#c97a2c', 6.6], ['#f2a04a', 4.6]]) { c.beginPath(); c.moveTo(x + 2, y + 2); c.bezierCurveTo(x - 16, y, x - 8 + w, y - 18, x - 12 + w, y - 30); c.strokeStyle = k; c.lineWidth = l; c.lineCap = 'round'; c.stroke(); } ell(c, x - 12 + w, y - 30, 2.6, 3, '#fff3e0'); },
    head: (c, shut) => { for (const x of [-8, 5]) form(c, P(p => { p.moveTo(x - 3, -6); p.lineTo(x + 1, -17); p.lineTo(x + 7, -7); p.closePath(); }), '#f2a04a', 2); ell(c, 7, -9.6, 1.8, 3, '#f7b3c0', .2); form(c, pe(0, 0, 12.5, 10.5), '#f2a04a', 3.4); for (const x of [-3, 1, 5]) line(c, [x, -9.5, x, -5.5], '#d17a24', 1.8); ell(c, 5, 4, 6, 4.4, '#fff3e0'); eye(c, -1, -1, 1.05, shut); eye(c, 8, -1, 1.05, shut); blush(c, -4, 4); ell(c, 5, 2, 1.7, 1.2, '#e8718a'); line(c, [8, 4, 15, 3], '#fff', .9); line(c, [8, 5.4, 14, 7], '#fff', .9); } },
  fox: { len: 16, leg: 13, r: 8.6, lw: 5, hx: 6, hy: 10, col: '#ea6a2c', sock: '#4a2b30', belly: '#fff1e4',
    tail: (c, x, y, t) => { c.translate(x + 2, y + 2); c.rotate(Math.sin(t * 1.8) * .1); form(c, P(p => { p.moveTo(0, -3); p.bezierCurveTo(-12, -18, -32, -10, -33, 5); p.bezierCurveTo(-25, 12, -8, 12, 0, 4); p.closePath(); }), '#ea6a2c', 4); form(c, P(p => { p.moveTo(-25, -9); p.quadraticCurveTo(-33, -4, -33, 5); p.quadraticCurveTo(-28, 9, -21, 9); p.lineTo(-24, 3); p.lineTo(-20, 0); p.closePath(); }), '#fff1e4', 2); },
    head: (c, shut) => { for (const x of [-9, 2]) { form(c, P(p => { p.moveTo(x - 2, -5); p.lineTo(x + 1, -18); p.lineTo(x + 8, -7); p.closePath(); }), '#ea6a2c', 2); ell(c, x + 1.6, -13.4, 1.8, 3.6, '#4a2b30', .1); } form(c, P(p => { p.moveTo(-11, -3); p.quadraticCurveTo(-7, -11, 3, -9); p.quadraticCurveTo(10, -6, 19, 3); p.quadraticCurveTo(18, 6, 12, 6); p.quadraticCurveTo(2, 12, -6, 7); p.quadraticCurveTo(-12, 3, -11, -3); }), '#ea6a2c', 3); form(c, P(p => { p.moveTo(-9, 4); p.quadraticCurveTo(2, 2, 18, 3.6); p.quadraticCurveTo(17, 6, 12, 6.2); p.quadraticCurveTo(2, 12, -6, 7.4); p.closePath(); }), '#fff1e4', 1.5, 0); eye(c, 4, -2, 1, shut); blush(c, 0, 4); ell(c, 18.4, 2.6, 2.2, 1.8, '#2a2233'); } },
  deer: { len: 16, leg: 26, r: 9.5, lw: 4.6, hx: 8, hy: 24, col: '#b9744a', sock: '#5b3a30', belly: '#f7e6d2',
    mark: (c, y) => { for (const [x, d] of [[-13, -2], [-7, -5], [0, -5], [-10, 3], [-3, 1], [5, -2]]) ell(c, x, y + d, 1.9, 1.6, '#fbeedd'); },
    tail: (c, x, y) => { form(c, pe(x - 2, y, 4, 6.4, .5), '#fff7ec', 2); },
    head: (c, shut) => { for (const [x, s] of [[-5, -1], [2, 1]]) { line(c, [x, -7, x + s * 5, -15, x + s * 3, -24], '#7d5a44', 2.8); line(c, [x + s * 4, -15, x + s * 10, -20], '#7d5a44', 2.4); } form(c, pe(-11, -5, 7, 3.6, .45), '#b9744a', 1.6); ell(c, -11, -4.8, 4, 1.8, '#f3c3b4', .45); form(c, P(p => { p.moveTo(-9, -2); p.quadraticCurveTo(-5, -11, 4, -8); p.quadraticCurveTo(8, -3, 15, 2); p.quadraticCurveTo(16, 7, 10, 7); p.quadraticCurveTo(-1, 10, -7, 5); p.closePath(); }), '#b9744a', 3); ell(c, 10, 4, 5, 3.2, '#f7e6d2', .2); eye(c, 3, -2, 1.1, shut); blush(c, 0, 3.6); ell(c, 15, 2.6, 2.1, 1.8, '#2a2233'); } },
};

function birdie(c, ph, mv, o, shut, t, fly) {
  const hop = mv && !fly ? Math.abs(Math.sin(ph)) * 5 : 0; c.translate(0, -hop);
  if (!fly) for (const x of [-2, 4]) line(c, [x, -7, x + 1, 0, x + 5, 0], '#6b4a3a', 1.7);
  form(c, P(p => { p.moveTo(-9, -16); p.lineTo(-27, -11); p.lineTo(-25, -6); p.lineTo(-8, -9); p.closePath(); }), dk(o.col, .15), 2);
  if (fly) { const f = Math.sin(t * 26); c.save(); c.translate(1, -20); c.scale(1, f); form(c, P(p => { p.moveTo(6, 2); p.quadraticCurveTo(-2, -26, -18, -27); p.quadraticCurveTo(-14, -8, -8, 2); p.closePath(); }), dk(o.col, .25), 2); c.restore(); }
  form(c, P(p => { p.moveTo(-12, -14); p.quadraticCurveTo(-10, -5, 2, -4); p.quadraticCurveTo(15, -6, 14, -20); p.quadraticCurveTo(15, -32, 5, -32); p.quadraticCurveTo(-4, -31, -5, -22); p.quadraticCurveTo(-6, -18, -12, -14); }), o.col, 3.6);
  form(c, P(p => { p.moveTo(2, -4.4); p.quadraticCurveTo(14, -6, 13.4, -19); p.quadraticCurveTo(13, -25, o.face ? 11 : 12, -27); p.quadraticCurveTo(5, -24, 3, -18); p.quadraticCurveTo(0, -10, -3, -5.4); p.closePath(); }), o.breast, 2.4, 0);
  ell(c, 3, -6.6, 5.6, 2.6, o.belly);
  if (!fly) form(c, P(p => { p.moveTo(1, -19); p.quadraticCurveTo(-8, -19, -16, -10); p.quadraticCurveTo(-5, -5, 1, -11); p.closePath(); }), dk(o.col, .16), 2);
  else { const f = Math.sin(t * 26); c.save(); c.translate(-1, -17); c.scale(1, f); form(c, P(p => { p.moveTo(7, 2); p.quadraticCurveTo(2, -28, -15, -30); p.quadraticCurveTo(-13, -8, -8, 2); p.closePath(); }), dk(o.col, .08), 2); c.restore(); }
  form(c, P(p => { p.moveTo(13, -27); p.lineTo(21, -24); p.lineTo(13, -22); p.closePath(); }), '#f5a52b', 1.2, .8); eye(c, 8.6, -26, .95, shut);
}

const ANIMAL_ART = {
  rabbit: (c, ph, mv, s) => bunny(c, ph, mv, { col: '#b98d6c', belly: '#f6e8d6', tail: '#fff6ea' }, s),
  hare: (c, ph, mv, s) => bunny(c, ph, mv, { col: '#e9eef8', belly: '#ffffff', tail: '#ffffff', tip: '#4b4f66' }, s),
  cat: (c, ph, mv, s, t) => quad(c, ph, mv, QUADS.cat, s, t),
  fox: (c, ph, mv, s, t) => quad(c, ph, mv, QUADS.fox, s, t),
  deer: (c, ph, mv, s, t) => quad(c, ph, mv, QUADS.deer, s, t),
  bluebird: (c, ph, mv, s, t, f) => birdie(c, ph, mv, { col: '#3f8fe0', breast: '#f4985a', belly: '#fff6ea' }, s, t, f),
  robin: (c, ph, mv, s, t, f) => birdie(c, ph, mv, { col: '#8d6f58', breast: '#f0562d', belly: '#fff6ea', face: true }, s, t, f),
  duck(c, ph, mv, s, t, fly, swim) {
    const one = (x, k, col, bill, p) => {
      c.save(); c.translate(x, 0); c.scale(k, k); const r = mv ? Math.sin(p) * .07 : 0; c.rotate(r);
      if (!swim) for (const q of [-3, 4]) { const d = mv ? Math.sin(p + q) * 3 : 0; line(c, [q, -8, q + d, -1, q + d + 5, -1], '#f08a24', 2.6); }
      const y = swim ? 6 : 0;
      form(c, P(p => { p.moveTo(-22, -22 + y); p.quadraticCurveTo(-12, -20 + y, -2, -22 + y); p.quadraticCurveTo(15, -24 + y, 14, -13 + y); p.quadraticCurveTo(10, -4 + y, -4, -4 + y); p.quadraticCurveTo(-19, -5 + y, -22, -22 + y); }), col, 4);
      form(c, P(p => { p.moveTo(3, -19 + y); p.quadraticCurveTo(-7, -20 + y, -15, -14 + y); p.quadraticCurveTo(-6, -6 + y, 4, -11 + y); p.closePath(); }), dk(col, .07), 2);
      form(c, P(p => { p.moveTo(5, -18 + y); p.quadraticCurveTo(7, -26 + y, 5, -32 + y); p.lineTo(15, -30 + y); p.quadraticCurveTo(14, -22 + y, 14, -14 + y); p.closePath(); }), col, 2, 0);
      form(c, pe(11, -34 + y, 8.4, 7.8), col, 2.6); form(c, P(p => { p.moveTo(17, -36 + y); p.quadraticCurveTo(27, -34 + y, 27, -31 + y); p.quadraticCurveTo(22, -29 + y, 17, -30.5 + y); p.closePath(); }), bill, 1.6); eye(c, 13, -36 + y, .95, s);
      if (swim) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-3, 2, 21, 4, 0, .1, Math.PI * .9); c.stroke(); }
      c.restore();
    };
    one(-50, .5, '#ffdf57', '#f08a24', ph + 2); one(-32, .5, '#ffdf57', '#f08a24', ph + 1); one(0, 1, '#ffffff', '#ffa22b', ph);
  },
  frog(c, ph, mv, s) {
    const u = mv ? Math.abs(Math.sin(ph)) : 0, col = '#62b84a'; c.translate(0, -u * 17); c.rotate(mv ? -Math.cos(ph) * .12 : 0);
    if (u > .3) { line(c, [-10, -6, -22, -1, -27, 4], dk(col, .15), 5); } else form(c, pe(-11, -5, 9, 6.4, -.3), dk(col, .1), 2);
    form(c, P(p => { p.moveTo(-15, -8); p.quadraticCurveTo(-8, -20, 4, -21); p.quadraticCurveTo(18, -21, 18, -11); p.quadraticCurveTo(15, -2, 1, -2); p.quadraticCurveTo(-13, -1, -15, -8); }), col, 3.6);
    form(c, P(p => { p.moveTo(-2, -3); p.quadraticCurveTo(15, -2, 17, -10); p.quadraticCurveTo(8, -8, 0, -8); p.closePath(); }), '#eaf3b8', 1.6, 0);
    for (const x of [-9, -3]) ell(c, x, -13 + (x + 9) * -.4, 2, 1.5, dk(col, .2)); line(c, [5, -5, 7, 0, 12, 0], dk(col, .05), 4);
    for (const x of [3, 12]) { form(c, pe(x, -21, 5.2, 5.4), col, 2); eye(c, x + .6, -21.5, 1.15, s); }
    c.beginPath(); c.arc(9, -14, 6, .25, 2.2); c.strokeStyle = '#2f6b2c'; c.lineWidth = 1.5; c.stroke(); blush(c, 4, -11, .8);
  },
  tortoise(c, ph, mv, s) {
    const k = mv ? Math.sin(ph) * 3 : 0, skin = '#a9b85a';
    for (const [x, d] of [[-15, k], [11, -k]]) form(c, P(p => p.roundRect(x + d - 4.5, -9, 10, 10, 4)), skin, 2);
    form(c, P(p => { p.moveTo(14, -9); p.quadraticCurveTo(21, -12, 21, -22); p.quadraticCurveTo(22, -30, 31, -28); p.quadraticCurveTo(37, -25, 34, -19); p.quadraticCurveTo(28, -14, 27, -8); p.quadraticCurveTo(22, -3, 14, -5); p.closePath(); }), skin, 2.6); eye(c, 30, -24, .95, s); blush(c, 27.6, -20, .7);
    form(c, P(p => { p.moveTo(-25, -7); p.bezierCurveTo(-24, -36, 20, -38, 21, -7); p.closePath(); }), '#a5693a', 6, 1.6);
    for (const [x, y, r] of [[-2, -22, 7.6], [-15, -14, 6], [11, -14, 6]]) { const h = P(p => { for (let i = 0; i < 6; i++) p.lineTo(x + Math.cos(i * TAU / 6) * r, y + Math.sin(i * TAU / 6) * r * .82); p.closePath(); }); form(c, h, '#d7a14f', 2.4, 1.1); }
    form(c, P(p => p.roundRect(-27, -10, 50, 5.4, 2.7)), '#e3bd78', 1.8);
  },
  squirrel(c, ph, mv, s, t) {
    const hop = mv ? Math.abs(Math.sin(ph)) * 7 : 0, col = '#d2652f'; c.translate(0, -hop);
    c.save(); c.rotate(Math.sin(t * 2) * .03 - (mv ? .15 : 0)); form(c, P(p => { p.moveTo(-6, -3); p.bezierCurveTo(-28, 0, -34, -22, -24, -34); p.bezierCurveTo(-18, -50, 3, -50, -1, -36); p.bezierCurveTo(-4, -30, -12, -36, -13, -27); p.bezierCurveTo(-13, -18, 2, -18, -6, -3); }), col, 5, 1.6); c.beginPath(); c.moveTo(-11, -7); c.bezierCurveTo(-28, -12, -26, -34, -12, -41); c.strokeStyle = lt(col, .4); c.lineWidth = 3; c.stroke(); c.restore();
    form(c, pe(-1, -2, 8, 3.2), dk(col, .1), 1.4); form(c, pe(0, -13, 10, 12.5, .12), col, 3.2); ell(c, 4.6, -12, 5.2, 8.6, '#fff0dc', .1); form(c, pe(-4, -8, 7, 7.4), lt(col, .07), 2.4);
    line(c, [2, -17, 9, -16, 11, -19], col, 3.6); form(c, P(p => { p.moveTo(2, -33); p.lineTo(3, -43); p.lineTo(9, -34); p.closePath(); }), col, 1.6);
    form(c, pe(8, -28, 9.4, 8.2), col, 2.8); ell(c, 12.4, -25.4, 4.6, 3.6, '#fff0dc'); eye(c, 10.6, -29.6, 1, s); blush(c, 7, -25, .8); ell(c, 16.8, -27.4, 1.5, 1.3, '#2a2233');
  },
  hedgehog(c, ph, mv, s) {
    const k = mv ? Math.sin(ph) * 2.4 : 0; c.translate(0, mv ? -Math.abs(k) * .4 : 0);
    for (const [x, d] of [[-11, k], [-2, -k], [10, k]]) ell(c, x + d, -2, 4, 2.8, '#b98a68');
    form(c, P(p => { p.moveTo(2, -3); p.quadraticCurveTo(6, -23, 16, -19); p.quadraticCurveTo(22, -14, 30, -9); p.quadraticCurveTo(30, -5, 24, -4); p.closePath(); }), '#f3d6b4', 2.8);
    form(c, P(p => { p.moveTo(13, -3); const n = 13; for (let i = 0; i <= n; i++) { const a = -.12 - i / n * (Math.PI - .12), R = 25; p.lineTo(-5 + Math.cos(a + .09) * 19, -4 + Math.sin(a + .09) * 20); p.lineTo(-5 + Math.cos(a) * R, -4 + Math.sin(a) * R * 1.04); } p.lineTo(-24, -3); p.closePath(); }), '#6f5348', 5, 1.4);
    for (let i = 0; i < 17; i++) { const a = -.35 - (i * 5 % 17) / 17 * 2.5, d = 7 + (i * 3 % 4) * 3.4, x = -6 + Math.cos(a) * d, y = -5 + Math.sin(a) * d; line(c, [x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5], i % 2 ? '#c9a789' : '#4c3832', 1.5); }
    form(c, pe(12, -18, 3.6, 3.8), '#e3b48e', 1.4); eye(c, 18.6, -12.4, .95, s); blush(c, 16, -8, .8); ell(c, 29.4, -8.6, 2.4, 2.1, '#2a2233');
  },
};
function drawAnimal(c, id, ph, mv, o = {}) { const a = animalById[id]; c.scale(a.size, a.size); ANIMAL_ART[id](c, ph, mv, o.shut, o.t || 0, o.fly, o.swim); }

/* ---------------------------------------------------------------- gardener */
const SKIN = '#e9ad84', HAIR = '#6d3b2b', SHIRT = '#ffcf3f', DENIM = '#3767b5', BOOT = '#e5484d', STRAW = '#f3cf79';
function can(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); const col = '#35a3a8';
  c.beginPath(); c.arc(-1, -9, 7, Math.PI * 1.02, Math.PI * 1.98); c.strokeStyle = dk(col, .2); c.lineWidth = 2.4; c.stroke();
  line(c, [6, 1, 17, -8], dk(col, .1), 3.6); form(c, pe(18, -9, 3, 4.4, .75), lt(col, .2), 1.3);
  form(c, P(p => p.roundRect(-8.5, -8, 16, 15, 3)), col, 3, 1.3); c.restore();
}
function gardener(c, dir, ph, mv, act, t, winter) {
  const sw = mv ? Math.sin(ph) : 0, bob = mv ? Math.abs(Math.cos(ph)) * 2.4 : Math.sin(t * 2) * .5;
  const bend = act && (act.type === 'weed' || act.type === 'plant' || act.type === 'dig' || act.type === 'care') ? Math.sin(Math.min(1, act.u) * Math.PI) : 0, pour = act && act.type === 'water';
  ell(c, 4, 1, 19, 6.5, 'rgba(20,45,60,.28)');
  const boot = (x, y, side) => { line(c, [x * .6, -19, x, y - 7], DENIM, 8); form(c, P(p => p.roundRect(x - 5, y - 9, side ? 13 : 10, 10, 4)), BOOT, 2.2); };
  const scarf = side => { form(c, P(p => p.roundRect(-10, -47, 20, 7, 3.5)), '#e5484d', 2); form(c, P(p => p.roundRect(side ? -12 : 3, -44, 6, 13, 2.5)), '#e5484d', 2); };
  const body = () => { form(c, P(p => { p.moveTo(-10, -44); p.lineTo(10, -44); p.quadraticCurveTo(13, -30, 12, -17); p.lineTo(-12, -17); p.quadraticCurveTo(-13, -30, -10, -44); }), SHIRT, 3.6); form(c, P(p => { p.roundRect(-12.4, -31, 24.8, 16, 4); }), DENIM, 3.6); };
  const hat = back => { c.save(); c.translate(0, -6); hatArt(back); c.restore(); };
  const hatArt = back => {
    if (winter) { form(c, P(p => { p.moveTo(-14, -60); p.bezierCurveTo(-14, -80, 14, -80, 14, -60); p.closePath(); }), '#35a3a8', 4); form(c, P(p => p.roundRect(-15.5, -63, 31, 8, 4)), '#f6f9ff', 2); form(c, pe(0, -77, 5.6, 5.4), '#f6f9ff', 2); return; }
    ell(c, 1, -57, 22, 6.5, 'rgba(80,40,30,.22)'); form(c, pe(0, -61, 24.5, 8.4), STRAW, 2.6, 1.4);
    form(c, P(p => { p.moveTo(-13, -62); p.bezierCurveTo(-13, -79, 13, -79, 13, -62); p.quadraticCurveTo(0, -56, -13, -62); }), STRAW, 4); c.beginPath(); c.moveTo(-13.2, -63.5); c.quadraticCurveTo(0, -57.5, 13.2, -63.5); c.strokeStyle = '#e5484d'; c.lineWidth = 4; c.stroke();
    if (!back) { petals(c, 9, -64, 6, 5.2, 1.9, '#fff'); ell(c, 9, -64, 1.7, 1.7, '#ffc72e'); }
  };
  c.save();
  if (dir === 1) {
    boot(-sw * 8, sw > 0 ? 0 : -Math.abs(sw) * 3, 1); boot(sw * 8, sw < 0 ? 0 : -Math.abs(sw) * 3, 1);
    c.translate(0, -bob); c.rotate(bend * .42); c.save(); c.translate(0, bend * 4);
    line(c, [-1, -39, -6 - sw * 6, -30, -5 - sw * 9, -23], dk(SHIRT, .16), 6.4);
    c.save(); c.scale(.82, 1); body(); c.restore(); c.fillStyle = DENIM; c.fillRect(-5, -44, 5, 15);
    form(c, pe(0, -55, 12.4, 12), SKIN, 3.2); form(c, P(p => { p.moveTo(1, -67); p.bezierCurveTo(-18, -68, -17, -46, -9, -42); p.quadraticCurveTo(-4, -48, -3, -57); p.closePath(); }), HAIR, 2.6);
    eye(c, 6.4, -53, 1.1); blush(c, 3.6, -48.6); ell(c, 12.4, -51, 2, 1.7, dk(SKIN, .08)); c.beginPath(); c.arc(8, -49, 3, .3, 1.7); c.strokeStyle = '#8f4a3c'; c.lineWidth = 1.4; c.stroke();
    hat(); if (winter) scarf(1);
    const hx = pour ? 17 : 8 + sw * 7 + bend * 8, hy = pour ? -36 : -25 + bend * 8; line(c, [1, -39, (hx + 1) / 2 + 2, hy - 4, hx, hy], SHIRT, 6.8); ell(c, hx, hy, 3.6, 3.6, SKIN);
    if (!bend) can(c, hx + 2, hy + 8, pour ? .55 + Math.sin(act.u * 9) * .05 : sw * .12); c.restore();
  } else {
    const up = dir === 2; boot(-6, sw > 0 ? -sw * 4 : 0); boot(6, sw < 0 ? sw * 4 : 0);
    c.translate(0, -bob + bend * 6);
    const R = pour ? [13, -35] : [15, -24 + sw * 4 + bend * 4], L = [-15 + bend * 6, -24 - sw * 4 + bend * 4];
    if (up) { can(c, R[0] + 2, R[1] + (pour ? 2 : 8), pour ? .4 : 0); ell(c, R[0], R[1], 3.6, 3.6, SKIN); }
    line(c, [-10, -39, -15, -32, L[0], L[1]], SHIRT, 6.8); line(c, [10, -39, 15, -33, R[0], R[1]], dk(SHIRT, .12), 6.8); ell(c, L[0], L[1], 3.6, 3.6, SKIN);
    body();
    if (up) { for (const q of [-1, 1]) line(c, [q * 8, -43, -q * 7, -30], DENIM, 4.4); } else { for (const q of [-7, 7]) line(c, [q, -43, q, -32], DENIM, 4.6); form(c, P(p => p.roundRect(-8, -37, 16, 11, 3)), DENIM, 2); for (const q of [-6, 6]) ell(c, q, -34, 1.5, 1.5, '#ffe28a'); }
    form(c, pe(0, -55, 12.8, 12), SKIN, 3.2);
    if (up) form(c, P(p => { p.moveTo(-14, -60); p.quadraticCurveTo(-15, -44, -8, -42); p.lineTo(8, -42); p.quadraticCurveTo(15, -44, 14, -60); p.closePath(); }), HAIR, 3);
    else { form(c, P(p => { p.moveTo(-13.6, -58); p.quadraticCurveTo(-16, -44, -10, -43); p.quadraticCurveTo(-11, -53, -7, -60); p.closePath(); }), HAIR, 1.6); form(c, P(p => { p.moveTo(13.6, -58); p.quadraticCurveTo(16, -44, 10, -43); p.quadraticCurveTo(11, -53, 7, -60); p.closePath(); }), HAIR, 1.6); eye(c, -4.6, -53, 1.05); eye(c, 4.6, -53, 1.05); blush(c, -8, -48.6); blush(c, 8, -48.6); c.beginPath(); c.arc(0, -50, 3.2, .35, Math.PI - .35); c.strokeStyle = '#8f4a3c'; c.lineWidth = 1.5; c.stroke(); }
    hat(up); if (winter) scarf(0);
    if (!up) { ell(c, R[0], R[1], 3.6, 3.6, SKIN); if (!bend) can(c, R[0] + 1, R[1] + (pour ? 4 : 8), pour ? .5 : 0); }
  }
  c.restore();
}
