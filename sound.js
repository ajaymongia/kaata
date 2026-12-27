/* Kai Po Che! sound. Voices and music are recordings in audio/, small effects are made in the browser. */
(function () {
  let ctx = null, master, music, voices, fx, noise, wind, scrape, muted = false, musicOn = true, song = null, wantSong = null, owed = false, missed = false, opener = [], later = true;
  const D = window.Data, bufs = {}, wait = {}, talking = {};

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    ctx.onstatechange = () => { if (owed && ctx.state === 'running') { owed = false; Promise.all(OPENING.map((n) => load(n))).then(() => hail(ctx.currentTime + 0.12)); } };
    const bus = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const squash = ctx.createDynamicsCompressor(); squash.connect(ctx.destination);
    master = bus(muted ? 0 : 0.85, squash); music = bus(0.3, master); voices = bus(1, master); fx = bus(0.6, master);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    wind = loop('lowpass', 420, 0.05); scrape = loop('bandpass', 3400, 0);
    if (!later) rest();
  }
  function rest() {                                               // voices and music wait until the first screen has its pictures
    later = false; if (!ctx) return;
    D.ORDER.filter((id) => D.CAST[id].cut).forEach((id) => load(id));
    if (wantSong) theme(wantSong);
  }
  function load(name, tries = 3) {                                // a dropped download is asked for again
    if (!wait[name]) wait[name] = fetch('audio/' + name + '.mp3', { priority: OPENING.includes(name) ? 'high' : 'low' }).then((r) => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then((b) => ctx.decodeAudioData(b)).then((b) => (bufs[name] = b)).catch((e) => {
        window.kaataSoundError = name + ': ' + e; wait[name] = null;
        if (tries > 1) return new Promise((r) => setTimeout(r, 400)).then(() => load(name, tries - 1));
      });
    return wait[name];
  }

  function loop(type, freq, gain) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = 1.2; g.gain.value = gain;
    s.connect(f); f.connect(g); g.connect(fx); s.start(); return g;
  }
  function burst(at, len, type, from, to, gain) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = 1.4;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    s.connect(f); f.connect(g); g.connect(fx); s.start(at, Math.random()); s.stop(at + len);
  }
  function tone(at, len, type, from, to, gain) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.001, at + len);
    o.connect(g); g.connect(fx); o.start(at); o.stop(at + len);
  }
  function swell(t, len, freq, gain, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 0.8;
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(gain, t + len * 0.3); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f); f.connect(g); g.connect(fx); s.start(t); s.stop(t + len);
  }
  const dha = (t) => { tone(t, 0.3, 'sine', 150, 62, 0.9); burst(t, 0.05, 'bandpass', 1500, 700, 0.3); };
  const na = (t) => { tone(t, 0.09, 'triangle', 520, 380, 0.35); burst(t, 0.05, 'highpass', 2600, 2200, 0.22); };
  const dhol = (t, bars) => { for (let k = 0; k < bars; k++) [dha, 0, na, na, 0, na, dha, na].forEach((h, i) => h && h(t + (k * 8 + i) * 0.125)); };
  const thali = (t) => [0, 0.14, 0.28, 0.42, 0.62].forEach((d) => { tone(t + d, 0.5, 'triangle', 1870, 1850, 0.12); tone(t + d, 0.35, 'sine', 2930, 2900, 0.08); });

  const plays = {
    tug: (t) => burst(t, 0.16, 'bandpass', 500, 1700, 0.25),
    hit: (t) => { burst(t, 0.14, 'bandpass', 900, 4200, 0.5); tone(t, 0.16, 'triangle', 780, 1240, 0.3); na(t); },
    hurt: (t) => { burst(t, 0.14, 'bandpass', 2600, 700, 0.4); tone(t, 0.18, 'triangle', 420, 240, 0.3); },
    heavy: (t) => { tone(t, 0.32, 'sine', 170, 45, 1); burst(t, 0.2, 'lowpass', 2200, 300, 0.7); },
    block: (t) => { tone(t, 0.22, 'triangle', 300, 620, 0.35); tone(t + 0.03, 0.3, 'sine', 900, 760, 0.18); burst(t, 0.12, 'bandpass', 700, 300, 0.4); },
    wind: (t) => { burst(t, 0.42, 'bandpass', 300, 1500, 0.28); tone(t, 0.42, 'triangle', 200, 420, 0.12); }, dive: (t) => burst(t, 0.32, 'bandpass', 3200, 500, 0.6),
    got: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.055, 0.18, 'triangle', f, f, 0.25)),
    miss: (t) => tone(t, 0.2, 'square', 170, 90, 0.14),
    pech: (t) => { na(t); na(t + 0.11); dha(t + 0.22); },
    cut: (t) => { burst(t, 0.09, 'highpass', 5000, 2500, 0.7); tone(t, 0.25, 'sawtooth', 1500, 180, 0.2); dhol(t + 0.12, 2); thali(t + 0.3); swell(t + 0.1, 2.4, 1050, 0.35); },
    lost: (t) => { burst(t, 0.09, 'highpass', 5000, 2500, 0.6); tone(t + 0.05, 0.9, 'triangle', 620, 130, 0.3); swell(t + 0.2, 1.6, 600, 0.22); },
    win: (t) => { dhol(t, 4); thali(t); swell(t, 4, 1050, 0.4); },
    lose: (t) => [392, 349, 311, 262].forEach((f, i) => tone(t + i * 0.22, 0.34, 'triangle', f, f * 0.98, 0.3)),
    click: (t) => na(t), move: (t) => tone(t, 0.05, 'triangle', 700, 640, 0.18), back: (t) => tone(t, 0.09, 'triangle', 420, 300, 0.2),
    ready: (t) => [660, 880, 1320].forEach((f, i) => tone(t + i * 0.07, 0.16, 'triangle', f, f, 0.2)),
    power: (t) => { burst(t, 0.5, 'bandpass', 400, 5000, 0.5); tone(t, 0.5, 'sawtooth', 220, 1320, 0.16); dha(t + 0.35); },
    metro: (t) => { swell(t, 3.4, 240, 0.9, 0.6); for (let i = 0; i < 9; i++) burst(t + 0.5 + i * 0.24, 0.07, 'bandpass', 900, 500, 0.22); tone(t, 0.5, 'square', 392, 392, 0.05); },
    kabootar: (t) => { for (let i = 0; i < 16; i++) burst(t + i * 0.075 + Math.random() * 0.03, 0.06, 'bandpass', 700 + Math.random() * 500, 350, 0.35); },
    dhool: (t) => swell(t, 2.4, 520, 0.9, 0.5), patang: (t) => { swell(t, 1.2, 1500, 0.25, 1.5); burst(t, 0.5, 'bandpass', 2000, 900, 0.2); },
    vs: (t) => { dha(t); dha(t + 0.18); burst(t + 0.18, 0.4, 'highpass', 6000, 1800, 0.35); thali(t + 0.3); },
    type: (t) => tone(t, 0.025, 'square', 520 + Math.random() * 120, 500, 0.025), pop: (t) => { burst(t, 0.5, 'bandpass', 1800, 300, 0.3); tone(t, 0.12, 'sine', 180, 60, 0.4); }
  };

  /* The opening. Browsers keep a page silent until the first click or key, so the shout waits for that if it has to. */
  const OPENING = ['swoop', 'shout', 'cheer'];
  function take(name, at, from, len, gain, rate) {
    if (!bufs[name]) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[name]; s.playbackRate.value = rate || 1;
    g.gain.value = gain; s.connect(g); g.connect(voices); s.start(at, from, len); opener.push(s);
  }
  function hail(t) {                                              // the logo lands: drum, "Kai po che!", the crowd
    plays.heavy(t - 0.08); take('shout', t, 0.12, 1.34, 3); take('cheer', t + 0.7, 0.25, 3.2, 4.5); thali(t + 1.2);
    music.gain.setTargetAtTime(musicOn ? 0.1 : 0, t, 0.05); music.gain.setTargetAtTime(musicOn ? 0.3 : 0, t + 1.7, 0.5);
  }
  let lands = 0;
  const blocked = () => !ctx || ctx.state !== 'running';
  function opening(wait) {                                        // wait = seconds until the logo lands
    opener = []; lands = 0; owed = false; missed = blocked(); if (missed) return;
    const t = ctx.currentTime + 0.02; lands = t + wait;
    plays.patang(t); take('swoop', t, 0.42, 0.55, 7, 0.6);
    hail(lands);
  }
  function openingOver() {                                        // skipped before the logo landed: shout now
    if (missed) { missed = false; if (blocked()) owed = true; else hail(ctx.currentTime + 0.12); return; }      // not heard yet: shout at the first click
    if (!lands || ctx.currentTime >= lands) return;
    for (const s of opener) { try { s.stop(); } catch (e) {} }
    opener = []; lands = 0; music.gain.cancelScheduledValues(ctx.currentTime); hail(ctx.currentTime + 0.12);
  }

  /* One recorded line. late = seconds from now, gain and rate make a crowd out of single voices. */
  function clip(id, key, late, gain, rate) {
    const c = D.CAST[id], cut = c && c.cut && c.cut[key];
    if (!ctx || !cut) return null;
    const go = () => {
      if (!bufs[id]) return null;
      const s = ctx.createBufferSource(), g = ctx.createGain(), at = ctx.currentTime + (late || 0);
      s.buffer = bufs[id]; s.playbackRate.value = rate || 1; g.gain.value = gain || 1; s.connect(g); g.connect(voices);
      s.start(at, cut[0], cut[1] - cut[0]); return s;
    };
    if (bufs[id]) return go();
    if (key === 'intro') load(id).then(go);
    return null;
  }
  function say(id, key, late) {
    if (!ctx) return;
    if (talking[id]) { try { talking[id].stop(); } catch (e) {} }
    talking[id] = clip(id, key, late, key === 'intro' ? 1.1 : 1);
    music.gain.setTargetAtTime(musicOn ? 0.17 : 0, ctx.currentTime, 0.05); music.gain.setTargetAtTime(musicOn ? 0.3 : 0, ctx.currentTime + 1.6 + (late || 0), 0.4);
  }
  /* The whole neighbourhood shouts together. */
  function shout(key, late) {
    if (!ctx) return;
    const who = D.ORDER.filter((id) => D.CAST[id].cut);
    for (let i = 0; i < 9; i++) clip(who[i % who.length], key, (late || 0) + 0.04 + Math.random() * 0.34, 0.2 + Math.random() * 0.14, 0.86 + Math.random() * 0.34);
  }

  function theme(m) {                                             // m = [file, loop seconds, speed]
    wantSong = m;
    if (!ctx || later || (song && song.key === m.join())) return;
    const go = () => load(m[0]).then(() => {
      if (!bufs[m[0]] || wantSong !== m || (song && song.key === m.join())) return;
      if (song) { const old = song; old.g.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { try { old.s.stop(); } catch (e) {} }, 1200); song = null; }
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = bufs[m[0]]; s.loop = true; s.loopStart = 0.02; s.loopEnd = Math.min(m[1], s.buffer.duration); s.playbackRate.value = m[2] || 1;
      g.gain.setValueAtTime(0.001, ctx.currentTime); g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.5); s.connect(g); g.connect(music); s.start(0, 0.02);
      song = { s, g, key: m.join() };
    });
    if (wait[m[0]]) go(); else setTimeout(() => { if (wantSong === m) go(); }, 300);      // flicking through the cities does not fetch every song
  }

  window.Sound = {
    start, rest, say, shout, theme, opening, openingOver,
    get blocked() { return blocked(); },
    ready: () => (ctx ? Promise.all(OPENING.map((n) => load(n))).then(() => blocked() && new Promise((r) => { ctx.addEventListener('statechange', r, { once: true }); setTimeout(r, 250); })) : Promise.resolve()),
    play(name) { if (ctx && plays[name]) plays[name](ctx.currentTime + 0.01); },
    rub(v) { if (ctx) scrape.gain.setTargetAtTime(v * 0.12, ctx.currentTime, 0.05); },     // 0 is silent, 1 is a hard scrape
    hush(on) { if (ctx) { wind.gain.setTargetAtTime(on ? 0 : 0.05, ctx.currentTime, 0.1); music.gain.setTargetAtTime(!musicOn ? 0 : on ? 0.08 : 0.3, ctx.currentTime, 0.15); } },
    get muted() { return muted; },
    set muted(v) { muted = v; if (ctx) master.gain.setTargetAtTime(v ? 0 : 0.85, ctx.currentTime, 0.02); },
    get music() { return musicOn; },
    set music(v) { musicOn = v; if (ctx) music.gain.setTargetAtTime(v ? 0.3 : 0, ctx.currentTime, 0.1); },
    state: () => ({ ctx: ctx && ctx.state, loaded: Object.keys(bufs).filter((k) => bufs[k]), song: song && song.key, error: window.kaataSoundError })
  };
})();
