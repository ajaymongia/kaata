/* Kai Po Che! drawing, controls, screens and the story. Rules are in engine.js, words and numbers in data.js. */
{
  const K = window.Kaata, D = window.Data, $ = (id) => document.getElementById(id), body = document.body;
  const { CAST, ORDER, CITIES, PLACES, RIVALS, STORY } = D;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const cv = $('sky'), g = cv.getContext('2d'), stage = $('stage');
  const { want } = Art, pic = (n) => Art.pic('img/' + n);
  const KITE = {}, BG = {};
  for (const id of [...ORDER, 'gold']) KITE[id] = pic(`kite-${id}.png`);
  for (const c of PLACES) BG[c] = pic(`city-${c}.jpg`);
  const NAME = pic('name.png');
  const pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = K.clamp;
  const SIDES = ['p', 'r'], FEET = { p: { x: 212, y: 630 }, r: { x: 1052, y: 630 } };

  /* ---------- saved things ---------- */
  const save = { won: 0, played: 0, stop: 0, hero: '', golden: false, kite: 'own', cuts: 5, skill: 0, sky: 'auto', music: true, lesson: false, best: 0, loot: {} };
  try { Object.assign(save, JSON.parse(localStorage.getItem('kaata-2') || '{}')); } catch (e) {}
  const keep = () => { try { localStorage.setItem('kaata-2', JSON.stringify(save)); } catch (e) {} };

  let m = null, screen = 'menu', scale = 1, last = 0, acc = 0, stop = 0, shake = 0, time = 0, tipT = 0, back = 'menu', lesson = null, order = [], fresh = null, told = 0;
  let party = false, bits = [], talk = {}, yells = [], yellT = 2, passing = null, flash = 0, vsT = 0, bannerT = 0, warnT = 0;
  const set = { mode: 'solo', you: 'raju', foe: 'sharma', city: 'dilli', stop: 0 };        // what is being played
  let view = { city: 'ahmedabad', dark: 0, want: 0, old: null, fade: 0 };
  const act = { p: { pose: 'fly', t: 0, pop: 0 }, r: { pose: 'fly', t: 0, pop: 0 } };
  const keys = new Set(), drag = { on: false, x: 0, y: 0 };
  let press = { p: {}, r: {} }, held = { p: false, r: false }, pops = [], trail = [];
  const who = (side) => (side === 'p' ? set.you : set.foe);

  /* ---------- screens ---------- */
  function show(s, focus) {
    screen = s; body.dataset.screen = s; body.classList.toggle('fin', party && s === 'over');
    Sound.hush(s === 'pause'); if (s !== 'play') Sound.rub(0);
    if (focus) $(focus).focus({ preventScroll: true }); else document.activeElement?.blur?.();
  }
  function place(city, dark, quiet) {
    want(BG[city]); if (view.city !== city) { view.old = view.city; view.fade = 1; view.city = city; }
    view.want = save.sky === 'auto' ? dark : { din: 0, shaam: 0.5, raat: 1 }[save.sky];
    if (!quiet) Sound.theme(CITIES[city].music);
  }
  function menu() {
    m = null; lesson = null; body.classList.remove('duo', 'lesson'); clearShouts();
    const n = save.stop; $('storyLine').textContent = n && n < 5 ? `Dadaji ki Sunehri Patang, muqabla ${n + 1} se aage` : STORY.title;
    const loot = Object.values(save.loot).reduce((a, b) => a + b, 0); $('rajaLine').textContent = save.best ? `Record: ${save.best} patang` : 'Ek patang, kitne rival?'; $('goSet').textContent = loot ? `Settings (${loot} patang looti)` : 'Settings';
    set.you = save.hero || 'raju'; const here = ORDER.filter((x) => x !== set.you && Art.sheet(x).done && KITE[x].done); set.foe = here.length ? pick(here) : set.foe !== set.you ? set.foe : pick(ORDER.filter((x) => x !== set.you));
    show('menu', 'goStory');
  }

  /* the opening: who made it. Plays by itself once the pictures are here; any click or key skips it */
  let cues = [], fetched = false;
  const needed = () => ['p', 'r'].flatMap((s) => [Art.sheet(who(s)), kiteOf(s)]);        // what has to be here before two players can be shown
  function fetchRest() {                                          // everything else, while the opening plays
    if (fetched) return; fetched = true;
    Promise.all([...ORDER.map((id) => Art.sheet(id)), ...Object.values(KITE)].map(want)).then(() => { for (const i of [...Object.values(BG), Art.chhoti]) want(i); Sound.rest(); });
  }
  function intro() {
    Sound.start(); $('intro').classList.remove('run'); cues = []; show('intro'); if (save.sky === 'auto') view.dark = 0.95;                       // night turns into day behind the names
    const ready = [...$('intro').querySelectorAll('img')].map((i) => i.decode()); for (const i of [BG[view.city], ...needed(), KITE.gold, NAME]) ready.push(want(i));
    ready.push(Sound.ready()); if (document.fonts) ready.push(document.fonts.load("26px 'Yatra One'"));
    Promise.race([Promise.allSettled(ready), new Promise((r) => setTimeout(r, 20000))]).then(() => {
      body.classList.add('ready'); fetchRest(); if (screen !== 'intro') return;
      $('intro').classList.add('run'); Sound.opening(1.72); if (!calm.matches) cues.push(setTimeout(() => { shake = 18; flash = 0.6; confetti(); }, 1760)); cues.push(setTimeout(leave, 3150));
    });
  }
  function leave() {
    if (screen !== 'intro') return;
    Sound.openingOver(); cues.forEach(clearTimeout); const from = $('intro').querySelector('.logo').getBoundingClientRect(), landed = cues.length && (document.getAnimations().find((a) => a.animationName === 'slam-in')?.playState !== 'running');
    menu(); if (calm.matches) return;
    const logo = $('menu').querySelector('h1 img'), to = logo.getBoundingClientRect();     // the big logo slides into its place in the menu
    if (landed && to.width) logo.animate([{ transform: `translate(${from.x + from.width / 2 - to.x - to.width / 2}px,${from.y + from.height / 2 - to.y - to.height / 2}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    [...$('menu').querySelectorAll('nav button,.row')].forEach((b, i) => b.animate([{ transform: 'translateY(46px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 60 + i * 55, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'backwards' }));
  }
  $('replay').onclick = () => intro();
  $('intro').onclick = (e) => { if (!e.target.closest('a') && body.classList.contains('ready')) leave(); };

  /* ---------- choosing ---------- */
  let step = 'you', choice = null;
  const STEPS = { kahani: ['you'], raja: ['you', 'city'], solo: ['you', 'foe', 'city'], dost: ['you', 'foe', 'city'] };
  const bar = (label, v) => `<dt>${label}</dt><dd><i style="width:${Math.round(clamp(v, 0.08, 1) * 100)}%"></i></dd>`;
  function choose(mode, at) {
    set.mode = mode; step = at || 'you';
    const duo = mode === 'dost', city = step === 'city';
    $('pickTitle').textContent = city ? 'Shehar chuno' : step === 'you' ? (duo ? 'Pehla khiladi' : 'Apna khiladi chuno') : duo ? 'Doosra khiladi' : 'Rival chuno';
    $('cards').className = city ? 'two' : ''; $('cards').innerHTML = '';
    const list = city ? PLACES : ORDER;
    choice = city ? set.city : step === 'you' ? set.you : set.foe === set.you ? ORDER.find((x) => x !== set.you) : set.foe;
    for (const id of list) {
      const b = document.createElement('button'); b.className = 'card'; b.dataset.id = id;
      if (city) b.innerHTML = `<img src="img/city-${id}.jpg" alt="" width="1280" height="720"><span>${CITIES[id].name}</span>`;
      else {
        b.style.setProperty('--c', CAST[id].kite[0]); b.innerHTML = `<canvas width="200" height="200" aria-hidden="true"></canvas><span>${CAST[id].name}</span>`;
        b.disabled = step === 'foe' && id === set.you;
      }
      b.onclick = () => { if (choice === id) return next(); Sound.play('move'); preview(id, true); };
      b.onfocus = () => { if (choice !== id) preview(id); };
      $('cards').append(b);
    }
    show('pick'); preview(choice);
    [...$('cards').children].find((b) => b.dataset.id === choice)?.focus({ preventScroll: true });
  }
  function preview(id, speak) {
    choice = id;
    for (const b of $('cards').children) b.setAttribute('aria-pressed', b.dataset.id === id);
    const city = step === 'city'; $('info').className = city ? 'place' : '';
    if (city) {
      const c = CITIES[id]; place(id, c.start);
      $('iName').textContent = c.name; $('iWho').textContent = c.state; $('iLine').textContent = c.line; $('iStats').innerHTML = '';
      $('iPower').innerHTML = `<b>Yahan ki hawa</b>${{ metro: 'Metro guzarti hai toh zor ka jhonka aata hai.', kabootar: 'Kabootar beech mein aake dor hila dete hain.', dhool: 'Hawa lagataar ek taraf dhakelti hai.', patang: 'Doosron ki patangein raasta kaat-ti hain.' }[c.wind.by]}`;
    } else {
      const c = CAST[id], t = c.t;
      $('iName').textContent = c.name; $('iWho').textContent = c.who; $('iLine').textContent = c.line;
      $('iStats').innerHTML = bar('Raftaar', (t.pull - 0.7) / 0.55) + bar('Taakat', (t.hit - 0.8) / 0.35) + bar('Dor', (1.2 - t.hold) / 0.4) + bar('Phurti', (0.56 - t.quick) / 0.26);
      $('iPower').innerHTML = `<b>${c.power.name}</b>${c.power.what}`;
      if (speak) Sound.say(id, 'intro');
    }
  }
  function next() { if (screen !== 'pick') return;
    Sound.play('click'); const list = STEPS[set.mode], i = list.indexOf(step);
    set[step] = choice; if (step === 'you') { save.hero = choice; keep(); }
    if (list[i + 1]) return choose(set.mode, list[i + 1]);
    const go = () => (set.mode === 'kahani' ? tellStory(0) : versus());
    if (!save.lesson && set.mode !== 'dost') return teach(go);      // the first time, Chhoti teaches before anything else
    go();
  }
  function prev() {
    Sound.play('back'); const list = STEPS[set.mode], i = list.indexOf(step);
    if (i > 0) choose(set.mode, list[i - 1]); else menu();
  }

  /* ---------- story ---------- */
  let lines = [], after = null, typed = 0, lineAt = 0;
  const foes = () => RIVALS.filter((x) => x !== set.you);
  function tell(list, then) { lines = list.slice(); after = then; route(); show('tell'); nextLine(); }
  function route() {
    const f = foes();
    $('route').innerHTML = STORY.stops.map((s, i) => `<li class="${i < set.stop ? 'done' : i === set.stop ? 'now' : ''}">${CITIES[s.city].name}<br>${CAST[f[i]].name}</li>`).join('');
  }
  function nextLine() {
    if (typed < 1e3 && lineAt && typed < $('lineText').dataset.full.length) { typed = 1e4; $('lineText').textContent = $('lineText').dataset.full; return; }
    if (!lines.length) { lineAt = 0; const f = after; after = null; return f && f(); }
    const [id, text, voice] = lines.shift(); lineAt = 1; typed = 0;
    $('speech').className = id === 'chitthi' ? 'letter' : '';
    $('whoName').textContent = id === 'chitthi' ? 'Dadaji ki chitthi' : id === 'chhoti' ? 'Chhoti' : CAST[id].name;
    $('lineText').dataset.full = text; $('lineText').textContent = '';
    if (id !== 'chitthi') Art.face($('who'), id, id === 'chhoti' ? 'win' : voice === 'lost' ? 'lose' : 'fly');
    if (voice) Sound.say(id, voice);
    $('tellNext').focus({ preventScroll: true });
  }
  function tellStory(stopNo, retry) {
    set.stop = stopNo; const s = STORY.stops[stopNo], foe = foes()[stopNo];
    set.foe = foe; set.city = s.city; save.stop = stopNo; keep(); place(s.city, s.sky);
    const out = [];
    if (stopNo === 0 && !retry) out.push(...STORY.open);
    if (!retry) out.push(['chhoti', s.say]);
    out.push([foe, stopNo === 4 ? STORY.lastRival : CAST[foe].say.intro, stopNo === 4 ? null : 'intro']);
    tell(out, versus);
  }

  /* ---------- a match ---------- */
  function versus() {
    if (set.mode === 'raja') { order = RIVALS.filter((x) => x !== set.you); set.foe = order[0]; }
    const c = CITIES[set.city], st = set.mode === 'kahani' ? STORY.stops[set.stop] : null;
    clearShouts(); m = null; place(set.city, st ? st.sky : c.start);
    $('vsCity').innerHTML = `${c.name}<small>${st ? `Muqabla ${set.stop + 1}. Pehle ${st.win} patang kaato` : set.mode === 'raja' ? 'Jab tak aapki patang uday, rival aate rahenge' : c.line}</small>`;
    $('vsP').textContent = CAST[set.you].name; $('vsR').textContent = CAST[set.foe].name; $('vsLine').textContent = '';
    Sound.play('vs'); vsT = 3.4; show('vs');
    Sound.say(set.you, 'kaipo', 0.35); if (!st) Sound.say(set.foe, 'intro', 1.3);
  }
  const seat = (id) => ({ t: CAST[id].t, power: CAST[id].power.id });
  function begin() {
    const c = CITIES[set.city], st = set.mode === 'kahani' ? STORY.stops[set.stop] : null, raja = set.mode === 'raja';
    m = K.createMatch({ you: seat(set.you), rival: seat(set.foe), two: set.mode === 'dost', skill: st ? st.skill : raja ? -0.5 : save.skill, cuts: st ? st.win : save.cuts, wind: c.wind, endless: raja });
    start();
  }
  function start() {
    bits = []; pops = []; trail = []; yells = []; passing = null; keys.clear(); press = { p: {}, r: {} }; held = { p: false, r: false }; acc = 0; tipT = 0; told = 0; clockText = '';
    for (const s of SIDES) act[s] = { pose: 'fly', t: 0, pop: 0, fresh: true };
    clearShouts(); body.classList.toggle('duo', m.two); body.classList.toggle('lesson', !!lesson);
    $('nameP').textContent = CAST[set.you].name; $('nameR').textContent = CAST[set.foe].name;
    ['A', 'S', 'D', 'Space'].forEach((k, i) => ($('mP').querySelectorAll('kbd')[i].textContent = m.two ? 'FGHR'[i] : k));
    drawScore(); show('play');
  }

  /* ---------- the lesson: do each move once and you know the game ---------- */
  const chase = (m) => ({ ax: K.clamp((K.clamp(m.p.x - 125, 130, 900) - m.r.x) / 90, -1, 1) * 0.8, ay: K.clamp((K.clamp(m.p.y, 120, 280) - m.r.y) / 70, -1, 1) * 0.7 });
  const hover = (m) => ({ ax: K.clamp((840 + Math.sin(m.clock) * 40 - m.r.x) / 90, -1, 1), ay: K.clamp((190 - m.r.y) / 70, -1, 1) });
  const attack = (kind, tell, gap) => (m, dt, L) => { L.w = (L.w === undefined ? 1.4 : L.w) - dt; const o = chase(m); m.r.tell = m.pech && L.w < tell && !m.r.act && m.r.stun <= 0 ? kind : ''; if (m.r.stun > 0) L.w = gap; if (L.w <= 0) { if (m.pech) { o[kind] = true; L.w = gap; } else L.w = 0.9; } return o; };
  const LESSON = [
    { say: '<b>Arrow keys</b> se patang udao', need: 1, count: (m, dt) => Math.hypot(m.p.vx, m.p.vy) * dt / 700, rival: hover },
    { say: 'Apni patang ko uski dor ke <b>upar</b> le jao. Dono dor milni chahiye', need: 1, count: (m, dt) => (m.pech ? dt * 1.5 : 0), rival: hover, ring: true },
    { say: '<b>A</b> dabao: Kheench! Teen baar kaato', move: 'kheench', need: 3, on: (e) => e.type === 'hit' && e.side === 'p' && e.kind === 'kheench', rival: hover },
    { say: 'Laal nishaan? Woh kheenchega. <b>S</b> dabaye rakho: Dheel', move: 'dheel', need: 2, on: (e) => e.type === 'block' && e.side === 'p', rival: attack('kheench', 1.1, 2.4) },
    { say: 'Neela gola? Woh Dheel mein chhupa hai. <b>D</b> dabao: Gota', move: 'gota', need: 1, on: (e) => e.type === 'break' && e.side === 'p', rival: (m) => ({ ...hover(m), dheel: true }) },
    { say: 'Narangi nishaan? Woh Gota maarega. Jhapatte se pehle <b>A</b> dabao', move: 'kheench', need: 1, on: (e) => e.type === 'hit' && e.side === 'p' && e.beat, rival: attack('gota', 0.3, 2.6) },
    { say: () => `Daon bhar gaya! <b>Space</b> dabao: ${CAST[set.you].power.name}`, move: 'power', need: 1, init: (m) => { m.p.charge = 1; }, on: (e) => e.type === 'power' && e.side === 'p', rival: hover },
    { say: 'Bas thodi si dor bachi hai. <b>Kaat do!</b>', need: 1, init: (m) => { m.r.hp = 30; }, on: (e) => e.type === 'cut' && e.side === 'p', rival: hover, free: true }
  ];
  function teach(then) {
    lesson = { at: -1, got: 0, wait: 0, then, foe: set.foe, city: set.city, mode: set.mode }; set.mode = 'seekho'; set.foe = set.you === 'golu' ? 'raju' : 'golu'; if (!save.lesson) set.city = 'jamnapar'; place(set.city, 0);
    m = K.createMatch({ you: seat(set.you), rival: seat(set.foe), skill: -1, cuts: 1, puppet: (m, dt) => { const o = { ax: 0, ay: 0, ...LESSON[Math.max(0, lesson.at)].rival(m, dt, lesson) }; return o; } });
    start(); lessonStep(0);
  }
  const touch = matchMedia('(pointer: coarse)').matches, KEYNAME = { 'Arrow keys': 'Ungli', A: 'Kheench', S: 'Dheel', D: 'Gota', Space: 'Daon' };
  const byTouch = (text) => (touch ? text.replace(/<b>(Arrow keys|A|S|D|Space)<\/b>/g, (all, k) => `<b>${KEYNAME[k]}</b>`).replace(/: (Kheench|Dheel|Gota)(?=!|$)/, '') : text);
  function lessonStep(n) {
    const L = LESSON[n]; lesson.at = n; lesson.got = 0; lesson.wait = 0; lesson.w = undefined; m.r.tell = '';
    if (L.init) L.init(m);
    $('step').innerHTML = byTouch(typeof L.say === 'function' ? L.say() : L.say); $('dots').innerHTML = LESSON.map((x, i) => `<li class="${i < n ? 'done' : i === n ? 'now' : ''}"></li>`).join('');
    if (n) Sound.play('ready');
  }
  function lessonRun(dt) {
    const L = LESSON[lesson.at];
    m.p.hp = Math.max(45, m.p.hp); if (!L.free) m.r.hp = Math.max(45, m.r.hp); if (L.move !== 'power' && !L.free) m.p.charge = 0; if (L.move === 'power' && lesson.got < 1) m.p.charge = 1;
    if (lesson.wait > 0) { if ((lesson.wait -= dt) <= 0) lessonStep(lesson.at + 1); return; }
    if (L.count) lesson.got += L.count(m, dt);
    if (lesson.got >= L.need && !L.free) { lesson.wait = 0.9; $('step').innerHTML = pick(['Shabaash!', 'Wah!', 'Bilkul sahi!']); $('dots').children[lesson.at].className = 'done'; pop('Shabaash!', m.p, '#FFD23A', 44); Sound.play('ready'); }
  }
  function lessonDone(skipped) {
    const L = lesson; save.lesson = true; keep(); lesson = null; body.classList.remove('lesson'); set.foe = L.foe; set.city = L.city; set.mode = L.mode; m = null; clearShouts();
    if (skipped) return (L.then || menu)();
    Sound.play('win'); Sound.say(set.you, 'won', 0.3); show('over'); $('result').textContent = 'Seekh gaye!'; $('verdict').textContent = 'Yaad rakho: Kheench Gota ko rokta hai, Gota Dheel ko todta hai, Dheel Kheench ko rokti hai.'; $('record').textContent = ''; $('again').textContent = L.then ? 'Ab asli muqabla' : 'Kahani khelo'; fresh = L.then || (() => choose('kahani')); $('clock').textContent = clockText = '';
    setTimeout(() => screen === 'over' && $('again').focus({ preventScroll: true }), 500);
  }
  function pause() { if (screen === 'play') { keys.clear(); held = { p: false, r: false }; drag.on = false; show('pause', 'resume'); } }
  function resume() { if (screen === 'pause') { Sound.start(); show('play'); } }
  function finish(side) {
    if (lesson) return lessonDone();
    if (set.mode === 'raja') return rajaOver();
    const a = m.score.p, b = m.score.r, won = side === 'p', n = CAST[who(side)].name, duo = m.two, tale = set.mode === 'kahani';
    clearShouts(); act[side].pose = 'win'; act[side === 'p' ? 'r' : 'p'].pose = 'lose';
    if (!duo) { save.played++; if (won) save.won++; keep(); }
    Sound.play(won || duo ? 'win' : 'lose'); Sound.say(who(side), 'won', 0.4);
    if (won || duo) for (let i = 0; i < 5; i++) setTimeout(() => screen !== 'play' && firework(), 300 + i * 420);
    $('result').textContent = won && !duo ? `Aap jeete ${a}-${b}` : `${n} ${{ bijli: 'jeeti', tau: 'jeete' }[who(side)] || 'jeeta'} ${Math.max(a, b)}-${Math.min(a, b)}`;
    $('verdict').textContent = `${CAST[who(side === 'p' ? 'r' : 'p')].name}: "${CAST[who(side === 'p' ? 'r' : 'p')].say.excuse}"`;
    $('again').textContent = tale ? (won ? 'Kahani aage badhao' : 'Phir se koshish') : 'Phir se khelo';
    $('record').textContent = duo ? '' : `Ab tak ${save.played} mein se ${save.won} jeete`;
    if (tale && won) { save.stop = set.stop + 1; keep(); }
    show('over'); setTimeout(() => screen === 'over' && $('again').focus({ preventScroll: true }), 900);   // so a late jhatka does not skip the result
  }
  function rajaOver() {
    const n = m.score.p, best = n > save.best; if (best) save.best = n; keep(); clearShouts(); act.p.pose = 'lose'; act.r.pose = 'win'; Sound.play(best ? 'win' : 'lose');
    $('result').textContent = n ? `${n} patang kaati!` : 'Pehli hi baar mein kat gayi!'; $('verdict').textContent = best ? 'Naya record! Aap ho Aasmaan ke Raja.' : `${CAST[set.foe].name} ne rok liya.`; $('again').textContent = 'Phir se khelo'; $('record').textContent = `Record: ${save.best}`;
    show('over'); setTimeout(() => screen === 'over' && $('again').focus({ preventScroll: true }), 900);
  }
  function again() {
    Sound.play('click');
    if (fresh) { const f = fresh; fresh = null; return f(); }
    if (set.mode !== 'kahani') return versus();
    if (save.stop <= set.stop) return tellStory(set.stop, true);
    const s = STORY.stops[set.stop], foe = set.foe; m = null;
    if (set.stop < 4) return tell([[foe, CAST[foe].say.lost, 'lost'], ['chhoti', s.after]], () => tellStory(set.stop + 1));
    save.golden = true; save.stop = 0; save.kite = 'gold'; keep(); set.stop = 5; party = true;
    tell([[foe, CAST[foe].say.lost, 'lost'], ...STORY.end], () => {
      show('over'); $('result').textContent = 'Kahani poori!'; $('verdict').textContent = 'Ab aap Sunehri Patang uda sakte ho. Settings mein badal sakte ho.'; $('record').textContent = ''; $('again').textContent = 'Kahani phir se';
      set.stop = 0; save.stop = 0; $('toMenu').focus();
    });
  }

  function clearShouts() { for (const id of ['word', 'cry', 'banner', 'warn', 'sayP', 'sayR', 'sayC']) $(id).hidden = true; talk = {}; fresh = null; bannerT = warnT = 0; }
  function say(slot, text, secs) { const e = $('say' + slot); e.textContent = text; e.hidden = false; talk[slot] = secs; }

  function drawScore(fresh) {
    if (m.endless) { $('cutsP').innerHTML = save.best ? `<b>Record ${save.best}</b>` : ''; $('cutsR').innerHTML = ''; return; }
    if (lesson) { $('cutsP').innerHTML = $('cutsR').innerHTML = ''; return; }
    for (const [id, side] of [['cutsP', 'p'], ['cutsR', 'r']]) {
      const [a, b] = CAST[who(side)].kite, n = m.score[side], el = $(id), out = [];
      for (let i = 0; i < m.cuts; i++) {
        const k = side === 'p' ? i : m.cuts - 1 - i, on = k < n;
        out.push(`<svg viewBox="0 0 34 34" class="${fresh === side && k === n - 1 ? 'new' : ''}"><path d="M17 3l14 14-14 14L3 17Z" fill="${on ? b : '#6B3B78'}" stroke="#2A0B2C" stroke-width="3"/><path d="M17 5l12 12H5Z" fill="${on ? a : '#7F4C8C'}"/></svg>`);
      }
      el.innerHTML = out.join(''); el.setAttribute('aria-label', `${n} of ${m.cuts} kites cut`);
    }
  }

  /* ---------- what the rules report ---------- */
  const strike = (side, pose, t) => { act[side].pose = pose; act[side].t = t; act[side].pop = 1; };
  function pop(text, at, color, size) { pops.push({ text, x: at.x, y: Math.min(at.y + 92, 470), color, size: size || 38, t: 0 }); if (pops.length > 5) pops.shift(); }
  const tip = (text, secs) => { if (!m.two && !lesson) { say('C', text, secs || 1.6); tipT = 2.4; } };
  const PRIZE = { laddoo: ['Laddoo! Dor mazboot', '#FFB52B'], manjha: ['Tez manjha!', '#FF6FAE'], mirchi: ['Mirchi! Daon bhara', '#FF6A4A'] };
  function react(e) {
    const mine = e.side === 'p', other = mine ? 'r' : 'p', me = m[e.side], ours = mine || m.two;
    if (lesson && LESSON[lesson.at].on && lesson.wait <= 0 && LESSON[lesson.at].on(e)) lesson.got++;
    if (e.type === 'pech') { Sound.play('pech'); yellT = Math.min(yellT, 0.5); }
    if (e.type === 'air') { Sound.play('tug'); strike(e.side, 'pull', 0.2); if (mine) tip('Pehle dono dor milao, phir kheencho'); }
    if (e.type === 'wind') { Sound.play('wind'); strike(e.side, 'pull', 0.55); }
    if (e.type === 'dive') Sound.play('dive');
    if (e.type === 'hit') {
      const third = e.kind === 'kheench' && e.combo % 3 === 0;
      Sound.play(ours ? 'hit' : 'hurt'); if (third || e.big) Sound.play('heavy'); sparks(e.at, CAST[who(e.side)].kite[1], e.big || third ? 40 : 16); strike(e.side, 'pull', 0.28); act[other].pop = 1;
      if (e.beat) pop('Beech mein roka!', e.at, '#FFD23A', 42); else if (e.kind === 'gota') pop('Gota!', e.at, '#FFC04A', 52); else if (e.answer) pop('Jawab!', e.at, '#8FD6F2', 44); else if (e.combo > 1) pop(`${e.combo} vaar!`, e.at, third ? '#FF8D74' : '#FFFFFF', third ? 50 : 34);
      if (!calm.matches) { stop = e.big || third ? 0.11 : 0.045; shake = e.big ? 16 : third ? 11 : mine ? 5 : 8; }
    }
    if (e.type === 'block') { Sound.play('block'); pop(mine || m.two ? 'Phas gaya!' : 'Aap phas gaye!', e.at, '#8FD6F2', 42); if (!mine) tip('Neela gola matlab Dheel. Use Gota se todo'); if (!calm.matches) stop = 0.08; }
    if (e.type === 'break') pop('Dheel toot gayi!', { x: e.at.x, y: e.at.y + 50 }, '#FFC04A', 38);
    if (e.type === 'miss') { Sound.play('miss'); if (ours) pop('Chook gaya!', me, '#FFFFFF', 30); }
    if (e.type === 'far') { Sound.play('miss'); if (mine) tip('Daon ke liye pehle dor milao'); }
    if (e.type === 'item') Sound.play('move');
    if (e.type === 'got') { Sound.play('got'); sparks(e.at, PRIZE[e.id][1], 26); pop(PRIZE[e.id][0], e.at, PRIZE[e.id][1], 34); }
    if (e.type === 'loot') { $('word').hidden = $('cry').hidden = true; Sound.play('got'); Sound.play('ready'); sparks(e.at, '#FFD23A', 40); pop('Patang loot li!', e.at, '#FFD23A', 50); if (!m.two && mine && !lesson) { save.loot[set.foe] = (save.loot[set.foe] || 0) + 1; keep(); } }
    if (e.type === 'ready' && ours) { Sound.play('ready'); if (mine) tip(touch ? 'Daon taiyaar!' : 'Daon taiyaar! Space dabao'); }
    if (e.type === 'power') {
      const id = who(e.side); if (mine) $('sayC').hidden = true; Sound.play('power'); Sound.say(id, 'power', 0.08); flash = 1; bannerT = 1.15; strike(e.side, 'pull', 0.6);
      const b = $('banner'); b.className = mine ? '' : 'r'; b.lastElementChild.textContent = CAST[id].power.name; b.hidden = true; void b.offsetWidth; b.hidden = false; Art.face(b.firstElementChild, id, 'pull');
      if (!calm.matches) { stop = 0.55; shake = 10; }
    }
    if (e.type === 'warn') { $('warn').textContent = CITIES[set.city].wind.warn; $('warn').hidden = false; warnT = 1.5; startPassing(e.dir); }
    if (e.type === 'cut') {
      const c = CITIES[set.city], good = ours; turn = 0;
      Sound.play(good ? 'cut' : 'lost'); Sound.rub(0); pops = [];
      act[e.side] = { ...act[e.side], pose: 'win', t: 99, pop: 1 }; act[other] = { ...act[other], pose: 'lose', t: 99, pop: 1 };
      const cry = $('cry'); cry.className = 'shout sad';
      cry.textContent = 'Kat gayi!'; if (good) $('word').hidden = false; else cry.hidden = false; setTimeout(() => ($('word').hidden = cry.hidden = true), 1250);
      if (good) { Sound.say(who(e.side), 'kaipo', 0.05); Sound.shout(c.yell, 0.35); Sound.say(who(other), 'lost', 1.35); } else { Sound.say(who(e.side), c.yell, 0.1); Sound.say(who(e.side), 'won', 1.3); }
      if (!good) say(mine ? 'P' : 'R', CAST[who(e.side)].say.won, 2.6);
      setTimeout(() => m && m.phase === 'cut' && say(mine ? 'R' : 'P', CAST[who(other)].say.lost, 2), 1300);
      if (good) setTimeout(() => m && m.phase === 'cut' && m.loose && say('C', 'Kati patang pakdo, loot lo!', 1.8), 700);
      yells = []; for (let i = 0; i < 4; i++) yell(good ? c.cry : pick(c.crowd), i * 0.18);
      sparks(e.at || m[other], '#FFFFFF', 24); if (good) { confetti(); if (view.want > 0.7) firework(); }
      if (!calm.matches) { stop = 0.13; shake = 12; }
      drawScore(e.side); view.want = save.sky === 'auto' ? clamp(view.want + 0.09, 0, 1) : view.want;      // evening comes as kites are cut
    }
    if (e.type === 'launch') {
      $('word').hidden = $('cry').hidden = true; for (const s of SIDES) act[s] = { ...act[s], pose: 'fly', t: 0 };
      if (m.endless) {                                             // the next rival steps up
        const n = m.score.p; set.foe = order[n % order.length]; const who = seat(set.foe); m.r.trait = who.t; m.r.power = who.power; m.r.charge = 0; m.skill = Math.min(4, -0.5 + n * 0.35);
        $('nameR').textContent = CAST[set.foe].name; act.r.fresh = true; Sound.say(set.foe, 'intro', 0.2); say('R', CAST[set.foe].say.intro, 2.2);
      }
    }
    if (e.type === 'last') { say('C', 'Barabar! Aakhri patang!', 2.5); tipT = 2.5; }
    if (e.type === 'over') finish(e.side);
  }
  let turn = 0;

  /* Tips for the first few matches, and which button answers what the rival is about to do. */
  const sign = () => { if (!m || m.two || m.phase !== 'fight') return ''; const r = m.r; return r.act === 'wind' || r.tell === 'gota' ? 'gota' : r.tell === 'kheench' ? 'kheench' : r.guard ? 'dheel' : ''; };
  const ANSWER = { kheench: 'dheel', gota: 'kheench', dheel: 'gota' };
  const helpful = () => lesson || (save.skill < 1.5 && !m.two);
  function coach(dt) {
    tipT -= dt; if (m.two || lesson || tipT > 0 || save.played >= 4 || m.phase !== 'fight' || m.p.rise < 1) return;
    if (!m.pech && m.clock > 3 && told < 6) { told++; tip('Apni patang uski dor ke upar le jao', 1.4); }
    else if (m.item && told < 8) { told++; tip('Woh dekho, inaam! Patang se chhoo lo', 1.5); }
  }

  /* ---------- little pieces ---------- */
  function sparks(at, color, n) {
    if (!at) return;
    for (let i = 0; i < (calm.matches ? 5 : n); i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 260; bits.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.25 + Math.random() * 0.3, t: 0, color, s: 3 + Math.random() * 3 }); }
  }
  const PAPER = ['#FF4F93', '#FFC22E', '#FFF3DC', '#2FA866', '#8A55E0'];
  function confetti() { for (let i = 0; i < (calm.matches ? 14 : 80); i++) bits.push({ x: Math.random() * 1280, y: -20 - Math.random() * 240, vx: 20 + Math.random() * 40, vy: 150 + Math.random() * 130, life: 3.4, t: 0, color: PAPER[i % 5], s: 6 + Math.random() * 6, paper: Math.random() * 6 }); }
  function firework() {
    const x = 300 + Math.random() * 680, y = 90 + Math.random() * 150, c = pick(PAPER); Sound.play('pop');
    for (let i = 0; i < (calm.matches ? 10 : 46); i++) { const a = (i / 46) * 6.28, v = 110 + (i % 3) * 60; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + Math.random() * 0.4, t: 0, color: i % 4 ? c : '#FFF3DC', s: 4, slow: true }); }
  }
  let lane = 0;
  function yell(text, late) { lane = (lane + 1) % 6; const left = lane % 2 === 0, row = lane >> 1; yells.push({ text, x: left ? 118 + row * 14 : 1162 - row * 14, y: 262 - row * 42, t: -(late || 0), life: 1.5 }); }   // six places, so shouts never overlap

  /* What crosses the scene when the wind comes. */
  function startPassing(dir) {
    const by = CITIES[set.city].wind.by; passing = { by, dir, t: 0, life: by === 'metro' ? 3.6 : by === 'patang' ? 3.4 : 3, seed: Math.random() * 9 }; Sound.play(by);
  }

  /* ---------- controls ---------- */
  const FLY = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
  const FLY2 = { KeyA: 'l', KeyD: 'r', KeyW: 'u', KeyS: 'd', ArrowLeft: 'l2', ArrowRight: 'r2', ArrowUp: 'u2', ArrowDown: 'd2' };
  const MOVE = { KeyA: ['p', 'kheench'], KeyS: ['p', 'dheel'], KeyD: ['p', 'gota'], Space: ['p', 'power'] };
  const MOVE2 = { KeyF: ['p', 'kheench'], KeyG: ['p', 'dheel'], KeyH: ['p', 'gota'], KeyR: ['p', 'power'], KeyJ: ['r', 'kheench'], KeyK: ['r', 'dheel'], KeyL: ['r', 'gota'], KeyI: ['r', 'power'] };
  const button = (side, move) => $(side === 'p' ? 'mP' : 'mR').querySelector(`[data-move=${move}]`);
  function use(side, move, on) { if (move === 'dheel') held[side] = on; else if (on) press[side][move] = true; button(side, move).classList.toggle('on', on); }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (screen === 'intro') { if (!e.repeat) { e.preventDefault(); if (body.classList.contains('ready')) leave(); } return; }
    if (e.code === 'KeyM' && !e.repeat) return waking && !Sound.muted ? undefined : toggleMute();
    if (screen === 'play' || screen === 'pause') {
      if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) return screen === 'play' ? pause() : resume();
    } else if (e.code === 'Escape' && screen !== 'menu' && screen !== 'vs') { if (screen === 'pick') return prev(); Sound.play('back'); return back === 'pause' ? show('pause', 'resume') : menu(); }
    if (screen === 'vs') { if (!e.repeat && vsT < 2.6 && (e.code === 'Space' || e.code === 'Enter')) vsT = 0; return; }
    if (screen !== 'play') return walk(e);
    const f = (m.two ? FLY2 : FLY)[e.code], v = (m.two ? MOVE2 : MOVE)[e.code];
    if (f) { e.preventDefault(); keys.add(f); } else if (v) { e.preventDefault(); if (!e.repeat) use(v[0], v[1], true); }
  });
  addEventListener('keyup', (e) => { for (const map of [FLY, FLY2]) if (map[e.code]) keys.delete(map[e.code]); if (m) { const v = (m.two ? MOVE2 : MOVE)[e.code]; if (v) use(v[0], v[1], false); } });
  /* arrow keys move between buttons, by position on screen */
  function walk(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code]; if (!d) return;
    e.preventDefault();
    const all = [...document.querySelectorAll('.panel button:not(:disabled)')].filter((b) => b.offsetParent), now = document.activeElement;
    if (!all.includes(now)) return all[0]?.focus();
    const mid = (b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [x, y] = mid(now);
    let best = null, near = 1e9;
    for (const b of all) { const [bx, by] = mid(b), along = (bx - x) * d[0] + (by - y) * d[1], side = Math.abs((bx - x) * d[1]) + Math.abs((by - y) * d[0]); if (along > 6 && along + side * 2.2 < near) { near = along + side * 2.2; best = b; } }
    if (best) { best.focus(); Sound.play('move'); }
  }
  addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => document.hidden && pause());
  const at = (e) => { const r = stage.getBoundingClientRect(); drag.x = (e.clientX - r.left) / scale; drag.y = (e.clientY - r.top) / scale; };
  stage.addEventListener('pointerdown', (e) => { if (screen === 'play' && !m.two) { drag.on = true; at(e); stage.setPointerCapture(e.pointerId); } });
  stage.addEventListener('pointermove', (e) => drag.on && at(e));
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, () => (drag.on = false));
  for (const b of document.querySelectorAll('.moves button')) {
    const side = b.parentElement.id === 'mP' ? 'p' : 'r';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (screen === 'play') use(side, b.dataset.move, true); });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(t, () => use(side, b.dataset.move, false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function toggleMute() { Sound.muted = !Sound.muted; $('mute').setAttribute('aria-pressed', Sound.muted); $('mute').setAttribute('aria-label', Sound.muted ? 'Sound on' : 'Sound off'); }
  let waking = false;                                              // this click only switched the sound on
  for (const t of ['pointerdown', 'pointerup', 'keydown']) addEventListener(t, () => { if (t !== 'pointerup') waking = Sound.blocked; Sound.start(); }, true);
  $('mute').onclick = () => { if (!waking || Sound.muted) toggleMute(); if (screen === 'play') $('mute').blur(); };
  $('goStory').onclick = () => { Sound.play('click'); if (save.stop > 0 && save.stop < 5 && save.hero) { set.mode = 'kahani'; set.you = save.hero; tellStory(save.stop); } else { set.you = save.hero || 'raju'; choose('kahani'); } };
  $('goSolo').onclick = () => { Sound.play('click'); choose('solo'); };
  $('goRaja').onclick = () => { Sound.play('click'); choose('raja'); };
  $('goSeekho').onclick = $('goLesson').onclick = () => { Sound.play('click'); set.you = save.hero || 'raju'; set.mode = 'solo'; teach(null); };
  $('lessonSkip').onclick = () => { Sound.play('click'); lessonDone(true); };
  $('goDuo').onclick = () => { Sound.play('click'); choose('dost'); };
  $('goHow').onclick = () => { back = 'menu'; Sound.play('click'); show('how'); document.querySelector('#how [data-back]').focus(); };
  $('goSet').onclick = () => { back = 'menu'; Sound.play('click'); options(); show('settings'); document.querySelector('#settings [data-back]').focus(); };
  for (const b of document.querySelectorAll('[data-back]')) b.onclick = () => { Sound.play('back'); menu(); };
  $('pickOk').onclick = next; $('pickBack').onclick = prev;
  $('tellNext').onclick = () => { Sound.play('move'); nextLine(); };
  $('tellSkip').onclick = () => { Sound.play('click'); lines = []; typed = 1e4; nextLine(); };
  $('pause').onclick = pause; $('resume').onclick = resume; $('restart').onclick = () => { Sound.play('click'); if (lesson) { const L = lesson; set.foe = L.foe; set.city = L.city; set.mode = L.mode; teach(L.then); } else if (set.mode === 'raja') versus(); else begin(); };
  $('quit').onclick = $('toMenu').onclick = () => { Sound.play('back'); party = false; if (lesson) { set.foe = lesson.foe; set.city = lesson.city; set.mode = lesson.mode; } menu(); };
  $('again').onclick = () => { if (party && screen === 'over' && set.stop === 0) { party = false; choose('kahani'); } else again(); };
  $('change').onclick = () => { Sound.play('click'); party = false; fresh = null; if (set.mode === 'kahani') save.stop = 0; choose(set.mode); };

  function options() {
    const rows = [['Kitni patang', 'cuts', [[3, '3'], [5, '5'], [7, '7']]], ['Mushkil', 'skill', [[-1, 'Aasaan'], [0, 'Theek-thaak'], [1.5, 'Khatarnaak']]],
      ['Aasmaan', 'sky', [['auto', 'Apne aap'], ['din', 'Din'], ['shaam', 'Shaam'], ['raat', 'Raat']]], ['Music', 'music', [[true, 'Chalu'], [false, 'Band']]]];
    rows.push(['Patang', 'kite', [['own', 'Apni'], ...ORDER.filter((id) => save.loot[id]).map((id) => [id, CAST[id].name.split(' ')[0]]), ...(save.golden ? [['gold', 'Sunehri']] : [])]]);
    $('opts').innerHTML = '';
    for (const [label, key, list] of rows) {
      const row = document.createElement('div'), p = document.createElement('p'); row.innerHTML = `<span>${label}</span>`;
      for (const [v, text] of list) {
        const b = document.createElement('button'); b.textContent = text; if (key === 'kite' && v !== 'own') { b.className = 'kpick'; b.prepend(Object.assign(new Image(30, 24), { src: `img/kite-${v}.png`, alt: '' })); } b.setAttribute('aria-pressed', save[key] === v);
        b.onclick = () => { save[key] = v; keep(); Sound.music = save.music; view.want = save.sky === 'auto' ? CITIES[view.city].start : { din: 0, shaam: 0.5, raat: 1 }[save.sky]; Sound.play('move'); for (const x of p.children) x.setAttribute('aria-pressed', x === b); };
        p.append(b);
      }
      row.append(p); $('opts').append(row);
    }
  }

  const NONE = { ax: 0, ay: 0 };
  function input(side) {
    const s = side === 'r' ? '2' : '', h = (k) => (keys.has(k + s) ? 1 : 0); let ax = h('r') - h('l'), ay = h('d') - h('u');
    if (side === 'p' && drag.on) { ax = clamp((drag.x - m.p.x) / 60, -1, 1); ay = clamp((drag.y - m.p.y) / 60, -1, 1); }
    const out = { ax, ay, dheel: held[side], ...press[side] }; press[side] = {}; return out;
  }

  /* ---------- drawing the place ---------- */
  const scene = document.createElement('canvas'); scene.width = 1664; scene.height = 936; const sg = scene.getContext('2d'); sg.scale(1.3, 1.3); let baked = '';
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  function bake() {                                               // the city in today's light, redrawn only when the light changes
    const img = BG[view.city], key = view.city + Math.round(view.dark * 50); if (key === baked || !img.complete || !img.naturalWidth) return; baked = key;
    sg.globalCompositeOperation = 'source-over'; sg.drawImage(img, 0, 0, 1280, 720);
    const d = view.dark, c = d < 0.5 ? mix([255, 255, 255], [255, 190, 150], d * 2) : mix([255, 190, 150], [78, 78, 160], (d - 0.5) * 2);
    sg.globalCompositeOperation = 'multiply'; sg.fillStyle = `rgb(${c})`; sg.fillRect(0, 0, 1280, 720); sg.globalCompositeOperation = 'source-over';
  }
  const WALL = { ahmedabad: [596, 512, 745], dilli: [596, 509, 729], jaipur: [595, 514, 730], jamnapar: [597, 512, 727] };   // top of the two walls, where the left one ends, where the right one begins
  function front() {                                              // the walls, drawn again so people stand behind them
    const [y, l, r] = WALL[view.city];
    g.drawImage(scene, 0, y * 1.3, l * 1.3, 936 - y * 1.3, 0, y, l, 720 - y); g.drawImage(scene, r * 1.3, y * 1.3, (1280 - r) * 1.3, 936 - y * 1.3, r, y, 1280 - r, 720 - y);
  }
  const diamond = (x, y, s, c, a) => { g.save(); g.translate(x, y); g.rotate(a || 0); g.fillStyle = c; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.85, 0); g.lineTo(0, s); g.lineTo(-s * 0.85, 0); g.fill(); g.restore(); };
  function air() {
    const city = view.city, d = view.dark, n = city === 'ahmedabad' ? 24 : 9;
    if (d > 0.62) { g.fillStyle = '#FFF3DC'; for (let i = 0; i < 46; i++) { g.globalAlpha = (d - 0.62) * 2.2 * (0.5 + 0.5 * Math.sin(time * 2 + i * 1.7)); g.fillRect((i * 263) % 1280, (i * 97) % 230, 3, 3); } g.globalAlpha = 1; }
    for (let i = 0; i < n; i++) { const x = ((i * 211 + time * (6 + (i % 4) * 3)) % 1360) - 40, y = 70 + ((i * 83) % 210) + Math.sin(time * 0.9 + i) * 9; diamond(x, y, 6 + (i % 3) * 2, PAPER[i % 5], Math.sin(time + i) * 0.3); }
    if (d > 0.7) for (let i = 0; i < 9; i++) {                     // tukkal: paper lanterns on the string
      const x = 150 + i * 122 + Math.sin(time * 0.5 + i) * 20, y = 250 - ((time * 7 + i * 61) % 210), gl = g.createRadialGradient(x, y, 2, x, y, 26);
      gl.addColorStop(0, 'rgba(255,190,80,.75)'); gl.addColorStop(1, 'rgba(255,190,80,0)'); g.fillStyle = gl; g.fillRect(x - 26, y - 26, 52, 52); g.fillStyle = '#FFCF5C'; g.fillRect(x - 5, y - 8, 10, 14); g.fillStyle = '#E9781C'; g.fillRect(x - 5, y + 3, 10, 3);
    }
    if (!passing) return;
    const p = passing, t = p.t / p.life, X = (w) => (p.dir > 0 ? -w + t * (1280 + 2 * w) : 1280 + w - t * (1280 + 2 * w));
    if (p.by === 'metro') {
      const y = 384, x0 = X(330);
      g.save(); g.beginPath(); g.rect(0, y - 6, 1280, 40); g.clip();
      for (let i = -2; i < 2; i++) { const x = x0 + i * 166; g.fillStyle = '#2A0B2C'; g.fillRect(x, y, 163, 31); g.fillStyle = '#D9DCE6'; g.fillRect(x + 2, y + 2, 159, 26); g.fillStyle = '#2E63B8'; g.fillRect(x + 2, y + 19, 159, 5); g.fillStyle = d > 0.3 ? '#FFE08A' : '#4A5A7A'; for (let w = 0; w < 6; w++) g.fillRect(x + 9 + w * 26, y + 6, 17, 10); g.fillStyle = '#FFFFFF'; g.fillRect(x + 2, y + 2, 159, 2); }
      g.restore();
    }
    if (p.by === 'kabootar') for (let i = 0; i < 22; i++) {
      const x = X(260) + Math.sin(i * 2.3 + p.seed) * 210, y = 150 + ((i * 47) % 190) + Math.sin(p.t * 3 + i) * 14, f = Math.sin(p.t * 22 + i * 1.3) * 11;
      g.fillStyle = '#2A0B2C'; g.beginPath(); g.moveTo(x - 15, y - f); g.lineTo(x, y - 5); g.lineTo(x + 15, y - f); g.lineTo(x + 3, y + 5); g.lineTo(x - 3, y + 5); g.fill();
      g.fillStyle = i % 3 ? '#C9CBDD' : '#FFFFFF'; g.beginPath(); g.moveTo(x - 12, y - f); g.lineTo(x, y - 3); g.lineTo(x + 12, y - f); g.lineTo(x, y + 3); g.fill(); g.fillRect(x + p.dir * 4 - 2, y - 3, 5, 4);
    }
    if (p.by === 'dhool') { g.strokeStyle = 'rgba(255,240,214,.55)'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { const x = (((i * 137 + p.t * 900) % 1500) - 110), y = 90 + ((i * 71) % 420), q = p.dir > 0 ? x : 1280 - x; g.globalAlpha = Math.sin(Math.min(1, t) * Math.PI); g.beginPath(); g.moveTo(q, y); g.quadraticCurveTo(q + p.dir * 50, y + Math.sin(i + p.t * 4) * 12, q + p.dir * 110, y); g.stroke(); } g.globalAlpha = 1; }
    if (p.by === 'patang') for (let i = 0; i < 3; i++) { const x = X(200 + i * 90), y = 130 + i * 62 + Math.sin(p.t * 3 + i * 2) * 26; g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - p.dir * 60, y + 130, x - p.dir * 40, 430); g.stroke(); diamond(x, y, 26, '#2A0B2C', p.dir * 0.3); diamond(x, y, 22, PAPER[(i + 2) % 5], p.dir * 0.3); diamond(x, y, 10, '#FFF3DC', p.dir * 0.3); }
  }

  /* ---------- drawing people, strings and kites ---------- */
  function string(pts, color, width, dash) {
    const line = () => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); };
    g.lineJoin = 'round'; line(); g.strokeStyle = 'rgba(42,11,44,.55)'; g.lineWidth = (width || 2.2) + 2.3; g.stroke();
    line(); g.strokeStyle = color || '#FFFFFF'; g.lineWidth = width || 2.2; if (dash) g.setLineDash([9, 3]); g.stroke(); g.setLineDash([]);
  }
  const kiteOf = (side) => KITE[side === 'p' && save.kite !== 'own' && set.mode !== 'dost' && save.kite !== set.foe && (save.kite !== 'gold' || save.golden) ? save.kite : who(side)];
  function kite(img, x, y, lean, size) { g.save(); g.translate(x, y); g.rotate(lean); g.scale(size, size); want(img); if (img.naturalWidth) g.drawImage(img, -79, -48); g.restore(); }   // pivot where the sticks cross
  const lean = (k) => clamp(k.vx / 520, -0.6, 0.6) - 0.36 + Math.sin(time * 2.2 + (k.side === 'p' ? 0 : 2)) * 0.05;
  function lineOf(k) {
    const pts = K.stringPoints(k, 18), hot = k.on > 0 && k.power;
    if (hot === 'bijli') { pts.forEach((p, i) => { if (i % 18) { p.x += (Math.random() - 0.5) * 14; p.y += (Math.random() - 0.5) * 14; } }); return string(pts, '#7FF3FF', 3.4); }
    if (hot === 'manjha') return string(pts, '#FFD23A', 4.2); if (k.big) return string(pts, '#FF7A2B', 4.6); if (k.sharp > 0) return string(pts, '#FF6FAE', 3.8); if (k.guard) return string(pts, '#BDEBFF', 3.2);
    string(pts, k.hp > 60 ? '#FFFFFF' : k.hp > 30 ? '#FFD9A0' : '#FF8A7A', 2.2, k.hp < 30);
  }
  /* what a kite is doing, readable at a glance */
  function around(k) {
    if (k.guard || (k.power === 'physics' && k.on > 0)) { const s = 74 + Math.sin(time * 9) * 3; g.fillStyle = 'rgba(143,214,242,.26)'; g.strokeStyle = '#BDEBFF'; g.lineWidth = 5; g.beginPath(); g.ellipse(k.x, k.y, s, s, 0, 0, 7); g.fill(); g.stroke(); }
    if (k.act === 'wind') { const q = clamp(1 - k.actT / 0.5, 0, 1); g.strokeStyle = '#FFB52B'; g.lineWidth = 6; g.globalAlpha = 0.9; g.beginPath(); g.arc(k.x, k.y, 110 - q * 48, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (k.stun > 0.05) for (let i = 0; i < 4; i++) { const a = time * 6 + i * 1.57; diamond(k.x + Math.cos(a) * 58, k.y - 54 + Math.sin(a) * 14, 9, '#FFE27A', a); }
  }
  function badge(k) {                                              // the rival shows its next move, with the key that answers it
    const s = sign(); if (!s || k.side !== 'r' || s === 'dheel') return;
    const x = k.x, y = Math.max(128, k.y - 92), b = 1 + Math.sin(time * 22) * 0.07, col = s === 'gota' ? '#FF9A2E' : '#FF3B2E';
    g.save(); g.translate(x, y); g.scale(b, b); g.fillStyle = '#2A0B2C'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 28, 0, 7); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (s === 'gota') { g.moveTo(-13, -14); g.quadraticCurveTo(10, -14, 8, 10); g.moveTo(-3, 3); g.lineTo(8, 14); g.lineTo(16, 1); } else { g.moveTo(12, -12); g.lineTo(-10, 11); g.moveTo(-12, -4); g.lineTo(-12, 13); g.lineTo(5, 13); } g.stroke();
    g.restore();
  }
  const PIC = {
    laddoo: () => { g.fillStyle = '#F29A1F'; g.beginPath(); g.arc(0, 0, 20, 0, 7); g.fill(); g.fillStyle = '#FFC75A'; for (const [x, y] of [[-9, -8], [2, -12], [10, -4], [-3, -1], [-12, 4], [6, 7], [-4, 11], [13, 5]]) { g.beginPath(); g.arc(x, y, 3.4, 0, 7); g.fill(); } g.fillStyle = '#6DBB4A'; g.fillRect(-2, -17, 7, 4); },
    manjha: () => { g.fillStyle = '#8A4B22'; g.fillRect(-22, -4, 44, 8); g.fillStyle = '#E9A35A'; g.fillRect(-15, -17, 6, 34); g.fillRect(9, -17, 6, 34); g.fillStyle = '#FF5FA2'; g.fillRect(-9, -13, 18, 26); g.fillStyle = '#FFB3D3'; for (let i = -10; i < 12; i += 6) g.fillRect(-9, i, 18, 2.4); },
    mirchi: () => { g.fillStyle = '#E5323E'; g.beginPath(); g.moveTo(9, -14); g.quadraticCurveTo(18, 8, -14, 18); g.quadraticCurveTo(2, 4, -3, -12); g.closePath(); g.fill(); g.fillStyle = '#FF8A7A'; g.beginPath(); g.ellipse(6, -3, 2, 7, -0.1, 0, 7); g.fill(); g.strokeStyle = '#4E9A3A'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(3, -13); g.quadraticCurveTo(5, -20, 12, -21); g.stroke(); }
  };
  function prize(it) {
    const y = it.y + Math.sin(time * 3) * 3, gl = g.createRadialGradient(it.x, y, 10, it.x, y, 62); gl.addColorStop(0, 'rgba(255,240,170,.85)'); gl.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = gl; g.fillRect(it.x - 62, y - 62, 124, 124);
    g.strokeStyle = '#FFF3DC'; g.lineWidth = 2; g.beginPath(); g.moveTo(it.x - 20, y - 54); g.lineTo(it.x, y - 24); g.lineTo(it.x + 20, y - 54); g.stroke();
    for (const [w, c] of [[30, '#2A0B2C'], [26, '#FF4F93']]) { g.fillStyle = c; g.beginPath(); g.arc(it.x, y - 54, w, Math.PI, 0); g.fill(); }
    g.fillStyle = '#2A0B2C'; g.beginPath(); g.arc(it.x, y, 31, 0, 7); g.fill(); g.fillStyle = '#FFF3DC'; g.beginPath(); g.arc(it.x, y, 27, 0, 7); g.fill();
    g.save(); g.translate(it.x, y); PIC[it.id](); g.restore();
  }
  function person(side, dt, k, pose) {
    const a = act[side], f = FEET[side], flip = side === 'r'; a.pop = Math.max(0, (a.pop || 0) - dt * 5);
    if (k && k.stun > 0.3 && pose !== 'win') pose = 'lose';
    const aim = k ? Math.atan2(k.y - 430, Math.max(24, Math.abs(k.x - f.x))) : -0.95;
    const jump = pose === 'win' ? Math.abs(Math.sin(time * 7)) * 14 : 0, tremble = k && k.stun > 0 ? Math.sin(time * 50) * 3 : 0;
    return Art.draw(g, who(side), pose, { x: f.x + tremble, y: f.y - jump, flip, t: time + (flip ? 1.7 : 0), aim, pop: Math.sin(a.pop * Math.PI) });
  }
  const float = (side, i) => { const open = screen === 'intro', x = side === 'p' ? (open ? 150 : 400) : open ? 1130 : 880; return { side, hand: K.HANDS[side], T: 0.6, hp: 100, vx: Math.cos(time * 0.8 + i * 2) * 90, x: x + Math.sin(time * 0.8 + i * 2) * (open ? 24 : 70), y: (open ? 190 : 150) + i * 20 + Math.sin(time * 1.3 + i) * 24 }; };

  function draw(dt) {
    g.setTransform(cv.width / 1280, 0, 0, cv.width / 1280, 0, 0);
    view.dark += clamp(view.want - view.dark, -dt * 0.35, dt * 0.35); bake(); g.drawImage(scene, 0, 0, 1280, 720);
    if (view.fade > 0 && view.old && BG[view.old].naturalWidth) { g.globalAlpha = view.fade; g.drawImage(BG[view.old], 0, 0, 1280, 720); g.globalAlpha = 1; view.fade -= dt * 2.4; }
    if (passing && (passing.t += dt) > passing.life) passing = null;
    air();
    if (screen === 'vs') return duel(dt);
    const live = !!m, story = set.mode === 'kahani';
    if (party && (screen === 'tell' || screen === 'over')) { rooftopParty(); } else if (screen !== 'pick') {
      const ks = live ? [m.p, m.r] : [float('p', 0), float('r', 1)];
      SIDES.forEach((side, i) => {
        const k = ks[i], a = act[side]; if (live && a.t > 0 && a.t < 90) { a.t -= dt; if (a.t <= 0) a.pose = 'fly'; }
        const hand = person(side, dt, k, live ? a.pose : 'fly');
        if (!live) k.hand = hand; else if (a.fresh) { a.fresh = false; k.hand.x = hand.x; k.hand.y = hand.y; if (k.rise === 0) { k.x = hand.x; k.y = hand.y; } }
        else if (a.pose === 'fly' || a.pose === 'pull') { const e = Math.min(1, dt * 16); k.hand.x += (hand.x - k.hand.x) * e; k.hand.y += (hand.y - k.hand.y) * e; }
      });
      front();
      for (const k of [ks[1], ks[0]]) if (!live || k.alive) lineOf(k);
      if (live && m.loose) fall(m.loose, dt);
      if (live && m.item) prize(m.item);
      if (live) dash(dt, ks);
      for (const k of [ks[1], ks[0]]) if (!live || k.alive) {
        if (live) around(k);
        if (live && k.big) { g.save(); g.shadowColor = '#FF7A2B'; g.shadowBlur = 30; } kite(kiteOf(k.side), k.x, k.y, lean(k), live ? 0.45 + 0.55 * k.rise : 1); if (live && k.big) g.restore();
        if (live && m.phase === 'fight') badge(k);
      }
      if (live && m.pech) {
        const p = m.pech, s = 9 + Math.sin(time * 40) * 3; g.fillStyle = '#FFF3A6'; g.beginPath(); g.moveTo(p.x, p.y - s * 1.6); g.lineTo(p.x + s, p.y); g.lineTo(p.x, p.y + s * 1.6); g.lineTo(p.x - s, p.y); g.fill();
        if (!calm.matches && screen === 'play' && Math.random() < 0.35) sparks(p, '#FFD23A', 1);
      }
      if (live && m.phase === 'fight') for (const k of [m.p, m.r]) if (k.power === 'physics' && k.on > 0) { g.font = "22px 'Yatra One'"; g.fillStyle = '#FFFFFF'; ['F = ma', 'θ = 45°', '½ρv²', 'T = 2π√'].forEach((s, i) => g.fillText(s, k.x + Math.cos(time * 1.4 + i * 1.57) * 105 - 28, k.y + Math.sin(time * 1.4 + i * 1.57) * 62)); }
      if (lesson && LESSON[lesson.at].ring && !m.pech) { const pts = K.stringPoints(m.r, 10), q = pts[6], s = 30 + Math.sin(time * 6) * 8; g.strokeStyle = '#FF4F93'; g.lineWidth = 6; g.beginPath(); g.arc(q.x, q.y, s, 0, 7); g.stroke(); }
    } else front();
    words(dt);
    g.font = "21px 'Yatra One'"; g.textAlign = 'center'; g.lineJoin = 'round';
    yells = yells.filter((y) => (y.t += dt) < y.life);
    for (const y of yells) if (y.t > 0) { const w = g.measureText(y.text).width / 2 + 16 + edge; y.x = clamp(y.x, w, 1280 - w); g.globalAlpha = Math.min(1, (y.life - y.t) * 3); g.strokeStyle = '#2A0B2C'; g.lineWidth = 6; g.strokeText(y.text, y.x, y.y - y.t * 26); g.fillStyle = '#FFF3DC'; g.fillText(y.text, y.x, y.y - y.t * 26); }
    g.globalAlpha = 1; g.textAlign = 'left';
    pieces(dt);
    if (flash > 0) { g.fillStyle = `rgba(255,243,220,${flash * (calm.matches ? 0.15 : 0.55)})`; g.fillRect(0, 0, 1280, 720); flash -= dt * 4; }
  }
  function fall(f, dt) {
    turn += (f.side === 'p' ? -1.1 : 0.8) * dt;
    string([0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: f.x + Math.sin(i * 1.1 + time * 5) * i * 3 - i * f.vx * 0.05, y: f.y + 20 + i * 15 })));
    if (m.cutBy === 'p' || m.two) { g.strokeStyle = '#FFD23A'; g.lineWidth = 5; g.setLineDash([14, 10]); g.lineDashOffset = -time * 40; g.beginPath(); g.arc(f.x, f.y, 82, 0, 7); g.stroke(); g.setLineDash([]); }
    kite(kiteOf(f.side), f.x, f.y, turn - 0.36, 1);
  }
  function dash(dt, ks) {                                          // ghosts behind a diving kite
    for (const k of ks) if (k.act === 'dash') trail.push({ side: k.side, x: k.x, y: k.y, a: lean(k), t: 0.22 });
    trail = trail.filter((q) => (q.t -= dt) > 0); for (const q of trail) { g.globalAlpha = q.t * 2; kite(kiteOf(q.side), q.x, q.y, q.a, 1); } g.globalAlpha = 1;
  }
  function words(dt) {                                             // Gota! Phas gaya! 3 vaar!
    pops = pops.filter((q) => (q.t += dt) < 0.95); g.textAlign = 'center'; g.lineJoin = 'round';
    for (const q of pops) { const s = q.size * (1 + Math.max(0, 0.12 - q.t) * 6); g.font = `${q.size}px 'Yatra One'`; const w = g.measureText(q.text).width / 2 + 24 + edge; q.x = clamp(q.x, w, 1280 - w); g.globalAlpha = Math.min(1, (0.95 - q.t) * 4); g.font = `${s}px 'Yatra One'`; g.strokeStyle = '#2A0B2C'; g.lineWidth = 9; const y = Math.max(130, q.y - q.t * 46); g.strokeText(q.text, q.x, y); g.fillStyle = q.color; g.fillText(q.text, q.x, y); }
    g.globalAlpha = 1; g.textAlign = 'left';
  }
  function pieces(dt) {
    bits = bits.filter((b) => (b.t += dt) < b.life && b.y < 760);
    for (const b of bits) {
      if (b.slow) { b.vx *= 1 - dt * 1.6; b.vy *= 1 - dt * 1.6; b.vy += 50 * dt; } else if (!b.paper) b.vy += 420 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; g.fillStyle = b.color; g.globalAlpha = Math.min(1, (b.life - b.t) * 4);
      if (b.paper) { const w = b.s * Math.abs(Math.cos(b.t * 5 + b.paper)) + 1; g.beginPath(); g.moveTo(b.x, b.y - b.s); g.lineTo(b.x + w, b.y); g.lineTo(b.x, b.y + b.s); g.lineTo(b.x - w, b.y); g.fill(); } else g.fillRect(b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
    }
    g.globalAlpha = 1;
  }
  function duel(dt) {                                              // the versus card
    const t = 3.4 - vsT, e = 1 - Math.pow(1 - clamp(t / 0.4, 0, 1), 3), off = (1 - e) * 760;
    const half = (c, pts, dx) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y) : g.moveTo(x + dx, y))); g.fill(); };
    g.globalAlpha = 0.9; half(CAST[set.you].kite[0], [[-40, 150], [690, 150], [570, 570], [-40, 570]], -off); half(CAST[set.foe].kite[0], [[710, 150], [1320, 150], [1320, 570], [590, 570]], off); g.globalAlpha = 1;
    g.save(); g.beginPath(); g.rect(0, 40, 1280, 530); g.clip();
    const pose = (a, b) => (t > a && t < b ? 'win' : 'fly');
    Art.draw(g, set.you, pose(0.3, 1.2), { x: 300 - off, y: 620, t: time, k: 1.42, aim: -0.9 }); Art.draw(g, set.foe, pose(1.3, 2.6), { x: 980 + off, y: 620, t: time + 1, k: 1.42, flip: true, aim: -0.9 }); g.restore();
    g.fillStyle = '#FFF3DC'; g.beginPath(); g.moveTo(690, 130); g.lineTo(712, 130); g.lineTo(590, 590); g.lineTo(568, 590); g.fill();
    if (t < 0.4 && !calm.matches) shake = 6; pieces(dt);
  }
  function rooftopParty() {                                        // the ending: everybody on one roof
    const xs = [95, 250, 415, 850, 1015, 1180]; ORDER.forEach((id, i) => Art.draw(g, id, 'win', { x: xs[i], y: 630 - Math.abs(Math.sin(time * 5 + i)) * 12, flip: i > 2, t: time + i, k: 0.82 }));
    front(); kite(KITE.gold, 640 + Math.sin(time) * 60, 170 + Math.sin(time * 1.4) * 24, -0.36 + Math.sin(time) * 0.2, 1.25);
    if (Math.random() < 0.012) firework();
  }

  /* ---------- dials ---------- */
  let clockText = '';
  function hud() {
    const s = Math.ceil(Math.max(0, m.time)); let text = m.last ? 'Aakhri patang' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (m.endless) text = `${m.score.p} kaati`;
    if (text !== clockText) { $('clock').textContent = clockText = text; $('clock').className = m.last || m.endless ? 'words' : s <= 10 ? 'low' : ''; }
    for (const [side, id] of [['p', 'lifeP'], ['r', 'lifeR']]) { const e = $(id), h = Math.max(0, m[side].hp); e.firstElementChild.style.transform = `scaleX(${h / 100})`; e.className = 'life' + (h < 30 ? ' low' : h < 60 ? ' mid' : ''); }
    const s2 = sign(), want = lesson ? (LESSON[lesson.at].move === 'dheel' || LESSON[lesson.at].move === 'kheench' ? (lesson.at > 2 ? ANSWER[s2] : 'kheench') : LESSON[lesson.at].move) : helpful() ? ANSWER[s2] : '';
    for (const side of m.two ? SIDES : ['p']) for (const v of ['kheench', 'dheel', 'gota', 'power']) {
      const b = button(side, v); b.classList.toggle('hint', side === 'p' && want === v && (m.pech || v === 'gota') && !m.two);
      if (v === 'power') { b.lastElementChild.style.transform = `scaleY(${m[side].charge})`; b.classList.toggle('full', m[side].charge >= 1); }
    }
  }
  let edge = 0;                                               // how much of each side the window cuts off
  function layout() {
    const w = body.clientWidth, h = body.clientHeight, fit = Math.min(w / 1280, h / 720), fill = Math.max(w / 1280, h / 720);
    scale = Math.min(fill, fit * 1.16);                       // fill the window, but never crop away a player
    edge = Math.max(0, (1280 * scale - w) / 2 / scale); const dy = h - 720 * scale;
    stage.style.transform = `translate(${(w - 1280 * scale) / 2}px,${dy < 0 ? dy * 0.6 : dy / 2}px) scale(${scale})`;
    const px = Math.min(2560, Math.round(1280 * scale * Math.min(2, devicePixelRatio || 1)));
    if (cv.width !== px) { cv.width = px; cv.height = Math.round((px * 9) / 16); }
  }

  const STEP = 1 / 120; let tour = 0, cards = 0;
  function loop(now) { requestAnimationFrame(loop); frame(now); }      // asked for first, so one bad frame cannot stop the game
  function frame(now) {
    const dt = clamp((now - last) / 1000 || 0, 0, 0.05); last = now;
    if (screen !== 'pause') time += dt;
    if (screen === 'menu' && (tour += dt) > 9) { tour = 0; const c = PLACES[(PLACES.indexOf(view.city) + 1) % 4]; place(c, CITIES[c].start, true); }   // the menu travels between cities
    if (screen === 'pick') {
      if (step !== 'city') { const b = $('big'), bg = b.getContext('2d'); bg.clearRect(0, 0, 440, 560); Art.draw(bg, choice, Math.floor(time / 1.6) % 3 === 2 ? 'win' : 'fly', { x: 215, y: 566, t: time, k: 1.4, flip: step === 'foe' }); }
      if ((cards -= dt) < 0) { cards = 0.4; for (const b of $('cards').children) { const c = b.querySelector('canvas'); if (c) Art.face(c, b.dataset.id, b.dataset.id === choice ? 'win' : 'fly', time); } }
    }
    if (screen === 'tell' && lineAt) { const e = $('lineText'), f = e.dataset.full; if (typed < f.length) { const was = Math.floor(typed); typed += dt * 48; if (Math.floor(typed) !== was) { e.textContent = f.slice(0, Math.floor(typed)); if (Math.floor(typed) % 3 === 0) Sound.play('type'); } } }
    if (screen === 'vs') { vsT -= dt; if (vsT <= 0.4 && needed().some((i) => (want(i), !i.done))) vsT = 0.4; if (vsT <= 0) begin(); }     // a slow connection: the versus screen waits for the art
    if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').hidden = true;
    if (screen === 'play') {
      if (stop > 0) stop -= dt;
      else {
        acc += dt;
        while (acc >= STEP && screen === 'play') { acc -= STEP; K.step(m, input('p'), lesson ? STEP * 0.85 : STEP, m.two ? input('r') : NONE); const ev = m.events; m.events = []; ev.forEach(react); }
      }
      if (screen === 'play') {
        if (lesson && m.phase === 'fight') lessonRun(dt); coach(dt); Sound.rub(m.pech ? 0.5 : 0);
        for (const s in talk) if (talk[s] > 0 && (talk[s] -= dt) <= 0) $('say' + s).hidden = true;
        if (warnT > 0 && (warnT -= dt) <= 0) $('warn').hidden = true;
        if ((yellT -= dt) < 0) { yellT = m.pech ? 1.6 : 3.4; if (!m.pech && !lesson) yell(pick(CITIES[set.city].crowd)); }
      }
      if (m) hud();
    }
    shake = Math.max(0, shake - dt * 40);
    cv.style.transform = shake ? `translate(${(Math.random() - 0.5) * shake}px,${(Math.random() - 0.5) * shake}px) scale(1.012)` : '';
    draw(screen === 'pause' ? 0 : dt);
  }

  addEventListener('resize', layout); layout(); Sound.music = save.music; place('ahmedabad', 0); menu(); intro();
  window.kaataState = () => ({ screen, m, set, view, save, step, frame, lesson });          // for testing
  requestAnimationFrame(loop);
}
