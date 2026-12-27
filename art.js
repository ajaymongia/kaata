/* Kai Po Che! people. A character is either a painted pose sheet (img/cast/<id>.png) or, until that exists,
   a small pixel puppet whose arm follows the kite. Both answer the same call and return where the fist is. */
(function () {
  const pic = (src) => { const i = new Image(); i.src = src; return i; };
  /* 2 x 2 sheet: fly, pull, win, lose. x = middle of the feet, y = where the legs end, hand = fist, face = crop for portraits */
  const SHEETS = {
    sharma: { img: pic('img/cast/sharma.png'), size: 0.73, cell: 512,
      fly: { x: 264, y: 496, hand: [403, 34] }, pull: { x: 292, y: 496, hand: [348, 240] }, win: { x: 297, y: 496, hand: [407, 36] }, lose: { x: 265, y: 496, hand: [230, 100] } },
    golu: { img: pic('img/cast/golu.png'), size: 0.61, cell: 512,
      fly: { x: 239, y: 496, hand: [400, 44] }, pull: { x: 294, y: 496, hand: [363, 232] }, win: { x: 275, y: 496, hand: [413, 48] }, lose: { x: 269, y: 496, hand: [230, 100] } },
    raju: { img: pic('img/cast/raju.png'), size: 0.74, cell: 512,
      fly: { x: 253, y: 496, hand: [413, 41] }, pull: { x: 293, y: 496, hand: [332, 226] }, win: { x: 289, y: 496, hand: [412, 43] }, lose: { x: 283, y: 496, hand: [230, 100] } },
    bijli: { img: pic('img/cast/bijli.png'), size: 0.71, cell: 512,
      fly: { x: 264, y: 496, hand: [418, 36] }, pull: { x: 287, y: 496, hand: [335, 230] }, win: { x: 278, y: 496, hand: [415, 34] }, lose: { x: 280, y: 496, hand: [230, 100] } },
    kabir: { img: pic('img/cast/kabir.png'), size: 0.74, cell: 512,
      fly: { x: 272, y: 496, hand: [415, 34] }, pull: { x: 319, y: 496, hand: [351, 236] }, win: { x: 299, y: 496, hand: [415, 39] }, lose: { x: 294, y: 496, hand: [230, 100] } },
    tau: { img: pic('img/cast/tau.png'), size: 0.74, cell: 512, 
      fly: { x: 270, y: 487, hand: [437, 48] }, pull: { x: 288, y: 487, hand: [330, 240] }, win: { x: 308, y: 491, hand: [448, 48] }, lose: { x: 276, y: 491, hand: [230, 100] } }
  };
  const CELL = { fly: [0, 0], pull: [1, 0], win: [0, 1], lose: [1, 1] };
  const chhoti = pic('img/cast/chhoti.png');

  const LOOK = {
    golu:   { size: 0.8, head: 1.22, skin: '#C98452', hair: '#1D1418', top: '#FFD23A', top2: '#2486C4', stripes: true, legs: '#37528C', sleeve: 'short' },
    raju:   { size: 1, head: 1, skin: '#B56F41', hair: '#1D1418', top: '#D9A034', top2: '#D0347A', zig: true, arm: '#F1E8DC', legs: '#2E416B', sleeve: 'rolled' },
    sharma: { size: 0.98, head: 1.02, skin: '#D09464', hair: '#17131F', top: '#27325C', top2: '#C4283C', suit: true, specs: true, legs: '#2A2C44', sleeve: 'long' },
    bijli:  { size: 0.94, head: 1.04, skin: '#C58252', hair: '#1B1016', top: '#12A596', top2: '#FF7A2B', dupatta: true, braid: true, legs: '#F0E4CF', sleeve: 'short' },
    tau:    { size: 1, head: 1.05, skin: '#B8713F', hair: '#EFEAE0', top: '#E9D9B4', top2: '#7A4A2B', turban: true, tash: true, legs: '#E9D9B4', sleeve: 'long' },
    kabir:  { size: 1, head: 0.98, skin: '#A9683E', hair: '#120E14', top: '#20202E', top2: '#FFC22E', track: true, bandana: '#E5323E', legs: '#20202E', sleeve: 'long' }
  };

  const PW = 190, PH = 200, INK = '#2A0B2C';
  const store = {};
  function puppet(id, pose, t, aim) {                 // drawn small, facing right, then enlarged with hard pixels
    const L = LOOK[id], s = store[id] || (store[id] = {}), key = pose + Math.floor(t * 12);
    if (!s.cv) { s.cv = document.createElement('canvas'); s.cv.width = PW; s.cv.height = PH; s.g = s.cv.getContext('2d', { willReadFrequently: true }); }
    if (s.key === key && pose !== 'fly') return s;
    if (s.key === key) return s;
    s.key = key;
    const g = s.g; g.clearRect(0, 0, PW, PH);
    const bob = Math.sin(t * 3) * 1.2, cx = 84, shy = 112 + bob, leanX = pose === 'pull' ? -12 : pose === 'win' ? 2 : pose === 'lose' ? -3 : 0;
    const oval = (x, y, rx, ry, c, a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, 7); g.fill(); };
    const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); };
    const limb = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); };
    const arm = (sx, sy, hx, hy, bend) => {
      const mx = (sx + hx) / 2 + bend[0], my = (sy + hy) / 2 + bend[1], c = L.arm || L.top;
      const ex = mx + (hx - mx) * 0.55, ey = my + (hy - my) * 0.55;
      limb(INK, 18, [sx, sy], [mx, my], [hx, hy]); oval(hx, hy, 9.5, 9.5, INK);
      limb(L.skin, 13, [mx, my], [hx, hy]);
      if (L.sleeve === 'long') limb(c, 14, [sx, sy], [mx, my], [ex + (hx - ex) * 0.55, ey + (hy - ey) * 0.55]);
      else if (L.sleeve === 'rolled') limb(c, 14.5, [sx, sy], [mx, my]); else limb(c, 14.5, [sx, sy], [(sx + mx) / 2, (sy + my) / 2]);
      if (L.track) limb(L.top2, 2.5, [sx, sy - 2], [mx, my - 2], [ex, ey - 2]);
      oval(hx, hy, 7.5, 7.5, L.skin); g.fillStyle = 'rgba(42,11,44,.35)'; g.fillRect(hx - 4, hy + 1, 8, 1.5);
    };
    // where the hands go
    const sh1 = [cx + 23 + leanX, shy + 9], sh2 = [cx - 23 + leanX, shy + 9];
    let h1, h2, b1 = [4, 8], b2 = [-10, 8];
    if (pose === 'fly') { const a = Math.max(-1.35, Math.min(-0.5, aim)); h1 = [sh1[0] + Math.cos(a) * 60, sh1[1] + Math.sin(a) * 66]; h2 = [cx + 4, shy + 44]; b1 = [6, 6]; b2 = [-16, 6]; }
    if (pose === 'pull') { h1 = [cx + 34 + leanX, shy + 22 + Math.sin(t * 22) * 1.5]; h2 = [cx + 20 + leanX, shy + 34]; b1 = [12, 12]; b2 = [-14, 10]; }
    if (pose === 'win') { const w = Math.sin(t * 11) * 4; h1 = [cx + 48, shy - 58 + w]; h2 = [cx - 46, shy - 56 - w]; b1 = [10, 0]; b2 = [-10, 0]; }
    if (pose === 'lose') { h1 = [cx + 30, shy - 34]; h2 = [cx - 24, shy - 36]; b1 = [16, 8]; b2 = [-16, 8]; }
    // legs
    limb(INK, 27, [cx - 13, 168], [cx - 18, 204]); limb(INK, 27, [cx + 13, 168], [cx + 18, 204]);
    limb(L.legs, 22, [cx - 13, 168], [cx - 18, 204]); limb(L.legs, 22, [cx + 13, 168], [cx + 18, 204]);
    if (L.braid) { limb(INK, 13, [cx - 14, shy - 28], [cx - 30, shy + 6], [cx - 28 + Math.sin(t * 4) * 5, shy + 46]); limb(L.hair, 8, [cx - 14, shy - 28], [cx - 30, shy + 6], [cx - 28 + Math.sin(t * 4) * 5, shy + 46]); oval(cx - 28 + Math.sin(t * 4) * 5, shy + 48, 4, 5, L.top2); }
    if (pose !== 'lose') arm(sh2[0], sh2[1], h2[0], h2[1], b2);
    // body
    const T = [[cx - 27 + leanX, shy + 4], [cx - 14 + leanX, shy - 4], [cx + 14 + leanX, shy - 4], [cx + 28 + leanX, shy + 4], [cx + 27, 176], [cx - 27, 176]];
    g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); T.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.stroke();
    poly(L.top, ...T);
    g.save(); g.beginPath(); T.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
    if (L.stripes) for (let y = shy + 8; y < 176; y += 13) { g.fillStyle = L.top2; g.fillRect(cx - 45, y, 90, 6); }
    if (L.zig) { g.strokeStyle = L.top2; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(cx - 38 + i * 10, shy + 28 + (i % 2) * 8); g.stroke(); poly('#F1E8DC', [cx - 9 + leanX, shy - 5], [cx + 13 + leanX, shy - 5], [cx + 4 + leanX, shy + 11]); }
    if (L.suit) { poly('#F4EFE6', [cx - 6 + leanX, shy - 5], [cx + 17 + leanX, shy - 5], [cx + 9, shy + 36]); poly(L.top2, [cx + 5 + leanX, shy + 1], [cx + 11 + leanX, shy + 1], [cx + 12, shy + 26], [cx + 8, shy + 33], [cx + 5, shy + 26]); g.fillStyle = '#FFD23A'; g.fillRect(cx - 16, shy + 22, 8, 3); }
    if (L.dupatta) { limb(L.top2, 12, [cx + 20 + leanX, shy - 4], [cx - 8, shy + 24], [cx - 22, 178]); limb('#FFC22E', 2, [cx + 25 + leanX, shy], [cx - 3, shy + 28], [cx - 16, 178]); }
    if (L.turban) { poly(L.top2, [cx - 30, shy], [cx - 12, shy - 6], [cx - 8, 180], [cx - 30, 180]); poly(L.top2, [cx + 30, shy], [cx + 16, shy - 6], [cx + 18, 180], [cx + 30, 180]); }
    if (L.track) { g.fillStyle = L.top2; g.fillRect(cx + 4 + leanX * 0.5, shy - 4, 2.5, 80); oval(cx + 6 + leanX * 0.5, shy + 30, 7, 7, '#E9781C'); oval(cx + 6 + leanX * 0.5, shy + 30, 5, 5, '#FFD23A'); }
    g.fillStyle = 'rgba(42,11,44,.22)'; g.fillRect(cx - 45, shy - 8, 27, 90); g.fillStyle = 'rgba(255,214,120,.4)'; g.fillRect(cx + 21, shy - 8, 9, 90);
    g.restore();
    // head
    const R = 25 * L.head, up = pose === 'fly' ? -0.14 : pose === 'win' ? -0.24 : pose === 'pull' ? 0.06 : 0;
    const hx = cx + 4 + leanX * 1.5, hy = shy - 18 - R * 0.62 + (pose === 'lose' ? 2 : 0);
    limb(L.skin, 13, [cx + 1 + leanX, shy], [hx - 2, hy + R * 0.6]);
    g.save(); g.translate(hx, hy); g.rotate(up);
    const r = R / 25;
    g.scale(r, r);
    if (!L.turban) oval(-4, -5, 29, 28, INK);
    oval(1, 1, 26, 27, INK); if (!L.turban) oval(-4, -5, 26, 25, L.hair);
    oval(3, 3, 21.5, 22.5, L.skin); oval(-17, 5, 5, 6.5, L.skin); g.fillStyle = 'rgba(42,11,44,.3)'; g.fillRect(-18, 3, 3, 4);
    g.fillStyle = 'rgba(255,214,120,.45)'; g.beginPath(); g.ellipse(18, 4, 5, 15, 0, 0, 7); g.fill();
    // eyes, brows, mouth
    const eye = (x) => {
      if (pose === 'win') { g.strokeStyle = INK; g.lineWidth = 2.4; g.beginPath(); g.arc(x, 2, 4, 3.4, 6); g.stroke(); return; }
      const big = pose === 'lose' ? 1.35 : 1; oval(x, 0, 4.6 * big, 5.4 * big, '#FFFDF6'); oval(x + 1.3, pose === 'fly' ? -1.4 : 0.6, 2.4, 3, INK);
    };
    eye(3); eye(15);
    if (L.specs) { g.strokeStyle = INK; g.lineWidth = 2; for (const x of [3, 15]) { g.beginPath(); g.ellipse(x, 0.5, 6.3, 6.8, 0, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-3, 0); g.lineTo(-15, 1); g.stroke(); }
    const brow = L.turban ? '#EFEAE0' : L.hair, by = pose === 'lose' ? -12 : -9, tilt = pose === 'pull' ? 3 : pose === 'lose' ? -3 : 0;
    limb(brow, 2.8, [-2, by - tilt * 0.4], [7, by + tilt * 0.6]); limb(brow, 2.8, [12, by + tilt * 0.6], [19, by - tilt * 0.4]);
    limb('rgba(42,11,44,.45)', 1.8, [12, 3], [14, 8], [10.5, 9]);
    if (pose === 'fly') limb(INK, 2.2, [3, 15], [8, 17], [14, 14]);
    if (pose === 'pull') { g.fillStyle = INK; g.fillRect(0, 12, 17, 8); g.fillStyle = '#FFFDF6'; g.fillRect(1.5, 13.5, 14, 5); g.fillStyle = INK; for (let i = 0; i < 4; i++) g.fillRect(4 + i * 3.4, 13, 1, 6); }
    if (pose === 'win') { g.fillStyle = INK; g.beginPath(); g.ellipse(8, 14, 10, 8, 0, -0.1, 3.3); g.lineTo(-2, 11); g.fill(); g.fillStyle = '#FFFDF6'; g.fillRect(0, 12, 15, 3); oval(8, 19.5, 5, 2.4, '#E5526A'); }
    if (pose === 'lose') { oval(9, 16, 6, 7.5, INK); oval(9, 19, 3.6, 3, '#E5526A'); }
    // hair and hats
    if (id === 'golu') { poly(L.hair, [-24, -6], [-20, -24], [-4, -31], [14, -28], [24, -14], [19, -9], [14, -16], [9, -9], [3, -16], [-3, -8], [-9, -15], [-14, -4], [-19, 2]); g.fillStyle = '#FFFDF6'; if (pose === 'win') { g.fillStyle = INK; g.fillRect(6, 12, 3, 3); } oval(-2, 10, 3, 2, 'rgba(229,82,82,.45)'); oval(19, 9, 2.4, 2, 'rgba(229,82,82,.45)'); }
    if (id === 'raju') { poly(L.hair, [-25, 2], [-28, -10], [-20, -16], [-22, -27], [-9, -26], [-4, -34], [5, -27], [17, -31], [17, -22], [25, -16], [19, -10], [10, -16], [-2, -14], [-11, -10], [-14, 2], [-20, 8]); g.fillStyle = 'rgba(42,11,44,.18)'; g.fillRect(-2, 11, 20, 2); }
    if (id === 'sharma') { poly(L.hair, [-25, 6], [-27, -12], [-16, -28], [6, -31], [22, -23], [23, -11], [15, -15], [-3, -19], [-12, -10], [-14, 3], [-20, 9]); limb('#4B4B6B', 1.6, [-8, -26], [8, -27], [16, -22]); }
    if (id === 'bijli') { poly(L.hair, [-24, 6], [-26, -14], [-12, -29], [8, -30], [22, -20], [22, -11], [10, -19], [-4, -17], [-13, -6], [-14, 4]); limb(INK, 9, [-17, -21], [1, -27], [19, -21]); limb('#FFC22E', 5.5, [-17, -21], [1, -27], [19, -21]); oval(3, -26, 6.5, 5, INK); oval(15, -23, 5.5, 5, INK); oval(3, -26, 4.4, 3.2, '#7FE3FF'); oval(15, -23, 3.6, 3.2, '#7FE3FF'); oval(-17, 13, 2.2, 3.4, '#FFD23A'); }
    if (id === 'kabir') { poly(L.hair, [-22, -10], [-18, -30], [0, -38], [18, -35], [27, -24], [20, -14], [0, -18]); limb(INK, 10, [-23, -9], [-2, -15], [22, -11]); limb(L.bandana, 6.5, [-23, -9], [-2, -15], [22, -11]); poly(L.bandana, [-23, -9], [-38, -4 + Math.sin(t * 6) * 3], [-35, 4 + Math.sin(t * 6) * 3], [-22, -4]); g.fillStyle = 'rgba(18,14,20,.3)'; g.fillRect(-1, 20, 16, 4); }
    if (L.turban) { oval(-3, -18, 28, 17, INK); oval(-3, -18, 25, 14, '#FF8A1E'); limb('#FFF3DC', 5, [-24, -12], [0, -27], [20, -20]); limb('#FFF3DC', 5, [-22, -20], [0, -14], [23, -15]); }
    if (L.tash) { poly(INK, [-3, 9], [9, 6], [24, 8], [27, 3], [26, 13], [16, 17], [8, 13], [-1, 17], [-7, 12]); poly('#FFFDF6', [-1, 10], [9, 8], [23, 10], [25, 7], [24, 12], [16, 15], [8, 11], [0, 15], [-5, 12]); }
    g.restore();
    if (pose === 'lose') arm(sh2[0], sh2[1], h2[0], h2[1], b2);
    arm(sh1[0], sh1[1], h1[0], h1[1], b1);
    // hard pixel edge
    const d = g.getImageData(0, 0, PW, PH), a = d.data; for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0; g.putImageData(d, 0, 0);
    s.hand = h1; s.cx = cx; s.face = [hx - R * 1.45, hy - R * 1.55, R * 2.9];
    return s;
  }

  /* o: x, y = feet; flip = face left; t = seconds; aim = angle of the string; k = extra scale; pop = squash 0..1 */
  function draw(g, id, pose, o) {
    const sh = SHEETS[id], ready = sh && sh.img.complete && sh.img.naturalWidth, dir = o.flip ? -1 : 1, k = o.k || 1, pop = o.pop || 0;
    g.save(); g.translate(o.x, o.y); g.scale(dir * (1 + pop * 0.06), 1 - pop * 0.06); g.rotate((o.lean || 0));
    let hand;
    if (ready) {
      const p = sh[pose], [cx, cy] = CELL[pose], z = sh.size * k, breathe = 1 + Math.sin(o.t * 3) * 0.006;
      g.scale(1, breathe);
      g.drawImage(sh.img, cx * sh.cell, cy * sh.cell, sh.cell, sh.cell - 1, -p.x * z, -p.y * z, sh.cell * z, (sh.cell - 1) * z);
      hand = [(p.hand[0] - p.x) * z, (p.hand[1] - p.y) * z];
    } else {
      const s = puppet(id, pose, o.t, o.aim === undefined ? -0.95 : o.aim), z = 1.95 * LOOK[id].size * k;
      g.imageSmoothingEnabled = false; g.drawImage(s.cv, -s.cx * z, -PH * z, PW * z, PH * z); g.imageSmoothingEnabled = true;
      hand = [(s.hand[0] - s.cx) * z, (s.hand[1] - PH) * z];
    }
    g.restore();
    return { x: o.x + dir * hand[0], y: o.y + hand[1] };
  }

  /* Head and shoulders for cards. */
  function face(cv, id, pose, t) {
    const g = cv.getContext('2d'), W = cv.width; g.clearRect(0, 0, W, W);
    if (id === 'chhoti') { if (chhoti.complete && chhoti.naturalWidth) g.drawImage(chhoti, 20, 0, 165, 165, 0, 0, W, W); return; }
    const sh = SHEETS[id];
    if (sh && sh.img.complete && sh.img.naturalWidth) { const [cx, cy] = CELL[pose], p = sh[pose], w = 300, dx = { fly: 40, pull: 50, win: 60, lose: 90 }[pose]; g.drawImage(sh.img, cx * 512 + dx, cy * 512 + (pose === 'win' ? 50 : 10), w, w, 0, 0, W, W); return; }
    const s = puppet(id, pose, t || 0, -0.5), f = s.face; g.imageSmoothingEnabled = false; g.drawImage(s.cv, f[0], f[1], f[2], f[2], 0, 0, W, W);
  }
  window.Art = { draw, face, chhoti, painted: (id) => !!SHEETS[id] };
})();
