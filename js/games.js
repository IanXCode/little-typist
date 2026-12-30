/* Little Typist — mini games. A game always uses the keys the player has learned so far,
   leans on the keys they find hard, and gets a little tougher each time they win. */

const GAME_GATE = 'home'; // games open once this level is passed
let game = null;

const PIRATE_FOES = ['g-rival', 'g-ghost', 'g-shark'];
const PIRATE_BOSSES = ['g-kraken', 'g-serpent'];
const PIRATE_LOOT = ['crown', 'diamond', 'necklace', 'pearl', 'ring', 'medal', 'treasure'];
const BASE_HEARTS = 5;
const REPAIR_COST = 10;
// What coins buy at the harbor. Each has a price per step.
const UPGRADES = {
  hull: { icon: 'hammer', cost: [30, 60, 100] },   // +1 heart each
  spy: { icon: 'telescope', cost: [25, 50, 80] },  // more time to find each key
  cannon: { icon: 'g-ball', cost: [40, 90] },      // a word typed with no slips fires bonus shots
};
// Ship colours (a colour shift of the same drawing). The first is free.
const PAINTS = [0, 170, 285, 75, 230];
const PAINT_COST = 25;
const MAX_RANK = 12;
// Voyages, easiest first. Each battle happens in a scene; later scenes are rougher:
// less time for each key, longer words, and enemies whose hits cost two hearts.
const VOYAGES = {
  bay: { scenes: ['day', 'day', 'day'], coin: 1, loot: 1 },
  storm: { scenes: ['day', 'storm', 'storm', 'storm'], coin: 1.5, loot: 1, need: ['bay', 2] },
  red: { scenes: ['day', 'storm', 'storm', 'red', 'red', 'red'], coin: 2, loot: 2, need: ['storm', 2] },
};
const SCENE = { day: { fuse: 1, word: 6, burst: 3 }, storm: { fuse: 0.9, word: 7, burst: 4 }, red: { fuse: 0.8, word: 8, burst: 4 } };
const voyageLeft = (d, k) => (VOYAGES[k].need ? Math.max(0, VOYAGES[k].need[1] - (d.vw[VOYAGES[k].need[0]] || 0)) : 0);

/* ---------- sounds: all made on the spot, no sound files ---------- */
const Snd = {
  buf: null,
  ac() { Sfx.ctx = Sfx.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (Sfx.ctx.state === 'suspended') Sfx.ctx.resume(); return Sfx.ctx; },
  noiseBuf() {
    if (this.buf) return this.buf;
    const ac = this.ac();
    this.buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = this.buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return this.buf;
  },
  // a burst of filtered noise: the raw material for booms, splashes, thunder and wind
  noise(o) {
    if (!Store.data.sound) return;
    try {
      const ac = this.ac(); const t = ac.currentTime + (o.at || 0);
      const src = ac.createBufferSource(); src.buffer = this.noiseBuf(); src.loop = true;
      const f = ac.createBiquadFilter(); f.type = o.type || 'lowpass'; f.Q.value = o.q || 0.8;
      f.frequency.setValueAtTime(o.from, t);
      if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(o.gain, t + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      src.connect(f).connect(g).connect(ac.destination);
      src.start(t, Math.random()); src.stop(t + o.dur + 0.05);
    } catch (e) { /* no audio */ }
  },
  slide(from, to, dur, type, gain, at) {
    if (!Store.data.sound) return;
    try {
      const ac = this.ac(); const t = ac.currentTime + (at || 0);
      const o = ac.createOscillator(); const g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(gain || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* no audio */ }
  },
  cannon() { this.noise({ from: 900, to: 90, dur: 0.32, gain: 0.5 }); this.slide(130, 40, 0.3, 'sine', 0.35); },
  boom() { this.noise({ from: 1600, to: 120, dur: 0.5, gain: 0.45 }); this.slide(90, 35, 0.45, 'triangle', 0.3); this.noise({ type: 'highpass', from: 2500, dur: 0.12, gain: 0.12 }); },
  splash() { this.noise({ type: 'bandpass', from: 2400, to: 700, dur: 0.45, gain: 0.3, q: 0.6 }); },
  hurt() { this.slide(420, 110, 0.35, 'square', 0.07); },
  coin(n) { for (let i = 0; i < (n || 1); i++) { Sfx.tone(1568, i * 0.09, 0.07, 'square', 0.05); Sfx.tone(2093, i * 0.09 + 0.05, 0.16, 'square', 0.05); } },
  whoosh() { this.noise({ type: 'bandpass', from: 300, to: 1800, dur: 1.1, gain: 0.14, attack: 0.4, q: 1.5 }); },
  roar() { this.slide(110, 55, 0.9, 'sawtooth', 0.16); this.slide(117, 50, 0.9, 'sawtooth', 0.12); this.noise({ from: 500, to: 150, dur: 0.9, gain: 0.2, attack: 0.15 }); },
  thunder() {
    this.noise({ type: 'highpass', from: 1800, dur: 0.12, gain: 0.25 });
    this.noise({ from: 400, to: 60, dur: 2.4, gain: 0.6, attack: 0.05, at: 0.05 });
    this.noise({ from: 160, to: 50, dur: 1.8, gain: 0.35, attack: 0.3, at: 0.9 });
  },
  sink() { this.slide(260, 60, 1.6, 'sine', 0.14); for (let i = 0; i < 7; i++) this.slide(300 + Math.random() * 500, 900 + Math.random() * 600, 0.09, 'sine', 0.06, 0.2 + i * 0.22); this.noise({ type: 'bandpass', from: 900, to: 200, dur: 1.8, gain: 0.2, attack: 0.3 }); },
  fanfare() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => Sfx.tone(f, i * 0.13, i === 6 ? 0.6 : 0.2, 'triangle', 0.12)); this.coin(4); },
  twang() { this.slide(260, 140, 0.12, 'triangle', 0.09); this.noise({ type: 'highpass', from: 2600, dur: 0.08, gain: 0.07 }); },
  thunk() { this.noise({ from: 900, to: 220, dur: 0.1, gain: 0.3 }); },
  pop() { this.slide(520, 170, 0.22, 'square', 0.05); this.noise({ type: 'highpass', from: 1800, dur: 0.16, gain: 0.1 }); },
  horn() { Sfx.tone(196, 0, 0.32, 'sawtooth', 0.05); Sfx.tone(262, 0.3, 0.5, 'sawtooth', 0.05); },
  jump() { this.slide(330, 720, 0.16, 'triangle', 0.1); },
  fall() { this.slide(520, 120, 0.4, 'sawtooth', 0.07); },
  crumble() { this.noise({ from: 1400, to: 200, dur: 0.35, gain: 0.3 }); this.noise({ type: 'highpass', from: 3000, dur: 0.1, gain: 0.1 }); },
  sizzle() { this.noise({ type: 'highpass', from: 2500, to: 6000, dur: 1.2, gain: 0.25, attack: 0.05 }); this.slide(700, 180, 0.7, 'square', 0.06); },
  alarm() { Sfx.tone(880, 0, 0.12, 'square', 0.05); Sfx.tone(880, 0.2, 0.12, 'square', 0.05); },
  bell() { Sfx.tone(880, 0, 0.9, 'sine', 0.1); Sfx.tone(1760, 0, 0.5, 'sine', 0.04); },
};
// Background sound that keeps going: sea, and in rough scenes rain and wind.
const Amb = {
  nodes: [], scene: null,
  loop(type, freq, gain, lfoHz, q) {
    const ac = Snd.ac();
    const src = ac.createBufferSource(); src.buffer = Snd.noiseBuf(); src.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 0.7;
    const g = ac.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(ac.destination);
    src.start(0, Math.random());
    this.nodes.push(src);
    if (lfoHz) { // swell up and down like waves or gusts
      const l = ac.createOscillator(); const lg = ac.createGain();
      l.frequency.value = lfoHz; lg.gain.value = gain * 0.7;
      l.connect(lg).connect(g.gain); l.start(); this.nodes.push(l);
    }
  },
  set(scene) {
    Music.set(scene);
    if (!Store.data.sound) scene = null;
    if (scene === this.scene) return;
    this.nodes.forEach(n => { try { n.stop(); } catch (e) { /* already stopped */ } });
    this.nodes = [];
    this.scene = scene;
    if (!scene) return;
    try {
      if (scene !== 'lava' && scene !== 'field') this.loop('lowpass', 480, scene === 'day' ? 0.035 : 0.07, 0.13);
      if (scene === 'storm') { this.loop('highpass', 3200, 0.03); this.loop('bandpass', 520, 0.05, 0.21, 2); }
      if (scene === 'field') this.loop('bandpass', 700, 0.018, 0.2, 0.8);
      if (scene === 'lava') { this.loop('lowpass', 110, 0.14, 0.4); this.loop('bandpass', 260, 0.05, 1.3, 3); }
      if (scene === 'red') { this.loop('bandpass', 300, 0.07, 0.17, 2); this.loop('lowpass', 90, 0.12, 0.31); }
    } catch (e) { this.scene = null; }
  },
};

function gameData(p) {
  p.games = p.games || {};
  const d = p.games.pirate || (p.games.pirate = { coins: 0, wins: 0, rank: 0, losses: 0, loot: [] });
  d.up = d.up || { hull: 0, spy: 0, cannon: 0 };
  d.paints = d.paints || [0];
  d.paint = d.paint || 0;
  d.loot = d.loot.filter(x => x !== 'coin');
  d.vw = d.vw || { bay: d.wins || 0, storm: 0, red: 0 };
  if (!VOYAGES[d.voyage] || voyageLeft(d, d.voyage)) d.voyage = 'bay';
  return d;
}
// The furthest the player has got: the passed main-path level that knows the most keys.
function gameLevel(p) {
  if (!p || !passedId(p, GAME_GATE)) return null;
  let best = null;
  LEVELS.forEach(lv => { if (!lv.bonus && passedId(p, lv.id) && (!best || lv.pool.length >= best.pool.length)) best = lv; });
  return best;
}
function gameStop() {
  if (!game) return;
  clearTimeout(game.fuse);
  (game.timers || []).forEach(clearTimeout);
  cancelAnimationFrame(game.raf);
  game = null;
  Amb.set(null);
}
const later = (fn, ms) => { const id = setTimeout(() => { if (game) fn(); }, ms); game.timers.push(id); return id; };

/* ---------- pirate battle ---------- */
function startPirate() {
  const p = Store.profile();
  const lv = gameLevel(p);
  if (!lv) return;
  gameStop();
  const d = gameData(p);
  const pool = lv.pool.replace(/[\n\b\t]/g, '');
  const typed = p.sessions.filter(s => s.total && s.lv !== 'bumps').slice(-10);
  const perKey = typed.length ? typed.reduce((a, s) => a + s.ms, 0) / typed.reduce((a, s) => a + s.total, 0) : 4000;
  const newest = LEVELS.filter(l => !l.bonus && l.mode === 'keys' && l.keys && passedId(p, l.id)).slice(-2).map(l => l.keys).join('');
  game = {
    type: 'pirate', stage: 'intro', timers: [], pool, shiftOk: lv.shiftOk, rank: d.rank,
    words: availableWords(pool).filter(w => w.text.length <= 8 && !w.text.includes(' ')), voyage: d.voyage,
    newest: newest.replace(/[\n\b\t ]/g, ''),
    // time to find each key: generous, based on the player's own speed, a bit shorter at higher ranks
    fuseMs: Math.round(Math.min(9000, Math.max(3000, perKey * 2.4)) * Math.max(0.6, 1 - d.rank * 0.035) * (1 + 0.15 * d.up.spy)),
    maxHearts: BASE_HEARTS + d.up.hull, bonusShots: d.up.cannon,
  };
  // a sunk ship is repaired at the harbor before the next voyage
  if (d.damaged) { game.repair = Math.min(d.coins, REPAIR_COST); d.coins -= game.repair; d.damaged = false; Store.save(); }
  ui.screen = 'game';
  render();
  window.scrollTo(0, 0);
  Voice.say([[t('pirateSay'), L()]]);
}
function pirateSail() {
  const g = game;
  const r = g.rank;
  const scenes = VOYAGES[g.voyage].scenes;
  const bosses = shuffle(PIRATE_BOSSES.slice());
  const foes = scenes.map((scene, i) => {
    const boss = i === scenes.length - 1 || (scenes.length >= 6 && i === 2);
    const pic = boss ? bosses[i === scenes.length - 1 ? 0 : 1] : i === 0 ? PIRATE_FOES[0] : PIRATE_FOES[Math.floor(Math.random() * PIRATE_FOES.length)];
    let hp = 7 + r + 2 * Math.min(i, 3) + (scene === 'red' ? 3 : 0);
    if (boss) hp = Math.round(hp * 1.4);
    // rough seas hit harder: storm bosses and everything in the red sea take two hearts
    return { art: pic, boss, scene, hp, max: hp, dmg: scene === 'red' || (scene === 'storm' && boss) ? 2 : 1 };
  });
  Object.assign(g, { stage: 'fight', hearts: g.maxHearts, right: 0, total: 0, t0: Date.now(), gained: 0, foeIdx: 0, busy: false, foes });
  Snd.bell(); Snd.whoosh();
  render();
  pirateNext();
}
// What to type next: a picture word, or a short burst of keys that leans on new and tricky keys.
function pirateChunk() {
  const g = game;
  const p = Store.profile();
  const sc = SCENE[g.foes[g.foeIdx].scene];
  const words = g.words.filter(w => w.text.length <= sc.word);
  if (words.length >= 6 && Math.random() < 0.55) {
    const w = words[Math.floor(Math.random() * words.length)];
    return { text: g.shiftOk && Math.random() < 0.25 ? cap(w.text) : w.text, word: w };
  }
  const keys = g.pool.replace(' ', '').split('');
  const weight = k => { const sc = keyScore(p.keys[k]); return 1 + 4 * (1 - (sc === null ? 0.6 : sc)) + (g.newest.includes(k) ? 2 : 0); };
  const sum = keys.reduce((a, k) => a + weight(k), 0);
  let text = '';
  while (text.length < sc.burst) {
    let x = Math.random() * sum;
    let c = keys.find(k => (x -= weight(k)) <= 0) || keys[0];
    if (text.endsWith(c)) continue;
    if (g.shiftOk && /[a-z]/.test(c) && Math.random() < 0.2) c = c.toUpperCase();
    text += c;
  }
  return { text };
}
function pirateNext() {
  const g = game;
  g.busy = false;
  g.chunk = pirateChunk();
  g.ci = 0;
  g.first = true;
  g.hint = false;
  g.clean = true;
  pirateDeck();
  const c = g.chunk;
  if (c.word) Voice.say([[c.word.text, c.word.lang], [c.word.entry[other(c.word.lang)], other(c.word.lang)]]);
  else Voice.say(sayKey(c.text[0]));
  pirateFuse(c.word ? 1800 : 600);
}
function pirateFuse(extra) {
  const g = game;
  clearTimeout(g.fuse);
  const ms = Math.round(g.fuseMs * SCENE[g.foes[g.foeIdx].scene].fuse) + (extra || 0);
  const bar = document.querySelector('#fuse span');
  if (bar) {
    bar.getAnimations().forEach(a => a.cancel());
    bar.animate([{ width: '100%' }, { width: '0%' }], { duration: ms, fill: 'forwards' });
  }
  g.fuse = setTimeout(() => {
    if (!game || game.stage !== 'fight' || game.busy) return;
    pirateMiss(); // too slow: they get a shot in
  }, ms);
}
function pirateDeck() {
  const g = game;
  const box = document.getElementById('deck');
  if (!box || !g.chunk) return;
  const c = g.chunk;
  const ch = c.text[g.ci] || c.text[c.text.length - 1];
  const cue = c.word
    ? `${pic(c.word.entry, 'md')}<div><div class="cue-main">${esc(c.text)}</div><div class="cue-sub">${esc(c.word.entry[other(c.word.lang)])}</div></div>`
    : `${pic(keyEntry(ch), 'md')}<div><div class="cue-main">${esc(keyLabel(ch))}</div></div>`;
  box.innerHTML = `<div class="card cue gcue">${cue}</div>
    <div class="gtype"><div class="tiles">${tilesHTML(c.text)}</div><div class="fuse" id="fuse"><span></span></div></div>
    <p class="hand" id="ghint">${g.hint ? handHint(ch) : '&nbsp;'}</p>`;
  box.querySelectorAll('.tile').forEach((el, i) => { if (i < g.ci) el.classList.add('done'); el.classList.toggle('cur', i === g.ci); });
}
function pirateHud() {
  const g = game;
  const h = document.getElementById('hearts');
  if (h) h.innerHTML = Array.from({ length: g.maxHearts }, (_, i) => `<span class="${i < g.hearts ? 'on' : ''}">♥</span>`).join('');
  const foe = g.foes && g.foes[g.foeIdx];
  const bar = document.querySelector('#foe .hp span');
  if (bar && foe) bar.style.width = Math.max(0, foe.shown / foe.max) * 100 + '%';
  const c = document.getElementById('gcoins');
  if (c) c.textContent = gameData(Store.profile()).coins + (g.gained || 0);
}
// A cannonball flying in an arc from one ship to the other, then a burst where it lands.
function pirateShot(fromId, toId, hit, done) {
  const sea = document.getElementById('sea');
  const a = document.getElementById(fromId);
  const b = document.getElementById(toId);
  if (!sea || !a || !b) { if (done) done(); return; }
  const s = sea.getBoundingClientRect();
  const ra = a.getBoundingClientRect();
  const rb = b.getBoundingClientRect();
  const x0 = ra.left - s.left + ra.width * (fromId === 'me' ? 0.8 : 0.2);
  const y0 = ra.top - s.top + ra.height * 0.55;
  let x1 = rb.left - s.left + rb.width * 0.5;
  let y1 = rb.top - s.top + rb.height * 0.55;
  if (!hit) { x1 += (toId === 'me' ? -1 : 1) * rb.width * 0.7; y1 += rb.height * 0.35; }
  const ball = document.createElement('div');
  ball.className = 'ball';
  ball.style.left = x0 + 'px';
  ball.style.top = y0 + 'px';
  ball.innerHTML = '<img src="assets/art/g-ball.webp" alt="">';
  sea.appendChild(ball);
  const dur = 480;
  Snd.cannon();
  ball.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${x1 - x0}px)` }], { duration: dur, easing: 'linear', fill: 'forwards' });
  ball.firstChild.animate([
    { transform: 'translateY(0) rotate(0)', easing: 'ease-out' },
    { transform: `translateY(${Math.min(0, y1 - y0) - 90}px) rotate(180deg)`, easing: 'ease-in' },
    { transform: `translateY(${y1 - y0}px) rotate(360deg)` },
  ], { duration: dur, fill: 'forwards' });
  setTimeout(() => {
    ball.remove();
    if (!document.body.contains(sea)) return;
    const boom = document.createElement('img');
    boom.className = 'boom';
    boom.src = `assets/art/${hit ? 'g-boom' : 'g-splash'}.webp`;
    boom.style.left = x1 + 'px';
    boom.style.top = y1 + 'px';
    sea.appendChild(boom);
    setTimeout(() => boom.remove(), 520);
    if (hit) Snd.boom(); else Snd.splash();
    if (hit) {
      b.classList.remove('hit');
      void b.offsetWidth;
      b.classList.add('hit');
    }
    if (done && game) done();
  }, dur);
}
function pirateMiss() {
  const g = game;
  const want = g.chunk.text[g.ci];
  if (g.first) Store.recordKey(Store.profile(), statKey(want), false);
  g.first = false;
  g.hint = true;
  g.clean = false;
  g.hearts -= g.foes[g.foeIdx].dmg;
  Sfx.bad();
  const hint = document.getElementById('ghint');
  if (hint) hint.innerHTML = handHint(want);
  const dead = g.hearts <= 0;
  if (dead) { g.busy = true; clearTimeout(g.fuse); }
  pirateShot('foe', 'me', true, () => {
    pirateHud();
    Snd.hurt();
    if (!dead) return;
    // the ship goes down, then it is towed to the harbor
    const me = document.getElementById('me');
    if (me) me.classList.add('sunk');
    const deck = document.getElementById('deck');
    if (deck) deck.innerHTML = '';
    Snd.sink();
    later(pirateLost, 1900);
  });
  if (!dead) pirateFuse(1200);
}
function gameKey(key) {
  const g = game;
  if (g && g.type === 'tower') return towerKey(key);
  if (g && g.type === 'goblin') return gobKey(key);
  if (!g || g.stage !== 'fight' || g.busy || !g.chunk) return;
  const want = g.chunk.text[g.ci];
  const tile = document.querySelector(`#deck .tile[data-i="${g.ci}"]`);
  if (key !== want) {
    if (tile) { tile.classList.remove('shake'); void tile.offsetWidth; tile.classList.add('shake'); }
    return pirateMiss();
  }
  g.total++;
  if (g.first) { g.right++; Store.recordKey(Store.profile(), statKey(want), true); }
  if (tile) { tile.classList.add(g.first ? 'done' : 'late'); tile.classList.remove('cur'); }
  const foe = g.foes[g.foeIdx];
  foe.hp--;
  pirateShot('me', 'foe', true, () => { foe.shown = Math.max(foe.hp, foe.shown - 1); pirateHud(); });
  g.ci++;
  g.first = true;
  g.hint = false;
  const endOfChunk = g.ci >= g.chunk.text.length;
  if (endOfChunk && g.clean && g.bonusShots && foe.hp > 0) {
    // lucky cannon: a word with no slips fires extra shots
    for (let i = 0; i < g.bonusShots && foe.hp > 0; i++) {
      foe.hp--;
      setTimeout(() => game === g && pirateShot('me', 'foe', true, () => { foe.shown = Math.max(foe.hp, foe.shown - 1); pirateHud(); }), 140 * (i + 1));
    }
  }
  if (foe.hp <= 0) { g.busy = true; clearTimeout(g.fuse); return later(pirateFoeDown, 620 + 140 * g.bonusShots); }
  if (endOfChunk) { g.busy = true; clearTimeout(g.fuse); Sfx.row(); return later(pirateNext, 380 + 140 * g.bonusShots); }
  Sfx.good();
  const next = document.querySelector(`#deck .tile[data-i="${g.ci}"]`);
  if (next) next.classList.add('cur');
  document.getElementById('ghint').innerHTML = '&nbsp;';
  if (!g.chunk.word) {
    Voice.say(sayKey(g.chunk.text[g.ci]));
    const cue = document.querySelector('#deck .gcue');
    const ch = g.chunk.text[g.ci];
    if (cue) cue.innerHTML = `${pic(keyEntry(ch), 'md')}<div><div class="cue-main">${esc(keyLabel(ch))}</div></div>`;
  }
  pirateFuse();
}
function pirateFoeDown() {
  const g = game;
  const foe = g.foes[g.foeIdx];
  g.stage = 'sail';
  g.gained += foe.max;
  foe.shown = 0;
  pirateHud();
  Snd.splash(); Snd.coin(3);
  const el = document.getElementById('foe');
  if (el) el.classList.add('sunk');
  const deck = document.getElementById('deck');
  if (deck) deck.innerHTML = '';
  if (g.foeIdx === g.foes.length - 1) return later(pirateWon, 1300);
  later(() => {
    g.foeIdx++;
    g.hearts = Math.min(g.maxHearts, g.hearts + 2); // a quick repair while sailing
    const next = g.foes[g.foeIdx];
    const newScene = next.scene !== foe.scene;
    render();
    const sea = document.getElementById('sea');
    sea.classList.add('sailing');
    Snd.whoosh();
    const line = next.boss ? 'pirateBoss' : newScene ? (next.scene === 'red' ? 'redAhead' : 'stormAhead') : 'sailOn';
    pirateBanner(t(line));
    if (line !== 'sailOn') Voice.say([[t(line), L()]]);
    if (next.boss) later(() => Snd.roar(), 900);
    if (newScene && next.scene !== 'day') later(() => { Snd.thunder(); pirateFlash(); }, 500);
    later(() => { g.stage = 'fight'; sea.classList.remove('sailing'); pirateNext(); }, 2400);
  }, 1300);
}
// Lightning: a flash, a bolt and thunder, every few seconds in rough seas.
function pirateFlash() {
  const sea = document.getElementById('sea');
  if (!sea) return;
  const bolt = sea.querySelector('.bolt');
  if (bolt) bolt.style.left = 15 + Math.random() * 65 + '%';
  sea.classList.remove('zap');
  void sea.offsetWidth;
  sea.classList.add('zap');
}
function pirateWeather() {
  const g = game;
  clearTimeout(g.weather);
  g.weather = setTimeout(() => {
    if (game !== g) return;
    const foe = g.foes && g.foes[g.foeIdx];
    if ((g.stage === 'fight' || g.stage === 'sail') && foe && foe.scene !== 'day') { pirateFlash(); Snd.thunder(); }
    pirateWeather();
  }, 4500 + Math.random() * 6000);
  g.timers.push(g.weather);
}
function pirateBanner(text) {
  const b = document.getElementById('banner');
  if (!b) return;
  b.textContent = text;
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}
function pirateEnd(won) {
  const g = game;
  const p = Store.profile();
  const d = gameData(p);
  clearTimeout(g.fuse);
  const v = VOYAGES[g.voyage];
  g.gained = Math.round(g.gained * v.coin);
  g.bonus = won ? Math.max(0, g.hearts) * 2 : 0;
  d.coins += g.gained + g.bonus;
  if (won) {
    d.wins++;
    d.vw[g.voyage] = (d.vw[g.voyage] || 0) + 1;
    d.losses = 0;
    d.rank = Math.min(MAX_RANK, d.rank + 1);
    g.loots = shuffle(PIRATE_LOOT.slice()).slice(0, v.loot);
    g.loots.forEach(x => d.loot.push(x));
    while (d.loot.length > 80) d.loot.shift();
    g.opened = Object.keys(VOYAGES).find(k => VOYAGES[k].need && VOYAGES[k].need[0] === g.voyage && d.vw[g.voyage] === VOYAGES[k].need[1]);
  } else {
    d.damaged = true;
    if (++d.losses >= 2) { d.losses = 0; d.rank = Math.max(0, d.rank - 1); } // two losses in a row: ease off a little
  }
  if (g.total) Store.recordSession(p, { t: Date.now(), lv: 'pirate', st: 'g', right: g.right, total: g.total, ms: Math.max(1000, Date.now() - g.t0) });
  Store.save();
  g.stage = won ? 'won' : 'lost';
  render();
  if (won) { Snd.fanfare(); confetti(); }
  Voice.say([[t(won ? 'pirateWin' : 'pirateLose'), L()]]);
}
const pirateWon = () => pirateEnd(true);
const pirateLost = () => pirateEnd(false);

function lootShelf(d) {
  const counts = {};
  d.loot.forEach(x => (counts[x] = (counts[x] || 0) + 1));
  return `<div class="loot"><span class="coins">${art('coin', '', 'sm')} <b>${d.coins}</b></span>${Object.keys(counts).map(k => `<span class="lt">${art(k, '', 'sm')}${counts[k] > 1 ? `<i>×${counts[k]}</i>` : ''}</span>`).join('')}</div>`;
}
function renderGame() {
  const g = game;
  const p = Store.profile();
  if (!g || !p) { ui.screen = 'map'; return render(); }
  if (g.type === 'tower') return renderTower();
  if (g.type === 'goblin') return renderGoblins();
  const d = gameData(p);
  const foe = g.foes && g.foes[g.foeIdx];
  const battle = g.stage === 'fight' || g.stage === 'sail';
  const scene = battle ? foe.scene : 'day';
  if (foe && foe.shown === undefined) foe.shown = foe.hp;
  let panel = '';
  if (g.stage === 'intro') {
    const pips = (n, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    const shop = Object.keys(UPGRADES).map(k => {
      const u = UPGRADES[k]; const n = d.up[k]; const cost = u.cost[n];
      return `<button class="shop ${cost === undefined ? 'max' : d.coins < cost ? 'poor' : ''}" data-act="pirate-buy" data-v="${k}" ${cost === undefined || d.coins < cost ? 'aria-disabled="true"' : ''}>
        ${art(u.icon, '', 'sm')}<span><b>${t('up_' + k)}</b><small>${t('up_' + k + '_d')}</small>${pips(n, u.cost.length)}</span>
        <em>${cost === undefined ? '✓' : `${art('coin', '', 'sm')}${cost}`}</em></button>`;
    }).join('');
    const paints = PAINTS.map((h, i) => {
      const own = d.paints.includes(i);
      return `<button class="paint ${d.paint === i ? 'sel' : ''} ${!own && d.coins < PAINT_COST ? 'poor' : ''}" data-act="pirate-paint" data-v="${i}" ${!own && d.coins < PAINT_COST ? 'aria-disabled="true"' : ''}>
        <img src="assets/art/g-ship.webp" alt="" style="filter:hue-rotate(${h}deg)">${own ? '' : `<em>${art('coin', '', 'sm')}${PAINT_COST}</em>`}</button>`;
    }).join('');
    panel = `<div class="gpanel harbor"><h2 class="big-h">${t('harbor')}</h2>
      <p class="how">${g.repair !== undefined ? `${art('hammer', '', 'sm')} ${g.repair ? t('repairLine', { n: g.repair }) : t('repairFree')}` : t('pirateHow')}</p>
      ${lootShelf(d)}
      <div class="shops">${shop}</div>
      <div class="paints"><b>${t('paint')}</b>${paints}</div>
      <div class="voys">${Object.keys(VOYAGES).map(k => {
        const left = voyageLeft(d, k);
        return `<button class="voy v-${k} ${d.voyage === k ? 'sel' : ''} ${left ? 'locked' : ''}" data-act="pirate-voy" data-v="${k}" ${left ? 'aria-disabled="true"' : ''}>
          <b>${left ? '🔒 ' : ''}${t('voy_' + k)}</b><small>${left ? t('voyLocked', { n: left, name: t('voy_' + VOYAGES[k].need[0]) }) : t('battles', { n: VOYAGES[k].scenes.length })}</small></button>`;
      }).join('')}</div>
      <button class="btn big primary" data-act="pirate-sail" data-primary>${t('pirateGo')} ↵</button></div>`;
  } else if (g.stage === 'won' || g.stage === 'lost') {
    panel = `<div class="gpanel">${g.stage === 'won' ? `<div class="prize">${g.loots.map(x => art(x, '', 'xl bob')).join('')}</div>` : ''}
      <h2 class="big-h">${t(g.stage === 'won' ? 'pirateWinShort' : 'pirateLoseShort')}</h2>
      <p class="how">${art('coin', '', 'sm')} +${g.gained + g.bonus} · ${t('score', { got: g.right, total: g.total })}</p>
      ${g.stage === 'lost' ? `<p class="how">${art('hammer', '', 'sm')} ${t('towed')}</p>` : ''}
      ${g.opened ? `<p class="how opened">${t('voyOpened', { name: t('voy_' + g.opened) })}</p>` : ''}${lootShelf(d)}
      <div class="row"><button class="btn big primary" data-act="pirate" data-primary>${t(g.stage === 'won' ? 'toHarbor' : 'toRepair')} ↵</button><button class="btn" data-act="map">${t('toMap')}</button></div></div>`;
  }
  $app.innerHTML = `${topbar(`${art('g-ship', '', 'sm')} ${t('pirateTitle')}`, 'map')}
    <main class="center play gplay">
      <div class="sea ${battle ? '' : 'calm'} sc-${scene}" id="sea">
        <span class="sun"></span><span class="cloud c4"></span><span class="cloud c5"></span><span class="cloud c1"></span><span class="cloud c2"></span><span class="cloud c3"></span>
        <div class="isle"><img src="assets/art/g-isle.webp" alt=""></div>
        <div class="wave w1"></div>
        ${battle ? `<div class="foe ${foe.boss ? 'boss' : ''}" id="foe"><img src="assets/art/${foe.art}.webp" alt=""><div class="hp"><span style="width:${(foe.shown / foe.max) * 100}%"></span></div>${foe.dmg > 1 ? `<span class="dmg">−${foe.dmg} ♥</span>` : ''}</div>` : ''}
        <div class="wave w2"></div>
        <div class="me ${g.stage === 'lost' ? 'gone' : ''}" id="me"><img src="assets/art/g-ship.webp" alt="" style="filter:hue-rotate(${PAINTS[d.paint]}deg)"><span class="crew">${avatarHTML(p.avatar)}</span></div>
        <div class="wave w3"></div>
        ${battle ? `<div class="hud"><span class="hearts" id="hearts"></span><span class="gc">${art('coin', '', 'sm')} <b id="gcoins"></b></span>
          <span class="foes">${g.foes.map((f, i) => `<i class="${i < g.foeIdx ? 'done' : i === g.foeIdx ? 'on' : ''}"></i>`).join('')}</span></div>` : ''}
        <div class="rain"></div><div class="flash"></div><div class="bolt"></div>
        <div class="banner" id="banner"></div>
        ${panel}
      </div>
      <div class="deck" id="deck"></div>
    </main>`;
  Amb.set(scene);
  if (battle) { pirateHud(); pirateWeather(); if (g.stage === 'fight') { pirateDeck(); if (!g.busy) pirateFuse(); } }
}
function pirateBuy(k) {
  const d = gameData(Store.profile());
  const cost = UPGRADES[k].cost[d.up[k]];
  if (cost === undefined || d.coins < cost) return Sfx.bad();
  d.coins -= cost; d.up[k]++;
  Store.save(); Snd.coin(3);
  startPirate();
}
function piratePaint(i) {
  const d = gameData(Store.profile());
  if (!d.paints.includes(i)) {
    if (d.coins < PAINT_COST) return Sfx.bad();
    d.coins -= PAINT_COST; d.paints.push(i); Snd.coin(3);
  }
  d.paint = i;
  Store.save();
  render();
}
function pirateVoyage(k) {
  const d = gameData(Store.profile());
  if (!VOYAGES[k] || voyageLeft(d, k)) return Sfx.bad();
  d.voyage = k; game.voyage = k;
  Store.save(); Sfx.good();
  render();
}
// The games shelf on the map.
function gamesHTML(p) {
  const open = !!gameLevel(p);
  const d = gameData(p);
  const gateN = LEVELS.findIndex(lv => lv.id === GAME_GATE) + 1;
  return `<h2 class="bonus-h">${t('games')}</h2>
    <div class="games"><button class="gm ${open ? '' : 'locked'}" data-act="pirate" ${open ? '' : 'aria-disabled="true"'}>
      <span class="gm-i">${art(open ? 'g-ship' : 'lock', '')}</span>
      <span class="gm-t"><b>${t('pirateTitle')}</b><small>${open ? `${art('coin', '', 'sm')} ${d.coins}` : t('bonusLocked', { n: gateN })}</small></span>
    </button>
    <button class="gm lavagm ${towerOpen(p) ? '' : 'locked'}" data-act="tower" ${towerOpen(p) ? '' : 'aria-disabled="true"'}>
      <span class="gm-i">${art(towerOpen(p) ? 'volcano' : 'lock', '')}</span>
      <span class="gm-t"><b>${t('towerTitle')}</b><small>${towerOpen(p) ? `${art('stairs', '', 'sm')} ${t('towerBest', { n: towerData(p).best })}` : t('bonusLocked', { n: LEVELS.findIndex(lv => lv.id === TOWER_GATE) + 1 })}</small></span>
    </button>
    <button class="gm gobgm ${gobOpen(p) ? '' : 'locked'}" data-act="goblin" ${gobOpen(p) ? '' : 'aria-disabled="true"'}>
      <span class="gm-i">${art(gobOpen(p) ? 'g-castle' : 'lock', '')}</span>
      <span class="gm-t"><b>${t('gobTitle')}</b><small>${gobOpen(p) ? `${art('diamond', '', 'sm')} ${gobData(p).points} · ${t('gobBest', { n: gobData(p).best })}` : t('bonusLocked', { n: LEVELS.findIndex(lv => lv.id === GOB_GATE) + 1 })}</small></span>
    </button></div>`;
}
