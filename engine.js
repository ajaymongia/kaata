/* Kai Po Che! rules of the kite fight. No drawing or sound in here, so it can be tested on its own.
   World is 1280 x 720. Your string must cross the other string before a move can cut it.
   Kheench (fast pull) stops a Gota. Gota (dive) breaks a Dheel. Dheel (loose string) blocks a Kheench. */
(function (root) {
  const RULES = {
    winCuts: 5, matchSeconds: 90, celebrate: 4.4,
    kheench: 8, third: 1.6,                      // damage, and how much harder every third hit in a row is
    gota: 23, wind: 0.42, dash: 0.3, reach: 520, // dive: damage, seconds of wind-up, seconds of flight, longest jump
    stuck: 0.75, counter: 1.6,                   // how long a blocked puller is stuck, bonus for answering a block
    itemEvery: 9,
    bounds: { left: 90, right: 1190, top: 96, bottom: 350 }
  };
  const HANDS = { p: { x: 337, y: 300 }, r: { x: 943, y: 300 } };
  const HOME = { p: { x: 440, y: 170 }, r: { x: 840, y: 180 } };
  const PLAIN = { pull: 1, hit: 1, hold: 1, quick: 0.42 };
  const ITEMS = ['laddoo', 'manjha', 'mirchi'];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const other = (s) => (s === 'p' ? 'r' : 'p');

  function newKite(side, old) {
    const hand = old.hand;
    return { side, hand, x: hand.x, y: hand.y, vx: 0, vy: 0, T: 0.45, hp: 100, rise: 0, alive: true, trait: old.trait, power: old.power, charge: old.charge,
      cd: 0, act: '', actT: 0, guard: false, stun: 0, tell: '', combo: 0, comboT: 0, open: 0, sharp: 0, on: 0, big: false, burst: 0, burstT: 0 };
  }
  const newAI = (rng, t) => ({ rest: t, wander: rng() * 6, plan: '', t: 0, left: 0, guard: 0, took: 0, answer: -1, power: 0.8, want: false });

  /* opts: you, rival = { t: traits, power: id }; two = second player controls r; skill = -1 easy .. 2 hard;
     wind = { base, gust, every }; cuts, seconds; endless = go on until you are cut; puppet = function that plays r (the lesson) */
  function createMatch(opts, rng) {
    const o = opts || {}, R = rng || Math.random;
    const seat = (side, who) => newKite(side, { hand: { ...HANDS[side] }, trait: { ...PLAIN, ...(who && who.t) }, power: who && who.power, charge: 0 });
    return {
      rng: R, two: !!o.two, skill: o.skill || 0, cuts: o.cuts || RULES.winCuts, endless: !!o.endless, puppet: o.puppet || null,
      p: seat('p', o.you), r: seat('r', o.rival),
      score: { p: 0, r: 0 }, time: o.seconds || RULES.matchSeconds, last: false,
      phase: 'fight', wait: 0, winner: null, cutBy: null, pech: null, pechTime: 0, clock: 0, item: null, itemT: 6, loose: null,
      wind: { base: 0, gust: 0, every: 10, ...o.wind }, gust: { t: 6, on: 0, dir: 1, warned: false },
      ai: newAI(R, 1.6), events: [], recent: []
    };
  }

  /* The string is a gentle curve: tight strings are straight, loose ones sag. */
  function stringPoints(k, n) {
    const h = k.hand || HANDS[k.side], sag = 10 + (1 - k.T) * 84, pts = [], mx = (h.x + k.x) / 2, my = (h.y + k.y) / 2 + sag;
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push({ x: u * u * h.x + 2 * u * t * mx + t * t * k.x, y: u * u * h.y + 2 * u * t * my + t * t * k.y }); }
    return pts;
  }
  function crossing(a, b) {
    const A = stringPoints(a, 14), B = stringPoints(b, 14);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) {
      const p = A[i], q = A[i + 1], r = B[j], s = B[j + 1], d = (q.x - p.x) * (s.y - r.y) - (q.y - p.y) * (s.x - r.x);
      if (Math.abs(d) < 1e-6) continue;
      const t = ((r.x - p.x) * (s.y - r.y) - (r.y - p.y) * (s.x - r.x)) / d, u = ((r.x - p.x) * (q.y - p.y) - (r.y - p.y) * (q.x - p.x)) / d;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) };
    }
    return null;
  }

  const lit = (k, id) => k.power === id && k.on > 0;
  const guarding = (k) => k.guard || lit(k, 'physics');
  const level = (m) => clamp(m.skill + (m.endless ? 0 : m.score.p - m.score.r * 0.6), -1, 4);
  const force = (m, k) => k.trait.hit * (k.sharp > 0 ? 1.5 : 1) * (k.big ? 2.2 : 1) * (k.open > 0 ? RULES.counter : 1) * (k.side === 'r' && !m.two ? (0.74 + level(m) * 0.07) * (m.score.p + m.score.r === 0 ? 0.75 : 1) : 1);
  function gain(m, k, n) { const was = k.charge; k.charge = Math.min(1, k.charge + n); if (was < 1 && k.charge >= 1) m.events.push({ type: 'ready', side: k.side }); }
  function hurt(k, n) { k.hp -= n * k.trait.hold * (lit(k, 'manjha') ? 0.55 : 1); }

  function moveKite(m, k, ax, ay, dt) {
    if (k.rise < 1) {                              // a fresh kite climbs from the hand
      k.rise = Math.min(1, k.rise + dt / 1.1);
      const e = 1 - Math.pow(1 - k.rise, 3), h = k.hand, o = HOME[k.side];
      k.x = h.x + (o.x - h.x) * e; k.y = h.y + (o.y - h.y) * e; k.vx = k.vy = 0; return;
    }
    const B = RULES.bounds, power = 1500 * k.trait.pull * (k.guard ? 0.45 : k.act ? 0.2 : 1);
    const blow = m.wind.base + (m.gust.on > 0 ? m.wind.gust * Math.sin((m.gust.on / 1.6) * Math.PI) * m.gust.dir : 0);
    if (k.act !== 'dash') {
      k.vx += (ax * power + Math.sin(m.clock * 0.7 + (k.side === 'p' ? 0 : 2)) * 45 + blow) * dt; k.vy += (ay * power * 0.85 + Math.sin(m.clock * 1.3 + (k.side === 'p' ? 1 : 4)) * 40 + (k.guard ? 60 : 0)) * dt;
      const drag = Math.exp(-3.4 * dt); k.vx *= drag; k.vy *= drag;
    }
    k.x += k.vx * dt; k.y += k.vy * dt;
    if (k.x < B.left || k.x > B.right) { k.x = clamp(k.x, B.left, B.right); k.vx *= -0.2; }
    if (k.y < B.top || k.y > B.bottom) { k.y = clamp(k.y, B.top, B.bottom); k.vy *= -0.2; }
  }
  const free = (k) => k.cd <= 0 && k.stun <= 0 && !k.act && k.rise >= 1;

  function land(m, k, foe, n, kind) {              // a move that got through
    const beat = foe.act === 'wind', dir = k.side === 'p' ? 1 : -1; let dmg = n * force(m, k) * (beat ? 1.5 : 1);
    k.combo = k.comboT > 0 ? k.combo + 1 : 1; k.comboT = 1.5;
    const third = kind === 'kheench' && k.combo % 3 === 0; if (third) dmg *= RULES.third;
    if (beat) { foe.act = ''; foe.stun = 0.6; }
    if (third || kind === 'gota') { foe.vx += dir * 260; foe.vy -= 90; }
    hurt(foe, dmg); m.events.push({ type: 'hit', side: k.side, at: m.pech, kind, big: k.big || kind === 'gota', beat, combo: k.combo, answer: k.open > 0 });
    k.big = false; k.open = 0; gain(m, k, kind === 'gota' ? 0.2 : 0.1); gain(m, foe, 0.06);
  }
  function kheench(m, k, foe) {
    if (!free(k)) return;
    const fast = lit(k, 'bijli'); k.cd = fast ? 0.16 : k.trait.quick; k.T = 1; k.guard = false; k.tell = '';
    if (!m.pech) { k.vy -= 110; m.events.push({ type: 'air', side: k.side }); return; }
    if (guarding(foe) && !k.big) {
      k.stun = foe.guard ? RULES.stuck : 0.35; k.combo = 0; foe.open = 1.4; gain(m, foe, 0.14); hurt(foe, 0.6);
      m.events.push({ type: 'block', side: foe.side, at: m.pech }); return;
    }
    land(m, k, foe, RULES.kheench * (fast ? 0.75 : 1), 'kheench');
  }
  function gota(m, k) { if (!free(k)) return; k.act = 'wind'; k.actT = RULES.wind + (k.side === 'r' && !m.two ? 0.16 - level(m) * 0.03 : 0); k.guard = false; k.tell = ''; m.events.push({ type: 'wind', side: k.side }); }
  function runGota(m, k, foe, dt) {
    if (!k.act) return; k.actT -= dt;
    if (k.act === 'wind') {
      if (k.actT > 0) return;
      const d = k.side === 'p' ? 1 : -1, tx = foe.x + d * 105, ty = foe.y + 50, L = Math.hypot(tx - k.x, ty - k.y) || 1, s = Math.min(L, RULES.reach) / RULES.dash / L;
      k.act = 'dash'; k.actT = RULES.dash; k.vx = (tx - k.x) * s; k.vy = (ty - k.y) * s; k.T = 0.9; m.events.push({ type: 'dive', side: k.side }); return;
    }
    if (m.pech && k.actT < RULES.dash - 0.1 && foe.rise >= 1) {
      k.act = ''; k.vx *= 0.25; k.vy *= 0.25; k.cd = 0.45;
      if (lit(foe, 'physics')) { k.stun = RULES.stuck; m.events.push({ type: 'block', side: foe.side, at: m.pech }); return; }
      const broke = foe.guard; if (broke) { foe.guard = false; foe.stun = 0.7; }
      land(m, k, foe, RULES.gota * (broke ? 1.25 : 1), 'gota'); if (broke) m.events.push({ type: 'break', side: k.side, at: m.pech });
    } else if (k.actT <= 0) { k.act = ''; k.stun = 0.45; k.vx *= 0.3; k.vy *= 0.3; k.combo = 0; m.events.push({ type: 'miss', side: k.side }); }
  }

  const LASTS = { rona: 3, dum: 0.1, physics: 3.5, bijli: 4, manjha: 5, daon: 1.2 };
  function usePower(m, k, foe) {
    if (k.charge < 1 || !k.power || k.rise < 1 || k.stun > 0) return;
    if (k.power === 'daon' && !m.pech) { m.events.push({ type: 'far', side: k.side }); return; }     // needs crossed strings, so it is not wasted
    k.charge = 0; k.on = LASTS[k.power];
    if (k.power === 'rona') { foe.stun = 3; foe.act = ''; foe.guard = false; }
    if (k.power === 'dum') k.big = true;
    if (k.power === 'manjha') k.hp = Math.min(100, k.hp + 25);
    if (k.power === 'daon') { k.burst = 3; k.burstT = 0.25; }
    m.events.push({ type: 'power', side: k.side, id: k.power });
  }

  /* The computer. It shows what it will do (tell) before it does it, so you can answer. */
  function rival(m, dt) {
    const ai = m.ai, r = m.r, p = m.p, lv = level(m), out = { ax: 0, ay: 0, kheench: false, dheel: false, gota: false, power: false };
    ai.wander += dt; ai.rest -= dt;
    let tx = 850 + Math.sin(ai.wander * 1.1) * 120, ty = 190 + Math.sin(ai.wander * 1.7) * 60;
    if (ai.rest <= 0) { tx = clamp(p.x - 125, 130, 900); ty = clamp(p.y + Math.sin(ai.wander) * 30, 120, 290); }
    if (m.item && ai.want) { tx = m.item.x; ty = m.item.y; }
    out.ax = clamp((tx - r.x) / 90, -1, 1) * (0.72 + lv * 0.05); out.ay = clamp((ty - r.y) / 70, -1, 1) * 0.75;
    for (const e of m.recent) {                    // reactions to what just happened
      if (e.type === 'hit' && e.side === 'p') { ai.took++; if (ai.guard <= 0 && ai.took >= 2 && m.rng() < 0.3 + lv * 0.09) { ai.guard = 0.75 + m.rng() * 0.6; ai.plan = ''; ai.took = 0; } }
      if (e.type === 'wind' && e.side === 'p' && m.rng() < 0.16 + lv * 0.12) ai.answer = 0.2 + m.rng() * 0.12;
      if (e.type === 'block' && e.side === 'r') { ai.guard = 0; ai.plan = 'kheench'; ai.left = 2; ai.t = 0.22; }
    }
    if (ai.answer >= 0 && (ai.answer -= dt) < 0) { out.kheench = true; ai.guard = 0; }
    if (ai.guard > 0) { ai.guard -= dt; out.dheel = true; r.tell = ''; return out; }
    if (r.charge >= 1 && m.pech && (ai.power -= dt) <= 0) { out.power = true; ai.power = 0.6 + m.rng() * 1.4; }
    if (r.stun > 0 || r.act) { r.tell = ''; ai.plan = ''; return out; }
    if (ai.plan) {
      ai.t -= dt; r.tell = ai.plan;
      if (ai.t <= 0) {
        out[ai.plan] = true; ai.left--; r.tell = '';
        if (ai.left > 0) ai.t = lit(r, 'bijli') ? 0.2 : Math.max(0.42, r.trait.quick + 0.06); else { ai.plan = ''; ai.t = Math.max(0.35, 1.05 - lv * 0.14) * (0.7 + m.rng() * 0.6); }
      }
    } else if (ai.rest <= 0 && (m.pech || Math.abs(p.x - r.x) < 330)) {
      ai.t -= dt;
      if (ai.t <= 0) {
        const dive = p.guard ? 0.5 + lv * 0.1 : m.pech ? 0.24 : 0.75;
        if (m.rng() < dive) { ai.plan = 'gota'; ai.left = 1; ai.t = 0.12; }
        else if (m.pech) { ai.plan = 'kheench'; ai.left = 1 + Math.floor(m.rng() * (1.6 + lv * 0.45)); ai.t = Math.max(0.3, 0.6 - lv * 0.07); }
        else ai.t = 0.3;
      }
    }
    return out;
  }

  function things(m, dt) {                         // prizes that float down through the sky
    if (!m.item) { if ((m.itemT -= dt) <= 0 && !m.puppet) { m.item = { id: ITEMS[Math.floor(m.rng() * 3)], x: 430 + m.rng() * 420, y: 70, t: 0 }; m.ai.want = m.rng() < 0.35 + level(m) * 0.08; m.events.push({ type: 'item', id: m.item.id }); } return; }
    const it = m.item; it.t += dt; it.y += 30 * dt; it.x += Math.sin(it.t * 1.8) * 30 * dt;
    for (const k of [m.p, m.r]) if (k.rise >= 1 && Math.hypot(k.x - it.x, k.y - it.y) < 66) {
      if (it.id === 'laddoo') k.hp = Math.min(100, k.hp + 25); if (it.id === 'manjha') k.sharp = 7; if (it.id === 'mirchi') gain(m, k, 0.5);
      m.events.push({ type: 'got', side: k.side, id: it.id, at: { x: it.x, y: it.y } }); m.item = null; break;
    }
    if (m.item && it.y > 365) m.item = null;
    if (!m.item) { m.itemT = RULES.itemEvery * (0.75 + m.rng() * 0.5); m.ai.want = false; }
  }

  function cut(m, loser) {
    const win = other(loser), k = m[loser];
    m.score[win]++; k.alive = false; m.cutBy = win; m.item = null; m.itemT = 5;
    m.loose = { side: loser, x: k.x, y: k.y, vx: k.x > 900 ? -230 : k.x < 380 ? 230 : win === 'p' ? 230 : -200, vy: -60, t: 0 };
    m.events.push({ type: 'cut', side: win, at: m.pech }); m.pech = null; m.phase = 'cut'; m.wait = RULES.celebrate;
    for (const s of ['p', 'r']) { m[s].act = m[s].tell = ''; m[s].guard = false; m[s].stun = 0; }
    if (m.endless ? win === 'r' : m.score[win] >= m.cuts || m.last) m.winner = win;
  }
  function finish(m, side) { m.winner = side; m.phase = 'over'; m.events.push({ type: 'over', side }); }
  function endCheck(m) {
    if (m.time > 0 || m.last || m.endless || m.puppet) return;
    m.time = 0;
    if (m.score.p === m.score.r) { m.last = true; m.events.push({ type: 'last' }); } else finish(m, m.score.p > m.score.r ? 'p' : 'r');
  }
  function blow(m, dt) {
    const g = m.gust; if (!m.wind.gust || m.puppet) return;
    if (g.on > 0) { g.on -= dt; return; }
    g.t -= dt;
    if (g.t < 1.1 && !g.warned) { g.warned = true; g.dir = m.rng() < 0.5 ? -1 : 1; m.events.push({ type: 'warn', dir: g.dir }); }
    if (g.t <= 0) { g.on = 1.6; g.warned = false; g.t = m.wind.every * (0.8 + m.rng() * 0.4); m.events.push({ type: 'gust', dir: g.dir }); }
  }

  const NONE = { ax: 0, ay: 0, kheench: false, dheel: false, gota: false, power: false };
  /* input: ax, ay -1..1; dheel true while held; kheench, gota, power true on the frame they are pressed. The caller empties m.events after reading. */
  function step(m, input, dt, input2) { tick(m, input, dt, input2); m.recent = m.events.slice(); }
  function tick(m, input, dt, input2) {
    m.clock += dt;
    if (m.phase === 'over') return;
    if (m.phase === 'cut') {                       // the cut kite drifts away: fly into it and it is yours
      const w = m[m.cutBy], o = HOME[w.side], human = w.side === 'p' || m.two, q = w.side === 'p' ? input : input2 || NONE, L = m.loose;
      m.gust.on = Math.max(0, m.gust.on - dt); m.wait -= dt;
      if (human && L && m.wait > 0.3) moveKite(m, w, q.ax, q.ay, dt); else moveKite(m, w, clamp((o.x - w.x) / 120, -1, 1), clamp((o.y - w.y) / 120, -1, 1), dt);
      if (L) {
        L.t += dt; L.vy += 46 * dt; L.vx *= Math.exp(-0.75 * dt); L.x = clamp(L.x + L.vx * dt, 60, 1220); L.y += L.vy * dt;
        if (human && L.t > 1 && Math.hypot(w.x - L.x, w.y - L.y) < 84) { m.events.push({ type: 'loot', side: w.side, at: { x: L.x, y: L.y } }); gain(m, w, 0.35); m.loose = null; m.wait = Math.max(m.wait, 1.1); }
      }
      if (m.wait <= 0) {
        if (m.winner) return finish(m, m.winner);
        const hp = m.p.hp; m.p = newKite('p', m.p); m.r = newKite('r', m.r); if (m.endless) m.p.hp = Math.min(100, hp + 30);
        m.phase = 'fight'; m.pechTime = 0; m.loose = null; m.ai = newAI(m.rng, 1.2); m.events.push({ type: 'launch' });
      }
      return;
    }
    if (!m.endless && !m.puppet) m.time -= dt;
    blow(m, dt); things(m, dt);
    const p = m.p, r = m.r; let a = input, b = m.puppet ? m.puppet(m, dt) : m.two ? input2 || NONE : rival(m, dt);
    for (const [k, q] of [[p, a], [r, b]]) {
      for (const f of ['cd', 'on', 'stun', 'comboT', 'open', 'sharp']) k[f] = Math.max(0, k[f] - dt);
      if (!k.comboT) k.combo = 0;
      k.guard = !!q.dheel && !k.act && k.stun <= 0 && k.rise >= 1;
      k.T += ((k.guard ? 0 : 0.5) - k.T) * Math.min(1, dt * (k.guard ? 12 : 5));
    }
    const was = !!m.pech, rest = (k, q) => (k.stun > 0 ? NONE : q); a = rest(p, a); b = rest(r, b);
    moveKite(m, p, a.ax, a.ay, dt); moveKite(m, r, b.ax, b.ay, dt);
    m.pech = p.rise >= 1 && r.rise >= 1 ? crossing(p, r) : null;
    if (m.pech && !was) m.events.push({ type: 'pech', at: m.pech });
    if (a.power) usePower(m, p, r); if (b.power) usePower(m, r, p);
    if (a.kheench) kheench(m, p, r); if (b.kheench) kheench(m, r, p);
    if (a.gota) gota(m, p); if (b.gota) gota(m, r);
    runGota(m, p, r, dt); runGota(m, r, p, dt);
    for (const [k, foe] of [[p, r], [r, p]]) if (k.burst > 0 && (k.burstT -= dt) <= 0) { k.burst--; k.burstT = 0.26; hurt(foe, 11 * (k.side === 'r' && !m.two ? 0.85 : 1)); m.events.push({ type: 'hit', side: k.side, at: m.pech || foe, kind: 'daon', big: true, combo: 3 - k.burst }); }
    if (m.pech) { m.pechTime += dt; if (!r.guard) hurt(r, 1.2 * dt); if (!p.guard) hurt(p, 1.2 * dt); }
    else for (const k of [p, r]) k.hp = Math.min(100, k.hp + 2.5 * dt);
    if (r.hp <= 0) cut(m, 'r'); else if (p.hp <= 0) cut(m, 'p'); else endCheck(m);
  }

  const api = { RULES, HANDS, HOME, ITEMS, createMatch, step, stringPoints, clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Kaata = api;
})(typeof self !== 'undefined' ? self : this);
