/* Style 7: Unicorn — donuts and wrapped candy fall on a pastel landscape, a unicorn shoots rainbow stars from its horn */
(() => {
'use strict';
const { W, H, GROUND, IMPACT, CANNON, BARREL, DOME, util: { rand, pick, lerp, rng }, rr, star, seg, arrowPath } = TD;

const U = { sky0: '#b9a6ff', sky1: '#ffc6e8', sky2: '#ffe6d1', ink: '#5b3a8c', pink: '#ff7eb9', hot: '#ff4fa3', lemon: '#fff38a',
  mint: '#8ff0d0', baby: '#8ad8ff', lilac: '#c9a7ff', white: '#fffaff', hill: '#b6f0c8', hill2: '#9be7b4', grass: '#8fe0a4', grass2: '#74cf8f',
  gold: '#ffd166', dough: '#f0bd84', doughDk: '#d99a5e' };
const RAINBOW = ['#ff6b8b', '#ffa45c', '#ffe066', '#7ee08a', '#6cc6ff', '#b28dff'];
const FROST = ['#ff8fc8', '#c9a7ff', '#8ad8ff', '#8ff0d0', '#fff38a', '#8a5a3c'];   // icing per bomb tint (the last is chocolate)
const WRAP = ['#ff7eb9', '#b28dff', '#6cc6ff', '#5fd6a8', '#ffb35c', '#ff6b8b'];   // candy wrappers per bomb tint
const SPRINKLES = ['#ffffff', '#ff4fa3', '#6cc6ff', '#ffe066', '#7ee08a', '#b28dff'];
const YUM = ['Mampf!', 'Lecker!', 'Schmatz!', 'Hmm!', 'Yummi!'];
const FONT = '700 {s}px "Baloo 2", "Arial Rounded MT Bold", system-ui, sans-serif';
const bob = b => b.y - b.kick * 6 + Math.sin(b.age * 2 + b.phase) * 2.5;

function heart(c, x, y, s) {
  c.beginPath(); c.moveTo(x, y + s * 0.9);
  c.bezierCurveTo(x - s * 1.4, y, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  c.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9); c.closePath();
}
function cloud(x, cx, cy, s) {
  for (const [dx, dy, r] of [[0, 0, 22], [24, -12, 26], [50, -2, 22], [26, 8, 22], [-20, 6, 15], [70, 8, 15]]) { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, 6.283); x.fill(); }
}
// Pastel cottage with a scalloped roof and a heart window.
function cottage(x, cx, w, h, wall, roof) {
  const l = cx - w / 2, top = GROUND - h;
  x.fillStyle = wall; rr(x, l, top, w, h + 4, 6); x.fill(); x.stroke();
  x.fillStyle = roof; x.beginPath(); x.moveTo(l - 8, top + 4); x.lineTo(cx, top - h * 0.55); x.lineTo(l + w + 8, top + 4); x.closePath(); x.fill(); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(l + 4 + i * (w / 3.5), top + 6, 4, 0, Math.PI); x.fill(); }
  x.fillStyle = '#ffffff'; rr(x, cx - 7, GROUND - 22, 14, 22, 7); x.fill(); x.stroke();
  x.fillStyle = U.hot; heart(x, l + w * 0.22, top + h * 0.38, 6); x.fill();
  if (w > 50) { heart(x, l + w * 0.78, top + h * 0.38, 6); x.fill(); }
}
function lolliTree(x, cx, h, col) {
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx, GROUND); x.lineTo(cx, GROUND - h); x.stroke();
  x.strokeStyle = U.ink; x.lineWidth = 2.5;
  const r = 15, y = GROUND - h - r + 4;
  x.fillStyle = col; x.beginPath(); x.arc(cx, y, r, 0, 6.283); x.fill(); x.stroke();
  x.strokeStyle = '#ffffff'; x.lineWidth = 3.5; x.beginPath();
  for (let a = 0; a < 12; a += 0.2) x.lineTo(cx + Math.cos(a) * a * 1.05, y + Math.sin(a) * a * 1.05);
  x.stroke(); x.strokeStyle = U.ink; x.lineWidth = 2.5;
}

TD.styles.push({
  id: 'unicorn', name: 'Einhorn',
  font: '600 28px Fredoka, "Avenir Next Rounded", system-ui, sans-serif', bombH: 58, padX: 40, sway: 1.4,
  flashColor: '#ffe3f4',
  hud: {
    font: FONT, color: U.ink, dim: '#8a6fb3', accent: U.hot, bar: U.hot, barTrack: 'rgba(91,58,140,.18)',
    panel(c, x, y, w, h) { c.save(); c.fillStyle = 'rgba(255,250,255,.85)'; c.strokeStyle = U.pink; c.lineWidth = 2.5; rr(c, x, y, w, h, 16); c.fill(); c.stroke(); c.restore(); },
    seg(c, x, y, w, on) { heart(c, x + w / 2, y, 7); c.fillStyle = on ? U.hot : 'rgba(255,255,255,.8)'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = on ? U.ink : '#b49ad8'; c.stroke(); }
  },
  gauge: { ink: U.ink, track: '#ffffff', laser: U.hot, multi: '#6cc6ff', lw: 6 },
  music: { // dreamy lullaby-pop: music box, glassy pad, a soft groove and a whistled tune
    bpm: 104, chords: ['Fmaj7', 'Am7', 'Bbmaj7', 'Csus4'],
    tracks: [
      { i: 'glasspad', oct: 3, pat: 'C---------------', v: 0.13, rev: 0.5 },
      { i: 'musicbox', oct: 5, pat: '0.1.2.1.3.2.1.2.', v: 0.06, dly: 0.3, rev: 0.4 },
      { i: 'sub', oct: 2, pat: '0-------0---2---', v: 0.12, lvl: 1 },
      { drum: 'softkick', pat: 'x.......x.......', v: 0.6, lvl: 1 },
      { drum: 'shaker', pat: '..x...x...x...x.', v: 0.6, lvl: 1 },
      { drum: 'snap', pat: '....x.......x...', v: 0.5, lvl: 2 },
      { i: 'whistle', v: 0.06, dly: 0.25, rev: 0.3, lvl: 2, notes: `
        A5 - C6 - F6 - - - E6 - C6 - A5 - - -
        G5 - - - E5 - G5 - A5 - - - - - . .
        D6 - - - C6 - A5 - F5 - A5 - Bb5 - - -
        G5 - - - F5 - G5 - C6 - - - - - . .` },
      { i: 'bell', oct: 6, pat: '0123012301230123', v: 0.03, dly: 0.25, lvl: 3, boost: true }
    ]
  },
  overOpts: { font: FONT, title: 'Pustekuchen!', titleSize: 76, dim: 'rgba(91,58,140,.62)', color: '#fff', accent: U.lemon, stroke: U.ink },
  text: { font: FONT, fill: '#fff', stroke: U.ink, lw: 7 },
  sfx: {
    shoot: [{ f: 1200, f2: 1800, d: 0.08, type: 'sine', v: 0.07 }, { f: 1800, f2: 2400, d: 0.06, type: 'triangle', v: 0.035, at: 0.03 }],
    chip: [{ f: 1568, d: 0.05, type: 'sine', v: 0.05 }],
    boom: [...[1047, 1319, 1568, 2093].map((f, i) => ({ f, d: 0.18, type: 'sine', v: 0.06, at: i * 0.035 })), { noise: 1, filter: 'highpass', f: 6000, d: 0.25, v: 0.07 }],
    miss: [{ f: 330, f2: 220, d: 0.18, type: 'triangle', v: 0.1 }],
    laser: [{ f: 600, f2: 2400, d: 0.45, type: 'sine', v: 0.08 }, { f: 900, f2: 3600, d: 0.45, type: 'triangle', v: 0.04 }],
    shield: [{ f: 400, f2: 1600, d: 0.5, type: 'sine', v: 0.1 }],
    power: [784, 988, 1175, 1568].map((f, i) => ({ f, d: 0.2, type: 'sine', v: 0.06, at: i * 0.08 })),
    over: [{ f: 660, f2: 110, d: 1.1, type: 'triangle', v: 0.12 }]
  },
  drawBackground(c, g) {
    c.drawImage(g.layer('bg', x => {
      const gr = x.createLinearGradient(0, 0, 0, GROUND); gr.addColorStop(0, U.sky0); gr.addColorStop(0.55, U.sky1); gr.addColorStop(1, U.sky2);
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      x.save(); x.globalAlpha = 0.33; x.lineWidth = 20;
      RAINBOW.forEach((col, i) => { x.strokeStyle = col; x.beginPath(); x.arc(W / 2, 560, 440 - i * 19, Math.PI, 0); x.stroke(); });
      x.restore();
      x.fillStyle = 'rgba(255,255,255,.9)';
      for (const [cx, cy, s] of [[110, 120, 1], [790, 90, 0.85], [560, 200, 0.6], [300, 60, 0.55]]) cloud(x, cx, cy, s);
      x.fillStyle = '#d9c6ff'; x.beginPath(); x.moveTo(0, GROUND);
      for (let i = 0; i <= W; i += 12) x.lineTo(i, 440 - Math.sin(i * 0.011 + 1) * 28 - Math.sin(i * 0.027) * 12);
      x.lineTo(W, GROUND); x.closePath(); x.fill();
    }), 0, 0, W, H);
    const r = rng(9); c.save();
    for (let i = 0; i < 20; i++) {
      const sx = r() * W, sy = 20 + r() * 380, tw = 0.5 + 0.5 * Math.sin(g.t * (1.5 + r()) + i * 1.7);
      c.globalAlpha = 0.35 + 0.6 * tw; c.fillStyle = '#ffffff'; star(c, sx, sy, 4, 3 + 4 * tw, 1.2, 0); c.fill();
    }
    c.restore();
  },
  drawCity(c, g) {
    c.drawImage(g.layer('city', x => {
      x.lineJoin = 'round'; x.lineCap = 'round';
      x.fillStyle = U.hill; x.beginPath(); x.moveTo(0, GROUND);
      for (let i = 0; i <= W; i += 12) x.lineTo(i, 500 - Math.sin(i * 0.009 + 2.2) * 22 - Math.sin(i * 0.023) * 8);
      x.lineTo(W, GROUND); x.closePath(); x.fill();
      x.strokeStyle = U.ink; x.lineWidth = 2.5;
      // Castle left of the cannon: pink walls, lilac towers with pointed roofs and flags.
      const cx = 285, wl = cx - 50, wt = GROUND - 56;
      x.fillStyle = '#ffd6ec'; x.fillRect(wl, wt, 100, 60); x.strokeRect(wl, wt, 100, 60);
      for (let i = 0; i < 6; i++) { x.fillRect(wl + 2 + i * 17, wt - 8, 10, 8); x.strokeRect(wl + 2 + i * 17, wt - 8, 10, 8); }
      for (const [tx, th] of [[wl - 6, 86], [wl + 100 + 6, 86], [cx, 100]]) {
        x.fillStyle = '#f3dcff'; x.fillRect(tx - 13, GROUND - th, 26, th); x.strokeRect(tx - 13, GROUND - th, 26, th);
        x.fillStyle = U.pink; x.beginPath(); x.moveTo(tx - 17, GROUND - th); x.lineTo(tx, GROUND - th - 30); x.lineTo(tx + 17, GROUND - th); x.closePath(); x.fill(); x.stroke();
        x.beginPath(); x.moveTo(tx, GROUND - th - 30); x.lineTo(tx, GROUND - th - 42); x.stroke();
        x.fillStyle = U.lemon; x.beginPath(); x.moveTo(tx, GROUND - th - 42); x.lineTo(tx + 12, GROUND - th - 38); x.lineTo(tx, GROUND - th - 34); x.closePath(); x.fill(); x.stroke();
        x.fillStyle = U.ink; rr(x, tx - 4, GROUND - th + 16, 8, 12, 4); x.fill();
      }
      x.fillStyle = '#c29be8'; x.beginPath(); x.moveTo(cx - 13, GROUND); x.lineTo(cx - 13, GROUND - 18); x.arc(cx, GROUND - 18, 13, Math.PI, 0); x.lineTo(cx + 13, GROUND); x.closePath(); x.fill(); x.stroke();
      // Cottages, lollipop trees and bushes; kept low next to the cannon and at the edges.
      cottage(x, 70, 52, 44, '#fff3b0', '#ff9ccc');
      cottage(x, 640, 60, 52, '#d4f5ff', '#b28dff');
      cottage(x, 790, 54, 46, '#ffe0f0', '#5fd6a8');
      cottage(x, 905, 46, 38, '#e6dcff', '#ffb35c');
      lolliTree(x, 150, 46, '#ff9ccc'); lolliTree(x, 175, 30, '#8ad8ff'); lolliTree(x, 715, 54, '#fff38a');
      lolliTree(x, 845, 34, '#c9a7ff'); lolliTree(x, 570, 26, '#8ff0d0');
      for (const [bx, r0, col] of [[395, 13, '#9be7b4'], [415, 10, '#b6f0c8'], [548, 12, '#9be7b4'], [20, 12, '#9be7b4'], [948, 12, '#b6f0c8']]) {
        x.fillStyle = col; x.beginPath(); x.arc(bx, GROUND - 2, r0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
      }
      // Meadow with flowers.
      const gr = x.createLinearGradient(0, GROUND, 0, H); gr.addColorStop(0, U.grass); gr.addColorStop(1, U.grass2);
      x.fillStyle = gr; x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= W; i += 20) x.quadraticCurveTo(i + 10, GROUND - 6, i + 20, GROUND);
      x.lineTo(W, H); x.closePath(); x.fill();
      x.beginPath(); for (let i = 0; i <= W; i += 20) { x.moveTo(i, GROUND); x.quadraticCurveTo(i + 10, GROUND - 6, i + 20, GROUND); } x.stroke();
      const r = rng(31);
      for (let i = 0; i < 38; i++) {
        const fx = r() * W, fy = GROUND + 8 + r() * 30, col = ['#ffffff', '#ff9ccc', '#fff38a', '#c9a7ff', '#8ad8ff'][(r() * 5) | 0];
        x.fillStyle = col; for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283; x.beginPath(); x.arc(fx + Math.cos(a) * 3, fy + Math.sin(a) * 3, 2.4, 0, 6.283); x.fill(); }
        x.fillStyle = '#ffd166'; x.beginPath(); x.arc(fx, fy, 1.8, 0, 6.283); x.fill();
      }
    }), 0, 0, W, H);
    // Butterflies flutter over the meadow.
    c.save(); c.lineWidth = 1.5; c.strokeStyle = U.ink;
    for (let i = 0; i < 3; i++) {
      const bx = (i * 330 + 120 + g.t * (18 + i * 6)) % (W + 80) - 40, by = 470 + Math.sin(g.t * 1.3 + i * 2) * 26 + i * 12, fl = Math.abs(Math.sin(g.t * 12 + i));
      c.fillStyle = [U.pink, U.baby, U.lemon][i];
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(bx + s * 5 * fl, by - 2, 5 * fl + 1, 6, s * 0.4, 0, 6.283); c.fill(); c.stroke(); }
      c.fillStyle = U.ink; c.fillRect(bx - 1, by - 6, 2, 9);
    }
    c.restore();
  },
  drawShield(c, g) { // a rainbow dome over the landscape
    c.save(); c.globalAlpha = g.shieldVis;
    c.beginPath(); c.ellipse(DOME.cx, DOME.cy, DOME.rx, DOME.ry, 0, Math.PI, 2 * Math.PI); c.closePath();
    c.fillStyle = 'rgba(255,240,255,.2)'; c.fill();
    c.globalAlpha = g.shieldVis * (0.7 + 0.15 * Math.sin(g.t * 3));
    RAINBOW.forEach((col, i) => {
      c.beginPath(); c.ellipse(DOME.cx, DOME.cy, DOME.rx - i * 5, DOME.ry - i * 5, 0, Math.PI, 2 * Math.PI);
      c.strokeStyle = col; c.lineWidth = 5; c.stroke();
    });
    c.globalAlpha = g.shieldVis; c.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) { const sx = 220 + i * 130, tw = 0.6 + 0.4 * Math.sin(g.t * 4 + i * 2); star(c, sx, TD.domeY(sx) + 22, 4, 9 * tw, 2, 0); c.fill(); }
    c.restore();
  },
  drawBomb(c, b) {
    const y = bob(b);
    c.save(); c.translate(b.x, y); c.lineJoin = 'round'; c.strokeStyle = U.ink; c.lineWidth = 2.5;
    if (b.text.length <= 2) { // donut seen from above
      const R = Math.max(b.w, b.h) / 2, r = rng(b.seed);
      c.fillStyle = U.dough; c.beginPath(); c.arc(0, 0, R, 0, 6.283); c.fill(); c.stroke();
      c.beginPath();
      for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, rad = R * 0.8 + Math.sin(a * 7 + b.seed) * R * 0.07; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      c.closePath(); c.fillStyle = FROST[b.tint]; c.fill();
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-R * 0.35, -R * 0.42, R * 0.28, R * 0.12, -0.6, 0, 6.283); c.fill();
      c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const a = r() * 6.283, d = R * (0.42 + r() * 0.3), rot = r() * 3.14;
        c.strokeStyle = SPRINKLES[(r() * SPRINKLES.length) | 0]; c.beginPath();
        c.moveTo(Math.cos(a) * d - Math.cos(rot) * 3, Math.sin(a) * d - Math.sin(rot) * 3); c.lineTo(Math.cos(a) * d + Math.cos(rot) * 3, Math.sin(a) * d + Math.sin(rot) * 3); c.stroke();
      }
      c.fillStyle = U.doughDk; c.strokeStyle = U.ink; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, R * 0.26, 0, 6.283); c.fill(); c.stroke();
    } else { // wrapped bonbon, as long as its word
      const bw = b.w - 12, hh = b.h * 0.72, col = WRAP[b.tint];
      for (const s of [-1, 1]) {
        const x0 = s * (bw / 2 - 2), x1 = s * (bw / 2 + 18);
        c.beginPath(); c.moveTo(x0, -5); c.lineTo(x1, -hh / 2 - 2);
        for (let k = 1; k <= 4; k++) c.lineTo(x1 - s * (k % 2 ? 5 : 0), -hh / 2 - 2 + (k * (hh + 4)) / 4);
        c.lineTo(x0, 5); c.closePath(); c.fillStyle = col; c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
      }
      rr(c, -bw / 2, -hh / 2, bw, hh, hh / 2); c.fillStyle = col; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.3)';
      for (let sx = -bw / 2 - hh; sx < bw / 2 + hh; sx += 18) { c.beginPath(); c.moveTo(sx, hh / 2); c.lineTo(sx + 8, hh / 2); c.lineTo(sx + 8 + hh, -hh / 2); c.lineTo(sx + hh, -hh / 2); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.5)'; rr(c, -bw / 2 + hh * 0.35, -hh / 2 + 5, bw - hh * 0.7, 5, 3); c.fill();
      c.restore(); rr(c, -bw / 2, -hh / 2, bw, hh, hh / 2); c.stroke();
    }
    c.restore();
  },
  labelY: bob,
  drawShift(c, x, y) { // pink arrow with a white sticker edge
    c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = '#ffffff'; c.fillStyle = U.hot;
    arrowPath(c, x + 1, y, 6.5); c.stroke(); c.fill();
  },
  drawLabel(c, b) {
    seg(c, b.text, b.typed, b.x, bob(b) + 1, { font: this.font, stroke: U.ink, lw: 6, rest: '#ffffff', done: '#cdb8f0', next: U.lemon });
  },
  drawReticle(c, b, g, locked) { // sparkles circling the treat
    const rx = Math.max(b.w, b.h) / 2 + (b.text.length <= 2 ? 12 : 26), ry = b.text.length <= 2 ? rx : b.h / 2 + 14;
    c.save(); c.translate(b.x, bob(b));
    if (!locked) { c.setLineDash([6, 8]); c.strokeStyle = 'rgba(91,58,140,.45)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.283); c.stroke(); c.restore(); return; }
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, 6.283); c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.stroke(); c.strokeStyle = U.hot; c.lineWidth = 3; c.stroke();
    c.lineWidth = 1.8; c.strokeStyle = U.ink;
    for (let i = 0; i < 6; i++) {
      const a = g.t * 1.6 + (i * Math.PI) / 3, s = 7 + 2 * Math.sin(g.t * 6 + i);
      c.fillStyle = RAINBOW[i]; star(c, Math.cos(a) * rx, Math.sin(a) * ry, 4, s, s * 0.38, 0); c.fill(); c.stroke();
    }
    c.restore();
  },
  drawShot(c, s, g) { // a star with a rainbow tail
    const t = s.trail, n = t.length / 2;
    c.save();
    for (let i = 0; i < n; i++) { c.globalAlpha = 0.35 + (0.6 * i) / n; c.fillStyle = RAINBOW[(i + ((g.t * 12) | 0)) % 6]; c.beginPath(); c.arc(t[i * 2], t[i * 2 + 1], 2 + i * 0.9, 0, 6.283); c.fill(); }
    c.globalAlpha = 1; c.lineJoin = 'round'; c.lineWidth = 2; c.strokeStyle = U.ink; c.fillStyle = U.lemon;
    star(c, s.x, s.y, 5, 10, 4.5, g.t * 10); c.fill(); c.stroke();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s.x, s.y, 2.2, 0, 6.283); c.fill();
    c.restore();
  },
  drawLaser(c, l, g) { // a rainbow, of course
    const a = l.life / l.max, len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1), bw = (l.big ? 6 : 2.8) * (0.4 + 0.6 * a), w = bw * 6;
    c.save(); c.translate(l.x1, l.y1); c.rotate(Math.atan2(l.y2 - l.y1, l.x2 - l.x1)); c.globalAlpha = Math.min(1, a * 1.6); c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = w + 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke();
    c.lineCap = 'butt';
    RAINBOW.forEach((col, i) => { const off = -w / 2 + bw * (i + 0.5); c.strokeStyle = col; c.lineWidth = bw + 0.6; c.beginPath(); c.moveTo(0, off); c.lineTo(len, off); c.stroke(); });
    c.fillStyle = '#ffffff';
    for (let x = (g.t * 300) % 40; x < len; x += 40) { star(c, x, Math.sin(x * 0.1) * w * 0.3, 4, l.big ? 7 : 4, 1.4, 0); c.fill(); }
    c.restore();
  },
  drawCannon(c, g) { // a unicorn: the head turns to aim, stars fly from the tip of the horn
    const a = g.angle, f = Math.cos(a) >= 0 ? 1 : -1, jam = g.jam > 0;
    c.save(); c.translate(CANNON.x, CANNON.y); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = U.ink; c.lineWidth = 2.5;
    c.save(); c.scale(f, 1);
    for (let k = 0; k < 3; k++) { c.strokeStyle = RAINBOW[k * 2]; c.lineWidth = 6; c.beginPath(); c.moveTo(-38, 5 + k * 3); c.quadraticCurveTo(-58, -10 + k * 6, -54, 14 + k * 4); c.stroke(); }
    c.strokeStyle = U.ink; c.lineWidth = 2.5;
    for (const lx of [-34, -24, -10, 0]) { c.fillStyle = '#ffffff'; rr(c, lx - 4, 12, 9, 10, 4); c.fill(); c.stroke(); c.fillStyle = U.lilac; rr(c, lx - 4, 17, 9, 5, 2.5); c.fill(); c.stroke(); }
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(-16, 9, 24, 10, 0, 0, 6.283); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-12, 2); c.quadraticCurveTo(-8, -6, -2, -8); c.lineTo(6, 2); c.quadraticCurveTo(2, 12, -4, 14); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(-12, 9, 16, 8, 0, 0, 6.283); c.fill();
    c.fillStyle = U.pink; heart(c, -24, 9, 4.5); c.fill();
    c.restore();
    c.save(); c.rotate(a); if (f < 0) c.scale(1, -1); c.translate(-g.recoil * 8, 0);
    [[-8, -2, 7], [-10, 6, 7], [-6, 13, 6], [-2, -9, 6], [4, -13, 5]].forEach(([mx, my, mr], i) => { c.fillStyle = RAINBOW[i]; c.beginPath(); c.arc(mx, my, mr, 0, 6.283); c.fill(); c.stroke(); });
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-1, -4); c.lineTo(3, -17); c.lineTo(9, -6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = U.pink; c.beginPath(); c.moveTo(2, -6); c.lineTo(3.5, -13); c.lineTo(6.5, -6.5); c.closePath(); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(8, 7, 17, 13, 0, 0, 6.283); c.fill(); c.stroke();
    c.fillStyle = '#ffe3f1'; c.beginPath(); c.ellipse(22, 12, 10, 8, 0, 0, 6.283); c.fill(); c.stroke();
    c.fillStyle = U.ink; c.beginPath(); c.arc(26, 11, 1.4, 0, 6.283); c.fill();
    if (jam) { c.beginPath(); c.arc(10, 4, 3.6, 0, 6.283); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(11, 3, 1.3, 0, 6.283); c.fill(); }
    else { c.beginPath(); c.arc(10, 2, 4, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); c.beginPath(); c.moveTo(6.5, 4.5); c.lineTo(4.5, 6.5); c.stroke(); }
    c.fillStyle = 'rgba(255,126,185,.55)'; c.beginPath(); c.arc(15, 11, 3.5, 0, 6.283); c.fill();
    const hg = c.createLinearGradient(18, 0, BARREL, 0); hg.addColorStop(0, jam ? '#cfc6dd' : U.gold); hg.addColorStop(1, jam ? '#ece6f5' : '#fff6c2');
    c.fillStyle = hg; c.beginPath(); c.moveTo(18, -5); c.lineTo(BARREL, 0); c.lineTo(18, 5); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 1.6; c.beginPath(); for (let k = 0; k < 4; k++) { const hx = 23 + k * 8, hw = 5 * (1 - (hx - 18) / (BARREL - 18)); c.moveTo(hx, -hw); c.lineTo(hx + 4, hw); } c.stroke();
    c.lineWidth = 2.5; c.fillStyle = U.pink; c.beginPath(); c.arc(15, -6, 4, 0, 6.283); c.fill(); c.stroke();
    c.restore();
    c.restore();
  },
  drawParticle(c, p) {
    const a = p.life / p.max;
    c.save(); c.globalAlpha = Math.min(1, a * 2);
    if (p.kind === 'spr') { c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; rr(c, -4.5, -1.6, 9, 3.2, 1.6); c.fill(); }
    else if (p.kind === 'spark') { c.fillStyle = p.col || '#ffffff'; star(c, p.x, p.y, 4, p.s * (0.4 + 0.6 * a), p.s * 0.25, p.rot); c.fill(); }
    else if (p.kind === 'ring') {
      const r = lerp(p.r1, p.r0, a); c.lineWidth = 4 * a + 1;
      RAINBOW.forEach((col, i) => { if (r - i * 5 > 0) { c.strokeStyle = col; c.beginPath(); c.arc(p.x, p.y, r - i * 5, 0, 6.283); c.stroke(); } });
    } else { c.fillStyle = p.col || '#ffffff'; c.beginPath(); c.arc(p.x, p.y, p.s * (1.4 - a * 0.4), 0, 6.283); c.fill(); }
    c.restore();
  },
  sprinkles(g, x, y, n, v0, v1) {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(v0, v1); g.p({ kind: 'spr', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 420, drag: 0.8, life: rand(0.6, 1.1), rot: rand(0, 6.28), vr: rand(-12, 12), col: pick(SPRINKLES.concat(RAINBOW)) }); }
  },
  sparks(g, x, y, n, v0, v1) {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.283), v = rand(v0, v1); g.p({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, life: rand(0.4, 0.8), s: rand(6, 12), rot: 0, vr: rand(-3, 3), col: pick(['#ffffff', U.lemon, '#ffd1ea']) }); }
  },
  puffs(g, x, y, n, col) { for (let i = 0; i < n; i++) g.p({ kind: 'puff', x: x + rand(-22, 22), y: y + rand(-14, 14), vx: rand(-40, 40), vy: rand(-60, -20), life: rand(0.35, 0.6), s: rand(7, 13), col }); },
  muzzle(g, tip) { this.sparks(g, tip.x, tip.y, 2, 30, 90); },
  explode(g, b) {
    g.p({ kind: 'ring', x: b.x, y: b.y, life: 0.45, r0: 12, r1: Math.max(b.w, b.h) * 0.5 + 40 });
    this.sprinkles(g, b.x, b.y, 18, 120, 300);
    this.sparks(g, b.x, b.y, 6, 60, 200);
    g.say(pick(YUM), b.x + rand(-10, 10), b.y - 16, { size: 32 + Math.min(14, b.text.length * 3), life: 0.7, vy: -50, col: pick(['#ffffff', U.lemon, '#ffd1ea', '#d4f5ff']), rot: rand(-0.2, 0.2) });
  },
  chip(g, b, at) { this.sprinkles(g, at.x, at.y, 3, 60, 140); this.sparks(g, at.x, at.y, 1, 20, 60); },
  misfire(g, tip) { this.puffs(g, tip.x, tip.y - 6, 3, '#e6dcff'); g.say('Pff!', tip.x + 50, tip.y - 40, { size: 28, life: 0.6, vy: -30, col: '#e6dcff', rot: -0.15 }); },
  shieldHit(g, b) { g.p({ kind: 'ring', x: b.x, y: b.y + b.h / 2, life: 0.6, r0: 16, r1: 200 }); this.sparks(g, b.x, b.y + b.h / 2, 10, 80, 260); this.sprinkles(g, b.x, b.y, 10, 80, 220); },
  cityHit(g, b) { g.p({ kind: 'ring', x: b.x, y: IMPACT, life: 0.9, r0: 20, r1: 300 }); this.puffs(g, b.x, IMPACT, 8, '#ffd1ea'); this.sprinkles(g, b.x, IMPACT, 30, 140, 380); }
});
})();
