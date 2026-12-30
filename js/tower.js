/* Little Typist — the lava tower.
   Every floor has three stones, each with a key on it. The right stones, floor by floor, spell the
   word shown below. Type the right key to jump up. A wrong key crumbles the stone and you drop a floor.
   The lava keeps rising, at a pace set from the player's own typing speed. */

const TOWER_GATE = 'to'; // opens once this level is passed
const FLOOR_H = 104;      // pixels between floors
const SLOT_X = [20, 50, 80];
const TOWER_MAX_RANK = 12;

function towerData(p) {
  p.games = p.games || {};
  return p.games.tower || (p.games.tower = { rank: 0, wins: 0, losses: 0, best: 0 });
}
const towerOpen = p => !!p && passedId(p, TOWER_GATE) && !!gameLevel(p);

// Keys next to each other on the keyboard: the ones most easily mixed up.
const NEAR = {};
KB_ROWS.forEach((row, r) => row.split('').forEach((k, c) => {
  NEAR[k] = [];
  [[r, c - 1], [r, c + 1], [r - 1, c], [r - 1, c + 1], [r + 1, c - 1], [r + 1, c]].forEach(([rr, cc]) => {
    const x = KB_ROWS[rr] && KB_ROWS[rr][cc];
    if (x) NEAR[k].push(x);
  });
}));

function startTower() {
  const p = Store.profile();
  if (!towerOpen(p)) return;
  gameStop();
  const lv = gameLevel(p);
  const d = towerData(p);
  const pool = lv.pool.replace(/[\n\b\t]/g, '');
  const typed = p.sessions.filter(s => s.total && s.lv !== 'bumps').slice(-10);
  const perKey = typed.length ? typed.reduce((a, s) => a + s.ms, 0) / typed.reduce((a, s) => a + s.total, 0) : 4000;
  const newest = LEVELS.filter(l => !l.bonus && l.mode === 'keys' && l.keys && passedId(p, l.id)).slice(-2).map(l => l.keys).join('');
  game = {
    type: 'tower', stage: 'intro', timers: [], pool, shiftOk: lv.shiftOk, rank: d.rank,
    words: availableWords(pool).filter(w => w.text.length <= 7 && !w.text.includes(' ')),
    newest: newest.replace(/[\n\b\t ]/g, ''),
    height: 16 + 3 * d.rank,
    // the lava climbs at a fraction of the player's own pace; the fraction grows with each tower won
    lavaSpeed: (1000 / Math.min(6000, Math.max(700, perKey))) * (0.42 + 0.035 * d.rank),
  };
  ui.screen = 'game';
  render();
  window.scrollTo(0, 0);
  Voice.say([[t('towerSay'), L()]]);
}
function towerChunk(g) {
  const p = Store.profile();
  if (g.words.length >= 6 && Math.random() < 0.6) {
    const w = g.words[Math.floor(Math.random() * g.words.length)];
    return { text: g.shiftOk && Math.random() < 0.2 ? cap(w.text) : w.text, word: w };
  }
  const keys = g.pool.replace(' ', '').split('');
  const weight = k => { const sc = keyScore(p.keys[k]); return 1 + 4 * (1 - (sc === null ? 0.6 : sc)) + (g.newest.includes(k) ? 2 : 0); };
  const sum = keys.reduce((a, k) => a + weight(k), 0);
  let text = '';
  while (text.length < 3) {
    let x = Math.random() * sum;
    const c = keys.find(k => (x -= weight(k)) <= 0) || keys[0];
    if (!text.endsWith(c)) text += c;
  }
  return { text };
}
// Two wrong stones for a floor: keyboard neighbours first, so finding the right key takes care.
function towerDecoys(g, ch) {
  const low = ch.toLowerCase();
  const usable = k => k !== low && k !== ' ' && g.pool.includes(k);
  const picks = shuffle((NEAR[low] || []).filter(usable));
  shuffle(g.pool.split('').filter(k => usable(k) && /[a-z]/.test(k) === /[a-z]/.test(low))).forEach(k => { if (!picks.includes(k)) picks.push(k); });
  shuffle(g.pool.split('').filter(usable)).forEach(k => { if (!picks.includes(k)) picks.push(k); });
  return picks.slice(0, 2).map(k => (isUpper(ch) && /[a-z]/.test(k) ? k.toUpperCase() : k));
}
function towerClimb() {
  const g = game;
  g.floors = [];
  g.chunks = [];
  while (g.floors.length < g.height) {
    const c = towerChunk(g);
    const ci0 = g.floors.length;
    g.chunks.push({ ...c, start: ci0 });
    c.text.split('').forEach((ch, i) => {
      const keys = shuffle([ch].concat(towerDecoys(g, ch)));
      g.floors.push({ ch, keys, right: keys.indexOf(ch), chunk: g.chunks.length - 1, ci: i });
    });
  }
  g.height = g.floors.length; // finish the last word
  Object.assign(g, { stage: 'climb', f: 0, top: 0, slot: 1, lava: -4.2, right: 0, total: 0, first: true, hint: false, busy: false, t0: Date.now(), hold: 3500, said: -1 });
  Snd.bell();
  render();
  towerAnnounce();
  towerLoop();
}
function towerAnnounce() {
  const g = game;
  const fl = g.floors[g.f];
  if (!fl) return;
  const c = g.chunks[fl.chunk];
  if (c.word) {
    if (g.said !== fl.chunk) Voice.say([[c.word.text, c.word.lang], [c.word.entry[other(c.word.lang)], other(c.word.lang)]]);
  } else Voice.say(sayKey(fl.ch));
  g.said = fl.chunk;
}
// The lava rises a little every frame; when it reaches the player's feet the climb is over.
function towerLoop() {
  const g = game;
  let last = performance.now();
  const step = now => {
    if (game !== g) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (g.stage === 'climb') {
      if (g.hold > 0) g.hold -= dt * 1000;
      else g.lava += g.lavaSpeed * dt * (1 + g.f / g.height * 0.35);
      const gap = g.f - g.lava;
      const el = document.getElementById('lava');
      if (el) el.style.height = 3000 + g.lava * FLOOR_H + 'px';
      const tw = document.getElementById('tower');
      if (tw) tw.classList.toggle('danger', gap < 1.6);
      Music.boost = gap < 1.6 ? 1.3 : 1; // the tune speeds up when the lava is close
      if (gap < 1.6 && !g.warned) { g.warned = true; Snd.alarm(); setTimeout(() => { g.warned = false; }, 1400); }
      const m = document.querySelector('#tmeter .lfill');
      if (m) m.style.height = Math.max(0, Math.min(100, (g.lava / g.height) * 100)) + '%';
      if (gap <= 0.12 && !g.busy) towerBurn();
    }
    g.raf = requestAnimationFrame(step);
  };
  g.raf = requestAnimationFrame(step);
}
function towerPlace(animate) {
  const g = game;
  const me = document.getElementById('climber');
  const world = document.getElementById('tworld');
  const view = document.getElementById('tower');
  if (!me || !world || !view) return;
  me.style.transition = animate === false ? 'none' : '';
  me.style.left = SLOT_X[g.slot] + '%';
  me.style.bottom = g.f * FLOOR_H + 'px';
  world.style.transform = `translateY(${g.f * FLOOR_H - view.clientHeight * 0.32}px)`;
}
function towerStones() {
  const g = game;
  const box = document.getElementById('stones');
  if (!box) return;
  let html = '';
  for (let i = Math.max(0, g.f - 3); i < Math.min(g.height, g.f + 6); i++) {
    const fl = g.floors[i];
    const state = i === g.f ? 'next' : i < g.f ? 'past' : 'far';
    fl.keys.forEach((k, s) => {
      if (i < g.f && s !== fl.right) return; // wrong stones below have crumbled away
      html += `<div class="stone ${state} ${i === g.f && g.hint && s === fl.right ? 'hint' : ''}" id="st-${i}-${s}" style="left:${SLOT_X[s]}%;bottom:${(i + 1) * FLOOR_H - 30}px"><b>${i < g.f ? '' : esc(SPECIAL_GLYPH[k] || k)}</b></div>`;
    });
  }
  box.innerHTML = html;
}
function towerDeck() {
  const g = game;
  const box = document.getElementById('deck');
  if (!box) return;
  const fl = g.floors[Math.min(g.f, g.height - 1)];
  const c = g.chunks[fl.chunk];
  const cue = c.word
    ? `${pic(c.word.entry, 'md')}<div><div class="cue-main">${esc(c.text)}</div><div class="cue-sub">${esc(c.word.entry[other(c.word.lang)])}</div></div>`
    : `${pic(keyEntry(fl.ch), 'md')}<div><div class="cue-main">${esc(keyLabel(fl.ch))}</div></div>`;
  box.innerHTML = `<div class="card cue gcue">${cue}</div><div class="tiles">${tilesHTML(c.text)}</div>
    <p class="hand" id="ghint">${g.hint ? handHint(fl.ch) : '&nbsp;'}</p>`;
  box.querySelectorAll('.tile').forEach((el, i) => { if (i < fl.ci) el.classList.add('done'); el.classList.toggle('cur', i === fl.ci); });
}
function towerDraw(animate) {
  const g = game;
  towerStones();
  towerPlace(animate);
  towerDeck();
  const n = document.getElementById('tfloor');
  if (n) n.textContent = `${g.f} / ${g.height}`;
  const m = document.querySelector('#tmeter .me');
  if (m) m.style.bottom = (g.f / g.height) * 100 + '%';
}
function towerKey(key) {
  const g = game;
  if (!g || g.stage !== 'climb' || g.busy) return;
  const fl = g.floors[g.f];
  if (key === fl.ch) {
    g.total++;
    if (g.first) { g.right++; Store.recordKey(Store.profile(), statKey(fl.ch), true); }
    g.slot = fl.right;
    g.f++;
    g.top = Math.max(g.top, g.f);
    g.first = true;
    g.hint = false;
    Snd.jump();
    const me = document.getElementById('climber');
    if (me) { me.classList.remove('hop'); void me.offsetWidth; me.classList.add('hop'); }
    if (g.f >= g.height) { g.busy = true; towerDraw(); return later(() => towerEnd(true), 900); }
    towerDraw();
    towerAnnounce();
    return;
  }
  // wrong key
  if (g.first) Store.recordKey(Store.profile(), statKey(fl.ch), false);
  g.first = false;
  g.busy = true;
  const s = fl.keys.indexOf(key);
  const me = document.getElementById('climber');
  const drop = () => {
    Snd.fall();
    if (g.f > 0) { g.f--; g.slot = g.f > 0 ? g.floors[g.f - 1].right : 1; } else g.lava += 0.7; // nowhere to fall: the lava jumps instead
    g.hint = true;
    g.first = false;
    if (me) { me.classList.remove('hop', 'wob'); void me.offsetWidth; me.classList.add('wob'); }
    towerDraw();
    later(() => { g.busy = false; towerAnnounce(); }, 380);
  };
  if (s >= 0) {
    // jump onto the wrong stone, it crumbles, and down we go
    Snd.jump();
    if (me) { me.style.left = SLOT_X[s] + '%'; me.style.bottom = (g.f + 1) * FLOOR_H + 'px'; }
    later(() => {
      const st = document.getElementById(`st-${g.f}-${s}`);
      if (st) st.classList.add('crumble');
      Snd.crumble();
      later(drop, 260);
    }, 280);
  } else { Sfx.bad(); drop(); }
}
function towerBurn() {
  const g = game;
  g.busy = true;
  g.stage = 'burn';
  Snd.sizzle();
  const me = document.getElementById('climber');
  if (me) me.classList.add('burn');
  const deck = document.getElementById('deck');
  if (deck) deck.innerHTML = '';
  later(() => towerEnd(false), 1500);
}
function towerEnd(won) {
  const g = game;
  const p = Store.profile();
  const d = towerData(p);
  cancelAnimationFrame(g.raf);
  g.coins = won ? g.height + Math.round(Math.min(10, Math.max(0, g.f - g.lava))) * 2 : Math.floor(g.top / 3);
  gameData(p).coins += g.coins; // one purse for all games: spend it at the pirate harbor
  d.best = Math.max(d.best, g.top);
  g.towerNo = d.rank + 1;
  if (won) { d.wins++; d.losses = 0; d.rank = Math.min(TOWER_MAX_RANK, d.rank + 1); }
  else if (++d.losses >= 2) { d.losses = 0; d.rank = Math.max(0, d.rank - 1); }
  if (g.total) Store.recordSession(p, { t: Date.now(), lv: 'tower', st: 'g', right: g.right, total: g.total, ms: Math.max(1000, Date.now() - g.t0) });
  Store.save();
  g.stage = won ? 'won' : 'lost';
  render();
  if (won) { Snd.fanfare(); confetti(); }
  Voice.say([[t(won ? 'towerWin' : 'towerLose'), L()]]);
}
function renderTower() {
  const g = game;
  const p = Store.profile();
  const d = towerData(p);
  const climbing = g.stage === 'climb' || g.stage === 'burn';
  let panel = '';
  if (g.stage === 'intro') {
    panel = `<div class="tpanel"><h2 class="big-h">${t('towerTitle')} ${d.rank + 1}</h2><p class="how">${t('towerHow')}</p>
      <p class="how">${art('stairs', '', 'sm')} ${t('towerFloors', { n: g.height })} · ${t('towerBest', { n: d.best })} · ${art('coin', '', 'sm')} ${gameData(p).coins}</p>
      <button class="btn big primary" data-act="tower-go" data-primary>${t('towerGo')} ↵</button></div>`;
  } else if (g.stage === 'won' || g.stage === 'lost') {
    panel = `<div class="tpanel">${art(g.stage === 'won' ? 'treasure' : 'fire', '', 'xl bob')}
      <h2 class="big-h">${t(g.stage === 'won' ? 'towerWinShort' : 'towerLoseShort')}</h2>
      <p class="how">${art('stairs', '', 'sm')} ${g.top} / ${g.height} · ${art('coin', '', 'sm')} +${g.coins} · ${t('score', { got: g.right, total: g.total })}</p>
      <div class="row"><button class="btn big primary" data-act="tower" data-primary>${t(g.stage === 'won' ? 'towerNext' : 'again')} ↵</button><button class="btn" data-act="map">${t('toMap')}</button></div></div>`;
  }
  const H = g.height || 20;
  const torches = Array.from({ length: Math.ceil(H / 4) + 1 }, (_, i) => `<span class="torch" style="bottom:${(i * 4 + 1.4) * FLOOR_H}px;left:${i % 2 ? 91 : 9}%"></span>`).join('');
  const marks = Array.from({ length: Math.floor(H / 5) }, (_, i) => `<span class="tmark" style="bottom:${(i + 1) * 5 * FLOOR_H - 22}px">${(i + 1) * 5}</span>`).join('');
  $app.innerHTML = `${topbar(`${art('tower', '', 'sm')} ${t('towerTitle')}`, 'map')}
    <main class="center play gplay">
      <div class="tower ${climbing ? '' : 'idle'}" id="tower">
        <div class="tworld" id="tworld">
          <div class="twall" style="height:${(H + 14) * FLOOR_H + 3000}px"></div>
          ${torches}${marks}
          <div class="tground"></div>
          ${climbing ? `<div class="ttop" style="bottom:${H * FLOOR_H - 30}px">${art('treasure', '')}${art('flag', '')}</div>` : ''}
          <div id="stones"></div>
          <div class="climber" id="climber">${avatarHTML(p.avatar)}</div>
          <div class="lava" id="lava" style="height:${3000 + (g.lava === undefined ? -4.2 : g.lava) * FLOOR_H}px"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="tglow"></div>
        ${climbing ? `<div class="hud"><span class="gc">${art('stairs', '', 'sm')} <b id="tfloor"></b></span></div>
          <div class="tmeter" id="tmeter"><span class="lfill"></span><span class="me"></span>${art('treasure', '', 'sm')}</div>` : ''}
        ${panel}
      </div>
      <div class="deck" id="deck"></div>
    </main>`;
  Amb.set('lava');
  if (climbing) towerDraw(false);
  else { g.f = g.f || 0; g.slot = 1; towerPlace(false); }
}
