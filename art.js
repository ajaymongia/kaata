/* Kai Po Che! people. Each character is a painted sheet of four poses (img/cast/<id>.png). draw() returns where the fist is.
   Pictures are only fetched when asked for with want(), so the first screen does not wait for the rest. */
(function () {
  const pic = (src) => { const i = new Image(); i.dataset.src = src; return i; };
  function want(i) {                                              // promise: settled when the picture can be drawn, or has failed three times
    if (!i.asked) i.asked = new Promise((done) => {
      let tries = 3; const end = () => { i.done = true; done(); };
      i.onload = () => i.decode().then(end, end);
      i.onerror = () => (--tries ? setTimeout(() => (i.src = i.dataset.src + '?again=' + tries), 500) : end());
      i.src = i.dataset.src;
    });
    return i.asked;
  }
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

  /* o: x, y = feet; flip = face left; t = seconds; aim = angle of the string; k = extra scale; pop = squash 0..1 */
  function draw(g, id, pose, o) {
    const sh = SHEETS[id], dir = o.flip ? -1 : 1, k = o.k || 1, pop = o.pop || 0, p = sh[pose], [cx, cy] = CELL[pose], z = sh.size * k;
    g.save(); g.translate(o.x, o.y); g.scale(dir * (1 + pop * 0.06), 1 - pop * 0.06); g.rotate((o.lean || 0));
    g.scale(1, 1 + Math.sin(o.t * 3) * 0.006); want(sh.img);
    if (sh.img.naturalWidth) g.drawImage(sh.img, cx * sh.cell, cy * sh.cell, sh.cell, sh.cell - 1, -p.x * z, -p.y * z, sh.cell * z, (sh.cell - 1) * z);
    const hand = [(p.hand[0] - p.x) * z, (p.hand[1] - p.y) * z];
    g.restore();
    return { x: o.x + dir * hand[0], y: o.y + hand[1] };
  }

  /* Head and shoulders for cards. */
  function face(cv, id, pose, t) {
    const g = cv.getContext('2d'), W = cv.width, img = id === 'chhoti' ? chhoti : SHEETS[id].img, token = (cv.face = {}); g.clearRect(0, 0, W, W);
    if (!img.done) { want(img).then(() => { if (cv.face === token && img.naturalWidth) face(cv, id, pose); }); return; }
    if (!img.naturalWidth) return;
    if (id === 'chhoti') { g.drawImage(img, 20, 0, 165, 165, 0, 0, W, W); return; }
    const [cx, cy] = CELL[pose], w = 300, dx = { fly: 40, pull: 50, win: 60, lose: 90 }[pose];
    g.drawImage(img, cx * 512 + dx, cy * 512 + (pose === 'win' ? 50 : 10), w, w, 0, 0, W, W);
  }
  window.Art = { draw, face, pic, want, chhoti, sheet: (id) => SHEETS[id].img };
})();
