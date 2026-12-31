/* Little Typist — goblin defense.
   Goblins walk up the path from the right toward the castle on the left. Each one carries a key above
   its head. Type that key and the archer on the tower shoots it; a wrong key and the arrow misses.
   Waves keep coming, a little harder each time, until the castle falls. Points buy upgrades for the archer. */

const GOB_GATE = 'ei'; // opens once this level is passed
const GOB_TYPES = {
  goblin: { hp: 1, speed: 1, dmg: 1, pts: 1, size: 84 },
  club: { hp: 2, speed: 0.85, dmg: 2, pts: 2, size: 100 },
  armor: { hp: 3, speed: 0.7, dmg: 2, pts: 3, size: 96 },
  hob: { word: true, speed: 0.5, dmg: 4, pts: 6, size: 150 }, // the big one: type its whole word
};
const GOB_UP = {
  bow: { cost: [30, 60, 100], icon: 'g-arrow' },      // a hit pushes the goblin back
  fire: { cost: [40, 80, 120], icon: 'g-firearrow' }, // after a run of right keys, an arrow that hits two
  wall: { cost: [25, 50, 90], icon: 'wall' },         // more castle hearts
  mud: { cost: [30, 60, 100], icon: 'mud' },          // goblins walk slower
};
const FIRE_RUN = [0, 8, 6, 4];

function gobData(p) {
  p.games = p.games || {};
  const d = p.games.goblin || (p.games.goblin = { points: 0, best: 0, plays: 0, up: {} });
  Object.keys(GOB_UP).forEach(k => { d.up[k] = d.up[k] || 0; });
  return d;
}
const gobOpen = p => !!p && passedId(p, GOB_GATE) && !!gameLevel(p);

function startGoblins() {
  const p = Store.profile();
  if (!gobOpen(p)) return;
  gameStop();
  const lv = gameLevel(p);
  const d = gobData(p);
  const pool = lv.pool.replace(/[\n\b\t ]/g, '');
  const typed = p.sessions.filter(s => s.total && s.lv !== 'bumps').slice(-10);
  const perKey = typed.length ? typed.reduce((a, s) => a + s.ms, 0) / typed.reduce((a, s) => a + s.total, 0) : 4000;
  const newest = LEVELS.filter(l => !l.bonus && l.mode === 'keys' && l.keys && passedId(p, l.id)).slice(-2).map(l => l.keys).join('');
  game = {
    type: 'goblin', stage: 'intro', timers: [], pool, shiftOk: lv.shiftOk,
    words: availableWords(lv.pool).filter(w => w.text.length >= 3 && w.text.length <= 6 && !w.text.includes(' ')),
    newest: newest.replace(/[\n\b\t ]/g, ''),
    perKey: Math.min(5000, Math.max(600, perKey)),
    wave: Math.max(1, Math.floor(d.best / 2)), // returning players skip the slow start
    kb: { pool: lv.pool, shift: lv.shiftOk, nums: /[0-9!]/.test(lv.pool), full: /[\n\b]/.test(lv.pool) }, H: 440,
    maxHp: 8 + 2 * d.up.wall, gobs: [], queue: [], uid: 0,
  };
  game.hp = game.maxHp;
  ui.screen = 'game';
  render();
  window.scrollTo(0, 0);
  Voice.say([[t('gobSay'), L()]]);
}
// Where a goblin stands: x runs from 1 (far right, just off the field) down to 0 (the castle door).
function gobPos(g, x, lane) {
  return {
    x: 188 + x * (g.W - 188 + 60),
    y: g.H * 0.83 - Math.sin(x * Math.PI * 2.2) * g.H * 0.06 - x * g.H * 0.12 + (lane || 0),
  };
}
function gobPath() {
  const g = game;
  const f = document.getElementById('gfield');
  if (!f) return;
  g.W = f.clientWidth;
  g.H = f.clientHeight;
  const pts = Array.from({ length: 41 }, (_, i) => { const p = gobPos(g, i / 40 * 1.1 - 0.02); return `${p.x.toFixed(1)},${(p.y - 4).toFixed(1)}`; }).join(' ');
  document.getElementById('gpath').innerHTML = `<svg width="${g.W}" height="${g.H}"><polyline points="${pts}" fill="none" stroke="#c9a56b" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="#e6c98f" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/><polyline points="${pts}" fill="none" stroke="#d9b877" stroke-width="3" stroke-dasharray="3 26" stroke-linecap="round"/></svg>`;
}
function gobWave(n) {
  const list = [];
  const count = Math.min(26, 6 + Math.floor(n * 1.5));
  for (let i = 0; i < count; i++) {
    const r = Math.random();
    list.push(n >= 3 && r < Math.min(0.3, 0.06 * n) ? 'armor' : n >= 2 && r < Math.min(0.6, 0.15 * n) ? 'club' : 'goblin');
  }
  if (n === 1) list[list.length - 1] = 'club'; // a first look at a tougher one
  const hobs = n % 3 === 0 ? 1 + Math.floor(n / 9) : n > 6 && Math.random() < 0.4 ? 1 : 0;
  for (let i = 0; i < hobs; i++) list.splice(Math.floor(list.length * (0.5 + 0.5 * Math.random())), 0, 'hob');
  return list;
}
function gobStartWave() {
  const g = game;
  g.queue = gobWave(g.wave);
  g.stage = 'fight';
  g.spawnIn = 500;
  g.gap = g.perKey * Math.max(0.7, 1.7 * Math.pow(0.94, g.wave - 1));
  g.cross = Math.min(24000, Math.max(7000, g.perKey * 7)) / Math.min(2.2, 1 + 0.06 * (g.wave - 1)) * (1 + 0.1 * gobData(Store.profile()).up.mud);
  Snd.horn();
  Music.boost = Math.min(1.35, 1 + 0.025 * (g.wave - 1)); // a touch faster every wave
  gobBanner(t('gobWave', { n: g.wave }));
  gobHud();
}
function gobBusyKeys(g) {
  return g.gobs.filter(o => !o.dead).map(o => (o.word ? o.word.slice(o.ci) : o.need).toLowerCase()).join('');
}
function gobLetter(g) {
  const p = Store.profile();
  const busy = gobBusyKeys(g);
  let keys = g.pool.split('').filter(k => !busy.includes(k));
  if (!keys.length) keys = g.pool.split('');
  const weight = k => { const sc = keyScore(p.keys[k]); return 1 + 4 * (1 - (sc === null ? 0.6 : sc)) + (g.newest.includes(k) ? 2 : 0); };
  let x = Math.random() * keys.reduce((a, k) => a + weight(k), 0);
  const c = keys.find(k => (x -= weight(k)) <= 0) || keys[0];
  return g.shiftOk && /[a-z]/.test(c) && Math.random() < 0.12 ? c.toUpperCase() : c;
}
function gobSpawn(type) {
  const g = game;
  const T = GOB_TYPES[type];
  const o = { id: ++g.uid, type, x: 1, lane: Math.round((Math.random() - 0.5) * 30), hp: T.hp || 1, speed: T.speed * (0.92 + Math.random() * 0.16) };
  if (T.word) {
    const busy = gobBusyKeys(g);
    const ws = shuffle(g.words.slice());
    const w = ws.find(c => !busy.includes(c.text[0].toLowerCase())) || ws[0];
    if (w && g.words.length >= 6) { o.word = w.text; o.entry = w; }
    else { o.word = ''; while (o.word.length < 4) { const c = gobLetter(g).toLowerCase(); if (!o.word.endsWith(c)) o.word += c; } }
    o.ci = 0; o.need = o.word[0];
    Snd.roar();
    if (o.entry) Voice.say([[o.entry.text, o.entry.lang], [o.entry.entry[other(o.entry.lang)], other(o.entry.lang)]]);
  } else o.need = gobLetter(g);
  const el = document.createElement('div');
  el.className = `gob t-${type}`;
  el.id = 'gob-' + o.id;
  el.style.setProperty('--s', T.size + 'px');
  el.innerHTML = `<b class="gkey"></b><i class="gspr" style="animation-duration:${(0.55 / o.speed).toFixed(2)}s"></i>`;
  document.getElementById('gobs').appendChild(el);
  o.el = el;
  g.gobs.push(o);
  gobLabel(o);
  gobMove(o);
}
function gobLabel(o) {
  const k = o.el.querySelector('.gkey');
  if (o.word) k.innerHTML = o.word.split('').map((c, i) => `<u class="${i < o.ci ? 'done' : i === o.ci ? 'cur' : ''}">${esc(c)}</u>`).join('');
  else k.innerHTML = `<u class="cur">${esc(o.need)}</u>` + (o.hp > 1 ? `<s>${'♥'.repeat(o.hp)}</s>` : '');
}
function gobMove(o) {
  const g = game;
  const p = gobPos(g, o.x, o.lane);
  const s = GOB_TYPES[o.type].size;
  o.px = p.x; o.py = p.y;
  o.el.style.transform = `translate(${(p.x - s / 2).toFixed(1)}px,${(p.y - s).toFixed(1)}px)`;
  o.el.style.zIndex = 10 + Math.round(p.y);
}
const gobLive = g => g.gobs.filter(o => !o.dead && o.px < g.W - (o.word ? 60 : 16)).sort((a, b) => a.x - b.x);
function gobLoop() {
  const g = game;
  let last = performance.now();
  const step = now => {
    if (game !== g) return;
    const dt = Math.min(100, now - last);
    last = now;
    if (g.stage === 'fight') {
      if (g.queue.length && (g.spawnIn -= dt) <= 0) {
        const type = g.queue.shift();
        gobSpawn(type);
        g.spawnIn = g.gap * (type === 'hob' ? 1.8 : 0.8 + Math.random() * 0.4);
      }
      g.gobs.forEach(o => {
        if (o.dead) return;
        if (o.stun > 0) { o.stun -= dt; return; }
        o.x -= dt / g.cross * o.speed;
        gobMove(o);
        if (o.x <= 0) gobBreach(o);
      });
      const front = gobLive(g)[0];
      const sig = gobLive(g).map(o => o.id + o.need).join(' ') + g.missed;
      if (sig !== g.frontId) {
        g.frontId = sig;
        g.gobs.forEach(o => o.el.classList.toggle('front', o === front));
        gobDeck();
      }
      if (g.stage === 'fight' && !g.queue.length && !g.gobs.some(o => !o.dead)) gobCleared();
    }
    g.raf = requestAnimationFrame(step);
  };
  g.raf = requestAnimationFrame(step);
}
function gobGo() {
  const g = game;
  gobData(Store.profile()).plays++;
  Object.assign(g, { right: 0, total: 0, kills: 0, pts: 0, streak: 0, t0: Date.now(), wave0: g.wave, reload: 0 });
  g.stage = 'ready';
  render();
  gobStartWave();
  gobLoop();
}
function gobArcher(frame) {
  const a = document.getElementById('archer');
  if (a) a.style.backgroundPositionX = `calc(var(--a) * -${frame})`;
}
// Fly an arrow from the bow to a point on the field, then run `then`.
function gobArrow(tx, ty, fire, then) {
  const g = game;
  const n = (g.shot = (g.shot || 0) + 1);
  gobArcher(2);
  later(() => {
    gobArcher(3);
    Snd.twang();
    const box = document.getElementById('arrows');
    if (!box) return;
    const a = document.createElement('img');
    a.src = `assets/art/${fire ? 'g-firearrow' : 'g-arrow'}.webp`;
    a.className = 'arrow';
    box.appendChild(a);
    const sx = 196, sy = g.H * 0.86 - 238;
    const ang = Math.atan2(ty - sy, tx - sx) * 180 / Math.PI;
    const dist = Math.hypot(tx - sx, ty - sy);
    const ms = 110 + dist * 0.22;
    const mid = `translate(${(sx + tx) / 2}px,${(sy + ty) / 2 - dist * 0.08}px) rotate(${ang - 8}deg)`;
    a.animate([{ transform: `translate(${sx}px,${sy}px) rotate(${ang - 16}deg)` }, { transform: mid }, { transform: `translate(${tx}px,${ty}px) rotate(${ang + 8}deg)` }], { duration: ms, easing: 'linear', fill: 'forwards' });
    later(() => { then(a); }, ms);
    later(() => { if (g.shot === n) gobArcher(g.gobs.some(o => !o.dead) ? 1 : 0); }, 260);
  }, 60);
}
// One arrow's worth of damage. Returns true if the goblin is sent packing.
function gobDamage(o) {
  const g = game;
  if (o.word) { o.ci++; if (o.ci >= o.word.length) o.dead = true; else o.need = o.word[o.ci]; }
  else { o.hp--; if (o.hp <= 0) o.dead = true; else o.need = gobLetter(g); }
  if (o.dead) {
    const d = gobData(Store.profile());
    const pts = GOB_TYPES[o.type].pts;
    d.points += pts; g.pts += pts; g.kills++;
  } else {
    o.x = Math.min(0.98, o.x + 0.025 * gobData(Store.profile()).up.bow);
    o.stun = 260;
  }
  return o.dead;
}
function gobShow(o) {
  if (!o.el.isConnected) return;
  if (o.dead) {
    if (o.gone) return;
    o.gone = true;
    o.el.classList.add('poof');
    { const k = o.el.querySelector('.gkey'); if (k) k.remove(); }
    o.el.insertAdjacentHTML('beforeend', `<img class="puff" src="assets/art/g-poof.webp" alt=""><em class="gpts">+${GOB_TYPES[o.type].pts}</em>`);
    Snd.pop();
    later(() => { o.el.remove(); game.gobs = game.gobs.filter(x => x !== o); }, 520);
    gobHud();
  } else {
    gobLabel(o);
    gobMove(o);
    o.el.classList.remove('hit'); void o.el.offsetWidth; o.el.classList.add('hit');
    Snd.thunk();
  }
}
function gobKey(key) {
  const g = game;
  if (!g || g.stage !== 'fight' || key.length !== 1 || key === ' ') return;
  if (performance.now() < g.reload) return;
  const live = gobLive(g);
  if (!live.length) return;
  const o = live.find(x => x.need === key);
  g.total++;
  const pressed = kbKey(key);
  if (pressed) { pressed.classList.remove('hit', 'wrong'); void pressed.offsetWidth; pressed.classList.add(o ? 'hit' : 'wrong'); }
  if (o) {
    g.right++; g.streak++;
    if (g.missed) { g.missed = false; gobDeck(); }
    Store.recordKey(Store.profile(), statKey(key), true);
    const run = FIRE_RUN[gobData(Store.profile()).up.fire];
    const fire = run && g.streak % run === 0;
    const other2 = fire && live.find(x => x !== o);
    o.stun = 400;
    gobDamage(o);
    if (other2) { other2.stun = 400; gobDamage(other2); }
    gobArrow(o.px, o.py - GOB_TYPES[o.type].size * 0.5, fire, a => {
      a.remove();
      gobShow(o);
      if (other2) { gobShow(other2); Snd.boom(); }
    });
    gobStreak();
    return;
  }
  // wrong key: the arrow flies wide and sticks in the ground
  g.streak = 0;
  g.missed = true;
  g.reload = performance.now() + 420;
  if (live.length === 1) Store.recordKey(Store.profile(), statKey(live[0].need), false);
  const f = live[0];
  gobArrow(f.px + 40 + Math.random() * 70, f.py + 6 + Math.random() * 14, false, a => {
    a.classList.add('stuck');
    Sfx.bad();
    later(() => a.remove(), 900);
  });
  gobStreak();
  gobDeck();
}
function gobStreak() {
  const g = game;
  const run = FIRE_RUN[gobData(Store.profile()).up.fire];
  const el = document.getElementById('gfire');
  if (el && run) el.innerHTML = Array.from({ length: run }, (_, i) => `<i class="${i < g.streak % run ? 'on' : ''}"></i>`).join('');
}
function gobBreach(o) {
  const g = game;
  o.dead = true;
  g.hp = Math.max(0, g.hp - GOB_TYPES[o.type].dmg);
  g.streak = 0;
  Snd.boom(); Snd.hurt();
  const c = document.getElementById('gcastle');
  if (c) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  o.el.classList.add('poof');
  { const k = o.el.querySelector('.gkey'); if (k) k.remove(); }
  later(() => { o.el.remove(); g.gobs = g.gobs.filter(x => x !== o); }, 400);
  gobHud();
  gobStreak();
  if (g.hp <= 0) gobLost();
}
function gobHud() {
  const g = game;
  const d = gobData(Store.profile());
  const h = document.getElementById('ghp');
  if (h) { h.querySelector('i').style.width = (g.hp / g.maxHp) * 100 + '%'; h.querySelector('b').textContent = `${g.hp} / ${g.maxHp}`; h.classList.toggle('low', g.hp <= g.maxHp * 0.34); }
  const w = document.getElementById('gwave'); if (w) w.textContent = t('gobWave', { n: g.wave });
  const p = document.getElementById('gpts'); if (p) p.textContent = d.points;
  const c = document.getElementById('gcastle'); if (c) c.dataset.hurt = g.hp <= g.maxHp * 0.34 ? 2 : g.hp <= g.maxHp * 0.67 ? 1 : 0;
}
function gobBanner(text) {
  const b = document.getElementById('gbanner');
  if (!b) return;
  b.textContent = text;
  b.classList.remove('show'); void b.offsetWidth; b.classList.add('show');
}
function gobDeck() {
  const g = game;
  const box = document.getElementById('deck');
  if (!box) return;
  const front = g.stage === 'fight' && gobLive(g)[0];
  const hint = document.getElementById('ghint');
  if (hint) hint.innerHTML = front && g.missed ? `<b class="gk">${esc(front.need)}</b> ${handHint(front.need)}` : '&nbsp;';
  // on the keyboard: a gold ring on every key a goblin is carrying; after a miss the nearest one pulses
  box.querySelectorAll('.key.want, .key.target').forEach(e => e.classList.remove('want', 'target'));
  if (g.stage !== 'fight') return;
  gobLive(g).forEach(o => { const k = kbKey(o.need); if (k) k.classList.add('want'); });
  if (front && g.missed) { const k = kbKey(front.need); if (k) k.classList.add('target'); }
}
function gobCleared() {
  const g = game;
  const d = gobData(Store.profile());
  g.stage = 'between';
  const bonus = 4 + g.wave;
  d.points += bonus; g.pts += bonus;
  d.best = Math.max(d.best, g.wave);
  g.hp = Math.min(g.maxHp, g.hp + 1); // a little repair between waves
  Store.save();
  Snd.coin(3); Snd.bell();
  gobBanner(`${t('gobClear')}  +${bonus}`);
  gobArcher(0);
  gobHud();
  gobDeck();
  Voice.say([[t('gobClear'), L()]]);
  later(() => { g.wave++; gobStartWave(); }, 2800);
}
function gobLost() {
  const g = game;
  const p = Store.profile();
  g.stage = 'falling';
  cancelAnimationFrame(g.raf);
  Snd.sink();
  const c = document.getElementById('gcastle'); if (c) c.classList.add('fall');
  const a = document.getElementById('archer'); if (a) a.classList.add('fall');
  g.gobs.forEach(o => o.el.classList.add('cheer'));
  gobDeck();
  if (g.total) Store.recordSession(p, { t: Date.now(), lv: 'goblin', st: 'g', right: g.right, total: g.total, ms: Math.max(1000, Date.now() - g.t0) });
  Store.save();
  later(() => { g.stage = 'lost'; g.gobs = []; render(); Voice.say([[t('gobLose'), L()]]); }, 1700);
}
function gobBuy(k) {
  const d = gobData(Store.profile());
  const cost = GOB_UP[k] && GOB_UP[k].cost[d.up[k]];
  if (cost === undefined || d.points < cost) return Sfx.bad();
  d.points -= cost; d.up[k]++;
  Store.save(); Snd.coin(3);
  startGoblins();
}
function renderGoblins() {
  const g = game;
  const p = Store.profile();
  const d = gobData(p);
  const playing = !['intro', 'lost'].includes(g.stage);
  let panel = '';
  if (!playing) {
    const pips = (n, max) => `<span class="pips">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    const shop = Object.keys(GOB_UP).map(k => {
      const u = GOB_UP[k]; const n = d.up[k]; const cost = u.cost[n];
      return `<button class="shop ${cost === undefined ? 'max' : d.points < cost ? 'poor' : ''}" data-act="goblin-buy" data-v="${k}" ${cost === undefined || d.points < cost ? 'aria-disabled="true"' : ''}>
        ${art(u.icon, '', 'sm')}<span><b>${t('gup_' + k)}</b><small>${t('gup_' + k + '_d', { n: FIRE_RUN[Math.min(3, n + 1)] })}</small>${pips(n, u.cost.length)}</span>
        <em>${cost === undefined ? '✓' : `${art('diamond', '', 'sm')}${cost}`}</em></button>`;
    }).join('');
    const lost = g.stage === 'lost';
    panel = `<div class="tpanel gobpanel"><h2 class="big-h">${t(lost ? 'gobLoseShort' : 'gobTitle')}</h2>
      <p class="how">${lost ? `${t('gobWave', { n: g.wave })} · ${t('gobStats', { n: g.kills })} · ${art('diamond', '', 'sm')} +${g.pts}` : t('gobHow')}</p>
      <p class="how"><b>${t('gobShop')}</b> ${art('diamond', '', 'sm')} <b>${d.points}</b> · ${t('gobBest', { n: d.best })}</p>
      <div class="shops two">${shop}</div>
      <div class="row"><button class="btn big primary" data-act="${lost ? 'goblin' : 'goblin-go'}" data-primary>${t(lost ? 'again' : 'gobGo')} ↵</button>${lost ? `<button class="btn" data-act="map">${t('toMap')}</button>` : ''}</div></div>`;
  }
  $app.innerHTML = `${topbar(`${art('g-castle', '', 'sm')} ${t('gobTitle')}`, 'map')}
    <main class="center play gplay">
      <div class="gfield" id="gfield">
        <div class="gsun"></div><div class="cloud c1"></div><div class="cloud c2"></div>
        <div class="ghills"></div><div class="gland"></div>
        <div id="gpath"></div>
        ${[[30, 30], [58, 8], [84, 34], [44, 2], [72, 4]].map(([x, y]) => `<img class="tuft" style="left:${x}%;bottom:${y}%" src="assets/art/g-grass.webp" alt="">`).join('')}
        <img class="gcastle" id="gcastle" src="assets/art/g-castle.webp" alt="">
        <div class="archer" id="archer"></div>
        <div id="gobs"></div><div id="arrows"></div>
        ${playing ? `<div class="hud ghud"><span class="ghp" id="ghp"><u>♥</u><span class="bar"><i></i></span><b></b></span>
          <span class="gc" id="gwave"></span><span class="gc">${art('diamond', '', 'sm')} <b id="gpts"></b></span>
          ${d.up.fire ? `<span class="gc gfire" id="gfire" title="${t('gup_fire')}"></span>` : ''}</div>
          <div class="gbanner" id="gbanner"></div>` : ''}
        ${panel}
      </div>
      <div class="deck gobdeck" id="deck"><p class="hand" id="ghint">&nbsp;</p>${keyboardHTML(g.kb)}</div>
    </main>`;
  Amb.set('field');
  gobPath();
  if (playing) { g.gobs.forEach(o => document.getElementById('gobs').appendChild(o.el)); g.frontId = null; gobHud(); gobStreak(); gobDeck(); }
}
window.addEventListener('resize', () => { if (game && game.type === 'goblin') gobPath(); });
