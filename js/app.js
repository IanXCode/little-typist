/* Little Typist — screens and the typing game itself. */

const $app = document.getElementById('app');
const ui = { screen: 'profiles', adding: false, avatar: AVATARS[0], gateOk: false, gate: null, reportId: null, note: '', editing: false };
let run = null;
const keysDown = new Set();

const L = () => Store.data.lang;
const other = lang => (lang === 'en' ? 'id' : 'en');
function t(key, vars) {
  let s = TEXT[L()][key];
  if (typeof s === 'string' && vars) s = s.replace(/\{(\w+)\}/g, (m, k) => vars[k]);
  return s;
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const isUpper = c => c >= 'A' && c <= 'Z';
// characters that need Shift, and the key each one sits on
const SHIFTED = { '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=',
  '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/' };
const SHIFT_OF = {};
Object.keys(SHIFTED).forEach(c => (SHIFT_OF[SHIFTED[c]] = c));
// Enter, Backspace and Tab are kept as one character each, so they can sit inside a row of things to type
const SPECIAL = { Enter: '\n', Backspace: '\b', Tab: '\t' };
const SPECIAL_ID = { '\n': 'enter', '\b': 'back', '\t': 'tab' };
const SPECIAL_LABEL = { '\n': 'Enter', '\b': 'Backspace', '\t': 'Tab' };
const SPECIAL_GLYPH = { ' ': '␣', '\n': '↵', '\b': '⌫', '\t': '⇥' };
const keyId = k => SPECIAL_ID[k] || k;
const needsShift = c => isUpper(c) || c in SHIFTED;
const baseKey = c => (isUpper(c) ? c.toLowerCase() : SHIFTED[c] || c);
const isLetter = c => /^[a-z]$/i.test(c);
const keyEntry = k => ({ ...KEYINFO[isLetter(k) ? k.toLowerCase() : k], art: k === ' ' ? 'thumb' : isLetter(k) ? k.toLowerCase() : null });
const keyLabel = k => (k === ' ' ? t('spaceKey') : SPECIAL_LABEL[k] || k);
const cap = w => w[0].toUpperCase() + w.slice(1);
FINGER.shiftL = 0;
FINGER.shiftR = 7;
const shiftFor = c => (FINGER[baseKey(c)] < 4 ? 'shiftR' : 'shiftL');

// A drawn picture from assets/art, with an emoji only as a fallback if the file is missing.
function art(name, emoji, cls) {
  return `<span class="pic ${cls || ''}"><img src="assets/art/${name}.webp?v=3" alt="" data-e="${emoji || ''}" onerror="this.replaceWith(document.createTextNode(this.dataset.e))"></span>`;
}
function pic(entry, cls) {
  return entry.art ? art(entry.art, entry.emoji, cls) : `<span class="pic glyph ${cls || ''}">${esc(entry.emoji)}</span>`;
}
function avatarHTML(a) {
  return a && a.startsWith('av-') ? `<img class="av" src="assets/art/${a}.webp?v=2" alt="">` : esc(a || '');
}
const SPEAKER = on => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/>${on ? '<path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}</svg>`;
function levelTitle(lv) {
  if (lv.title) return lv.title[L()];
  return lv.keys.split('').map(keyLabel).join(' ' + t('and') + ' ');
}
function stars(n) {
  return `<span class="stars">${[1, 2, 3].map(i => `<span class="${i <= n ? 'on' : ''}">★</span>`).join('')}</span>`;
}
const passedId = (p, id) => !!(p.levels[id] || {}).passed;
// The main path opens one level at a time. Bonus levels all open together and are never needed for the next level.
function unlocked(p, i) {
  if (LEVELS[i].bonus) return passedId(p, BONUS_GATE);
  let j = i - 1;
  while (j >= 0 && LEVELS[j].bonus) j--;
  return j < 0 || passedId(p, LEVELS[j].id);
}
const MAIN_LAST = LEVELS.reduce((a, lv, i) => (lv.bonus ? a : i), 0);

/* ---------- top bar ---------- */
function topbar(title, backTo) {
  return `<header class="top">
    <div class="top-l">${backTo ? `<button class="btn ghost" data-act="${backTo}">← ${t('back')}</button>` : ''}</div>
    <div class="top-title">${title || ''}</div>
    <div class="top-r">
      <button class="btn ghost" data-act="lang" title="Bahasa / Language"><span class="langdot ${L()}"></span>${t('language')}</button>
      ${ui.screen === 'game' ? `<button class="btn ghost icon ${Store.data.music === false ? 'muted' : ''}" data-act="music" title="${t('music')}"><b class="note">♪</b></button>` : ''}
      <button class="btn ghost icon" data-act="sound" title="${Store.data.sound ? t('soundOn') : t('soundOff')}">${SPEAKER(Store.data.sound)}</button>
    </div>
  </header>`;
}

/* ---------- on-screen keyboard ---------- */
function keyboardHTML(opts) {
  opts = opts || {};
  const pool = opts.pool || '';
  const row = (keys, i) => `<div class="kb-row ${['rn', 'r0', 'r1', 'r2'][i]}">${keys.split('').map(k => {
    const cls = ['key', 'f' + FINGER[k]];
    const up = SHIFT_OF[k];
    if (k === 'f' || k === 'j') cls.push('bump');
    if (SPECIAL_ID[k]) cls.push('wide', SPECIAL_ID[k]);
    if (pool && !pool.includes(k) && !(up && pool.includes(up))) cls.push('off');
    if (opts.heat) cls.push(opts.heat(k));
    const upper = up && (!pool || pool.includes(up)) ? `<small class="up">${esc(up)}</small>` : '';
    return `<span class="${cls.join(' ')}" data-k="${esc(keyId(k))}">${upper}${esc(SPECIAL_LABEL[k] || k.toUpperCase())}</span>`;
  }).join('')}</div>`;
  const shift = side => `<span class="key shift f${FINGER[side]} ${opts.shift ? '' : 'off'} ${opts.heat ? opts.heat('shift') : ''}" data-k="${side}">Shift</span>`;
  const rows = (opts.full ? KB_FULL : KB_ROWS).map(row);
  rows[3] = rows[3].replace('<div class="kb-row r2">', '<div class="kb-row r2">' + shift('shiftL')).replace(/<\/div>$/, shift('shiftR') + '</div>');
  if (!opts.nums) rows.shift(); // the number row only shows once numbers are being taught
  return `<div class="kb ${opts.heat ? 'heat' : ''} ${opts.nums ? 'nums' : ''} ${opts.full ? 'full' : ''}">${rows.join('')}
    <div class="kb-row r3"><span class="key space f8 ${pool && !pool.includes(' ') ? 'off' : ''}" data-k=" ">${t('spaceKey')}</span></div>
  </div>`;
}
// Two drawn hands. Each finger has the same colour as the keys it presses, and the finger to use lights up.
function handsHTML() {
  const finger = (f, x, h) => `<g class="finger fc${f}" data-f="${f}"><rect x="${x}" y="${118 - h}" width="34" height="${h + 40}" rx="17"/><circle cx="${x + 17}" cy="${118 - h + 17}" r="8"/></g>`;
  const hand = fs => `${finger(fs[0], 20, 62)}${finger(fs[1], 60, 88)}${finger(fs[2], 100, 100)}${finger(fs[3], 140, 86)}
    <g transform="rotate(38 200 150)"><g class="finger fc8" data-f="8"><rect x="183" y="78" width="34" height="90" rx="17"/><circle cx="200" cy="95" r="8"/></g></g>
    <rect class="palm" x="16" y="106" width="166" height="78" rx="34"/>`;
  return `<div class="hands"><svg viewBox="0 0 560 190" role="img" aria-label="">
      <g>${hand([0, 1, 2, 3])}</g><g transform="translate(560 0) scale(-1 1)">${hand([7, 6, 5, 4])}</g>
    </svg><div class="hands-l"><span class="lh">${t('leftHand')}</span><span class="rh">${t('rightHand')}</span></div></div>`;
}
function kbKey(k) {
  const id = keyId(k);
  return [...document.querySelectorAll('.kb .key')].find(e => e.dataset.k === id) || null;
}
function setTarget(keys) {
  document.querySelectorAll('.kb .key.target').forEach(e => e.classList.remove('target'));
  document.querySelectorAll('.hands .finger.act').forEach(e => e.classList.remove('act'));
  (keys || []).forEach(k => {
    const e = kbKey(k);
    if (e) e.classList.add('target');
    document.querySelectorAll(`.hands .finger[data-f="${FINGER[k]}"]`).forEach(f => f.classList.add('act'));
  });
  placeTips(keys);
}
// Fingertip dots resting on the home keys. When a key is away from home, that one
// fingertip travels from its home key to the key and back, while the others stay put.
const HOME = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
const awayFromHome = k => FINGER[k] < 8 && HOME[FINGER[k]] !== k;
function placeTips(keys) {
  const kb = document.querySelector('.play .kb');
  if (!kb) return;
  let box = kb.querySelector('.tips');
  if (!box) { box = document.createElement('div'); box.className = 'tips'; kb.appendChild(box); }
  const r = kb.getBoundingClientRect();
  const pos = k => { const b = kbKey(k).getBoundingClientRect(); return { x: b.left - r.left - kb.clientLeft + b.width / 2, y: b.top - r.top - kb.clientTop + b.height * 0.88 }; };
  box.innerHTML = HOME.map((h, f) => {
    const p = pos(h);
    const to = (keys || []).find(k => FINGER[k] === f && k !== h);
    const q = to && pos(to);
    return `<span class="tip fc${f} ${q ? 'reach' : ''}" style="left:${p.x}px;top:${p.y}px;${q ? `--dx:${q.x - p.x}px;--dy:${q.y - p.y}px` : ''}"></span>`;
  }).join('');
}
const targetsFor = ch => (needsShift(ch) ? [baseKey(ch), shiftFor(ch)] : [ch]);
function flashKey(k, cls) {
  const e = kbKey(k);
  if (!e) return;
  e.classList.remove('hit', 'wrong');
  void e.offsetWidth;
  e.classList.add(cls);
}
function handHint(k) {
  const f = FINGER[baseKey(k)];
  if (f === undefined) return '';
  if (f === 8) return `<b>${t('thumb')}</b>`;
  const left = f < 4;
  const name = t('fingers')[left ? f : 7 - f];
  return `${needsShift(k) ? t('holdShift') + ' + ' : ''}<b class="${left ? 'lh' : 'rh'}">${left ? t('leftHand') : t('rightHand')}</b> · <b class="fname fc${f}">${name}</b>`;
}

/* ---------- screens ---------- */
function render() {
  document.documentElement.lang = L();
  if (ui.screen === 'profiles') return renderProfiles();
  if (ui.screen === 'map') return renderMap();
  if (ui.screen === 'report') return renderReport();
  if (ui.screen === 'level') return renderLevel();
  if (ui.screen === 'game') return renderGame();
}

function avatarGrid(sel) {
  return `<div class="avatars">${AVATARS.map(a => `<button type="button" class="avatar ${a === sel ? 'sel' : ''}" data-act="avatar" data-v="${a}">${avatarHTML(a)}</button>`).join('')}</div>`;
}

function renderProfiles() {
  const ps = Store.data.profiles;
  const form = `<form class="card newp" data-form="newp">
      <button class="btn listen" type="button" data-act="listen">${SPEAKER(true)} ${t('listen')}</button>
      <label>${t('yourName')}<input name="name" maxlength="16" autocomplete="off" required></label>
      <div class="lbl">${t('pickPicture')}</div>
      ${avatarGrid(ui.avatar)}
      <div class="row">
        <button class="btn big primary" type="submit">${t('start')}</button>
        ${ps.length ? `<button class="btn" type="button" data-act="cancel-new">${t('cancel')}</button>` : ''}
      </div>
    </form>`;
  $app.innerHTML = `${topbar('')}
    <main class="center">
      <div class="hero">
        <span class="mascot"><img src="assets/art/mascot.webp?v=2" alt="" data-e="🦄" onerror="this.replaceWith(document.createTextNode(this.dataset.e))"></span>
        <h1 class="logo">Little <span>Typist</span></h1>
        <p class="tag">${t('tagline')}</p>
      </div>
      ${ui.adding || !ps.length ? form : `
        <h2>${t('whoPlays')}</h2>
        <div class="players">
          ${ps.map(p => `<button class="player" data-act="pick" data-v="${p.id}"><span class="pa">${avatarHTML(p.avatar)}</span><span>${esc(p.name)}</span></button>`).join('')}
          <button class="player add" data-act="new"><span class="pa">＋</span><span>${t('newPlayer')}</span></button>
        </div>`}
      <button class="btn ghost parents" data-act="report">${t('parents')}</button>
    </main>`;
  const inp = $app.querySelector('input[name=name]');
  if (inp) inp.focus();
  Voice.say([[t(inp ? 'nameSay' : 'whoPlays'), L()]]);
}

function renderMap() {
  const p = Store.profile();
  if (!p) { ui.screen = 'profiles'; return render(); }
  let nextIdx = LEVELS.findIndex(lv => !lv.bonus && !passedId(p, lv.id));
  const tile = (lv, i) => {
    const st = p.levels[lv.id] || {};
    const open = unlocked(p, i);
    return `<button class="lv ${open ? '' : 'locked'} ${i === nextIdx ? 'next' : ''} ${st.passed ? 'done' : ''} ${lv.bonus ? 'bonus' : ''}" data-act="level" data-v="${i}" ${open ? '' : `aria-disabled="true" title="${t('locked')}"`}>
            <span class="lv-n">${i + 1}</span>
            <span class="lv-i">${!open ? art('lock', '') : lv.mode === 'keys' && lv.keys ? pic(keyEntry(lv.keys[0])) : art(lv.icon[0], lv.icon[1])}</span>
            <span class="lv-t">${esc(levelTitle(lv))}</span>
            ${stars(st.stars || 0)}
          </button>`;
  };
  const gateN = LEVELS.findIndex(lv => lv.id === BONUS_GATE) + 1;
  $app.innerHTML = `${topbar(`<span class="tav">${avatarHTML(p.avatar)}</span> ${t('hello', { name: esc(p.name) })}`, 'profiles')}
    <main>
      ${nextIdx === -1 ? `<p class="alldone">${art('trophy', '', 'sm')} ${t('allDone')}</p>` : ''}
      ${gamesHTML(p)}
      <h2 class="bonus-h">${t('levels')}</h2>
      <div class="path">${LEVELS.map((lv, i) => (lv.bonus ? '' : tile(lv, i))).join('')}</div>
      <h2 class="bonus-h">${art('star', '', 'sm')} ${t('bonusTitle')}</h2>
      <p class="bonus-p">${t('bonusNote')}${passedId(p, BONUS_GATE) ? '' : ` <b>${t('bonusLocked', { n: gateN })}</b>`}</p>
      <div class="path">${LEVELS.map((lv, i) => (lv.bonus ? tile(lv, i) : '')).join('')}
      </div>
    </main>`;
  const nx = $app.querySelector('.lv.next');
  if (nx && nx.getBoundingClientRect().bottom > window.innerHeight) nx.scrollIntoView({ block: 'center' });
}

/* ---------- building the prompts for a stage ---------- */
function availableWords(pool) {
  const out = [];
  for (const entry of WORDS) for (const lang of ['en', 'id']) {
    const text = entry[lang];
    if (ART_LIST.has(entry.art) && text.length >= 2 && text.length <= 12 && text.split('').every(c => pool.includes(c))) out.push({ text, lang, entry });
  }
  return out;
}
function pickWords(list, n) {
  // alternate languages where we can, never repeat a word in one round
  const by = { en: shuffle(list.filter(w => w.lang === 'en')), id: shuffle(list.filter(w => w.lang === 'id')) };
  const out = [];
  let lang = L();
  while (out.length < n && (by.en.length || by.id.length)) {
    const src = by[lang].length ? by[lang] : by[other(lang)];
    const w = src.shift();
    if (!out.some(o => o.text === w.text)) out.push(w);
    lang = other(lang);
  }
  return out;
}
function letterRow(pool, fresh, len) {
  const letters = pool.replace(/[ \n\b\t]/g, '');
  let s = '';
  while (s.length < len) {
    let c;
    if (fresh.length && Math.random() < 0.65) c = fresh[Math.floor(Math.random() * fresh.length)];
    else c = pool[Math.floor(Math.random() * pool.length)];
    if (c === ' ' && (s.length === 0 || s.length === len - 1 || s.endsWith(' '))) c = letters[Math.floor(Math.random() * letters.length)];
    if (s.length >= 2 && s[s.length - 1] === c && s[s.length - 2] === c) continue;
    s += c;
  }
  return s;
}
const canType = (text, lv) => text.split('').every(c => (isUpper(c) ? lv.shiftOk && lv.pool.includes(c.toLowerCase()) : lv.pool.includes(c)));
function pickSentences(lv, n) {
  const all = [];
  SENTENCES.forEach(([en, id]) => {
    if (canType(en, lv)) all.push({ text: en, lang: 'en', tr: id });
    if (canType(id, lv)) all.push({ text: id, lang: 'id', tr: en });
  });
  const wanted = c => (lv.prefer || '').includes(c);
  const by = lang => shuffle(all.filter(x => x.lang === lang)).sort((a, b) => b.text.split('').some(wanted) - a.text.split('').some(wanted));
  const pools = { en: by('en'), id: by('id') };
  const out = [];
  let lang = L();
  while (out.length < n && (pools.en.length || pools.id.length)) {
    const src = pools[lang].length ? pools[lang] : pools[other(lang)];
    const x = src.shift();
    out.push({ text: x.text, sentence: x });
    lang = other(lang);
  }
  return out;
}
function buildPrompts(lv, stage) {
  const fresh = lv.keys.split('');
  if (stage === 'meet') return lv.shift ? ['J', 'F', 'K', 'D'].map(k => ({ text: k.repeat(3), meet: k })) : fresh.map(k => ({ text: k.repeat(3), meet: k }));
  const words = availableWords(lv.pool);
  if (lv.mode === 'sentences') return pickSentences(lv, stage === 'test' ? 3 : 4);
  if (lv.mode === 'words') return pickWords(words, stage === 'test' ? 5 : 6).map(w => ({ text: lv.caps ? cap(w.text) : w.text, word: w }));
  const rows = stage === 'test' ? 3 : 4;
  const prompts = [];
  if (lv.shift) {
    // big and small letters mixed, always at least two big ones in a row
    for (let i = 0; i < rows; i++) {
      const row = letterRow(lv.pool.replace(' ', ''), [], 4).split('').map(c => (Math.random() < 0.5 ? c.toUpperCase() : c));
      row[0] = row[0].toUpperCase(); row[2] = row[2].toUpperCase();
      prompts.push({ text: row.join('') });
    }
    if (stage === 'practice') pickWords(words, 2).forEach(w => prompts.push({ text: cap(w.text), word: w }));
    return prompts;
  }
  // make sure every new key shows up early in the first row
  for (let i = 0; i < rows; i++) {
    let text = letterRow(lv.pool, fresh, 5);
    if (i === 0 && fresh.length) text = shuffle(fresh.concat(letterRow(lv.pool, fresh, 5 - fresh.length).split(''))).join('').replace(/^ | $/g, fresh[0]);
    prompts.push({ text });
  }
  if (lv.samples) {
    // little real-life snippets that use the new keys, like 3:45 or (hi)
    shuffle(lv.samples.slice()).slice(0, stage === 'test' ? 2 : 3).forEach(text => prompts.push({ text }));
  } else if (stage === 'practice' && words.length) {
    const withNew = words.filter(w => fresh.some(k => w.text.includes(k)));
    pickWords(withNew.length >= 2 ? withNew : words, 2).forEach(w => prompts.push({ text: w.text, word: w }));
  }
  return prompts;
}

/* ---------- playing a level ---------- */
function startLevel(i) {
  const lv = LEVELS[i];
  run = { i, lv, stage: null };
  ui.screen = 'level';
  keysDown.clear();
  if (lv.mode === 'bumps') { run.stage = 'bumps'; run.count = 0; run.need = 5; run.lock = false; render(); Voice.say([[t('bumpsHow'), L()]]); return; }
  if (lv.hidden) { run.stage = 'hidden-intro'; render(); Voice.say([[t('hiddenSay'), L()]]); return; }
  beginStages();
}
const hasMeet = lv => lv.mode === 'keys' && !!(lv.keys || lv.shift);
function beginStages() {
  startStage(hasMeet(run.lv) ? 'meet' : 'practice');
}
function startStage(stage) {
  Object.assign(run, { stage, prompts: buildPrompts(run.lv, stage), pi: 0, ci: 0, fresh: true, right: 0, total: 0, t0: null, busy: false });
  render();
  announce();
}

function stageDots() {
  const stages = (hasMeet(run.lv) ? ['meet', 'practice', 'test'] : ['practice', 'test']).filter(s => s !== 'test' || !run.lv.bonus);
  return `<div class="stages">${stages.map(s => `<span class="${s === run.stage ? 'on' : ''}">${t(s)}</span>`).join('<i>›</i>')}</div>`;
}

// A little cloth that slides down over a keyboard: "cover it up".
function coverAnim() {
  const row = n => `<div>${'<i></i>'.repeat(n)}</div>`;
  return `<div class="cover" aria-hidden="true"><div class="cover-kb">${row(10)}${row(9)}${row(8)}<div><i class="sp"></i></div></div><div class="cloth"></div></div>`;
}
function renderLevel() {
  const lv = run.lv;
  const title = `${run.i + 1}. ${esc(levelTitle(lv))}`;
  if (run.stage === 'bumps') {
    $app.innerHTML = `${topbar(title, 'map')}
      <main class="center play">
        ${art('bumps', '', 'xl')}<h2 class="big-h">${t('bumpsTitle')}</h2>
        <p class="how">${t('bumpsHow')}</p>
        <div class="dots">${Array.from({ length: run.need }, (_, i) => `<span class="${i < run.count ? 'on' : ''}">★</span>`).join('')}</div>
        ${keyboardHTML({ pool: 'fj' })}
        ${handsHTML()}
      </main>`;
    setTarget(['f', 'j']);
    return;
  }
  if (run.stage === 'hidden-intro') {
    $app.innerHTML = `${topbar(title, 'map')}
      <main class="center play">
        ${coverAnim()}
        <h2 class="big-h">${t('hiddenTitle')}</h2>
        <p class="how">${t('hiddenHow')}</p>
        <button class="btn big primary" data-act="begin" data-primary>${t('ready')} ↵</button>
      </main>`;
    return;
  }
  if (run.stage === 'pre-test') {
    $app.innerHTML = `${topbar(title, 'map')}
      <main class="center play">
        ${lv.look ? art('cheer', '', 'xl') : coverAnim()}
        <h2 class="big-h">${t('practiceDone')}</h2>
        <p class="how">${lv.look ? t('preTestLook').replace(/^[^.!]*[.!] /, '') : `${t('testNext')}<br><small>${t('coverTip')}</small>`}</p>
        <button class="btn big primary" data-act="test" data-primary>${t('startTest')} ↵</button>
      </main>`;
    return;
  }
  if (run.stage === 'result') return renderResult();

  const p = run.prompts[run.pi];
  $app.innerHTML = `${topbar(title, 'map')}
    <main class="center play">
      ${stageDots()}
      <div class="progress"><span style="width:${(run.pi / run.prompts.length) * 100}%"></span></div>
      <div class="stagebox">
        <div class="card cue" id="cue"></div>
        <div class="tiles ${p.sentence ? 'sent' : p.text.length > 6 ? 'long' : ''}">${tilesHTML(p.text)}</div>
      </div>
      <p class="hand" id="hand"></p>
      ${lv.hidden ? `<p class="hiddenkb">${art('monkey', '', 'sm')} ${t('hiddenTitle')}</p>` : keyboardHTML({ pool: lv.pool, shift: lv.shiftOk, nums: /[0-9!]/.test(lv.pool), full: /[\n\b]/.test(lv.pool) })}
      ${handsHTML()}
    </main>`;
  updateCurrent();
}

// Letter tiles, grouped by word so a sentence wraps between words, never inside one.
function tilesHTML(text) {
  let i = 0;
  return text.split(/(?<= )/).map(word => `<span class="wordgrp">${word.split('').map(c => `<span class="tile ${SPECIAL_GLYPH[c] ? 'sp' : ''}" data-i="${i++}">${SPECIAL_GLYPH[c] || esc(c)}</span>`).join('')}</span>`).join('');
}
function cueHTML(p, ch) {
  if (p.sentence) {
    const o = other(p.sentence.lang);
    return `<div><div class="cue-sub">${t('means', { lang: t('langName')[o] })}</div><div class="cue-tr">${esc(p.sentence.tr)}</div></div>`;
  }
  if (p.word) {
    const w = p.word;
    const o = other(w.lang);
    return `${pic(w.entry, 'lg')}<div><div class="cue-main">${esc(p.text)}${w.entry.also && w.entry.also[w.lang] ? ` <span class="also">= ${esc(w.entry.also[w.lang])}</span>` : ''}</div><div class="cue-sub">${t('means', { lang: t('langName')[o] })} <b>${esc(w.entry[o])}</b></div></div>`;
  }
  const e = keyEntry(ch);
  return `${pic(e, 'lg')}<div><div class="cue-letter">${esc(keyLabel(ch))}</div><div class="cue-main">${esc(isUpper(ch) ? cap(e[L()]) : e[L()])}</div><div class="cue-sub">${esc(e[other(L())])}</div></div>`;
}

function updateCurrent() {
  const p = run.prompts[run.pi];
  const ch = p.text[run.ci];
  document.querySelectorAll('.tile').forEach((el, i) => el.classList.toggle('cur', i === run.ci));
  document.getElementById('cue').innerHTML = cueHTML(p, ch);
  const showHint = run.stage !== 'test' || !run.fresh;
  const reach = !needsShift(ch) && awayFromHome(ch) ? ` · ${t('reach', { home: `<kbd>${HOME[FINGER[ch]]}</kbd>` })}` : '';
  document.getElementById('hand').innerHTML = run.stage === 'meet'
    ? `${t('pressKey', { key: `<kbd>${esc(keyLabel(ch))}</kbd>` })} — ${handHint(ch)}${reach}`
    : (showHint ? handHint(ch) + reach : '&nbsp;');
  setTarget(showHint ? targetsFor(ch) : []);
}

// "ef", or "shift, ef" for a big letter. Never "capital".
function sayKey(ch) {
  return (needsShift(ch) ? [[t('shiftKey'), L()]] : []).concat([[letterSay(ch, L()), L()]]);
}
function announce() {
  const p = run.prompts[run.pi];
  if (p.meet) {
    const e = keyEntry(p.meet);
    const first = needsShift(p.meet) && run.pi === 0 ? [[t('shiftHow'), L()]] : [];
    const reach = !needsShift(p.meet) && awayFromHome(p.meet) ? [[t('reachSay'), L()]] : [];
    // a letter is followed by its picture word; a symbol or number is just named in both languages
    const names = isLetter(p.meet) ? [[e[L()], L()], [e[other(L())], other(L())]] : [[e[other(L())], other(L())]];
    Voice.say(first.concat(sayKey(p.meet), names, reach));
  } else if (p.sentence) {
    Voice.say([[p.text, p.sentence.lang], [p.sentence.tr, other(p.sentence.lang)]]);
  } else if (p.word) {
    const also = p.word.entry.also && p.word.entry.also[p.word.lang];
    Voice.say([[p.word.text, p.word.lang], [also, p.word.lang], [p.word.entry[other(p.word.lang)], other(p.word.lang)]]);
  } else {
    Voice.say(sayKey(p.text[run.ci]));
  }
}

const statKey = ch => (isUpper(ch) ? 'shift' : ch); // a symbol is counted as itself, a big letter counts as Shift practice
function handleKey(key) {
  if (!run || run.busy || !run.prompts || ['meet', 'practice', 'test'].indexOf(run.stage) < 0) return;
  const prof = Store.profile();
  const p = run.prompts[run.pi];
  const want = p.text[run.ci];
  if (!run.t0) run.t0 = Date.now();
  const tile = document.querySelector(`.tile[data-i="${run.ci}"]`);
  if (key === want) {
    if (run.stage !== 'meet') {
      run.total++;
      if (run.fresh) { run.right++; Store.recordKey(prof, statKey(want), true); }
    }
    tile.classList.add(run.fresh ? 'done' : 'late');
    flashKey(baseKey(key), 'hit');
    run.ci++;
    run.fresh = true;
    if (run.ci >= p.text.length) {
      Sfx.row();
      run.busy = true;
      setTarget([]);
      tile.classList.remove('cur');
      setTimeout(nextPrompt, 450);
    } else {
      Sfx.good();
      updateCurrent();
      if (!p.word && !p.meet && !p.sentence) Voice.say(sayKey(p.text[run.ci]));
    }
  } else {
    if (run.fresh && run.stage !== 'meet') Store.recordKey(prof, statKey(want), false);
    run.fresh = false;
    Sfx.bad();
    flashKey(baseKey(key), 'wrong');
    tile.classList.remove('shake');
    void tile.offsetWidth;
    tile.classList.add('shake');
    updateCurrent(); // after a miss the keyboard shows where the key is
  }
}

function nextPrompt() {
  run.busy = false;
  run.pi++;
  run.ci = 0;
  run.fresh = true;
  if (run.pi < run.prompts.length) { render(); announce(); return; }
  finishStage();
}

function finishStage() {
  const prof = Store.profile();
  const lv = run.lv;
  if (run.stage === 'meet') return startStage('practice');
  const ms = Math.max(1000, Date.now() - (run.t0 || Date.now()));
  Store.recordSession(prof, { t: Date.now(), lv: lv.id, st: run.stage === 'test' ? 't' : 'p', right: run.right, total: run.total, ms });
  if (run.stage === 'practice' && !lv.bonus) {
    run.stage = 'pre-test';
    render();
    Voice.say([[t(lv.look ? 'preTestLook' : 'preTestSay'), L()]]);
    return;
  }
  const acc = run.right / run.total;
  const need = Math.ceil(run.total * 0.8);
  const passed = run.right >= need;
  const st = prof.levels[lv.id] || (prof.levels[lv.id] = { passed: false, stars: 0, best: 0, tries: 0 });
  st.tries++;
  st.best = Math.max(st.best, acc);
  const got = passed ? (acc === 1 ? 3 : acc >= 0.9 ? 2 : 1) : 0;
  if (passed) { st.passed = true; st.stars = Math.max(st.stars, got); }
  Store.save();
  run.result = { passed, stars: got, right: run.right, total: run.total, need };
  run.stage = 'result';
  render();
}

function bumpsCheck() {
  if (!run || run.stage !== 'bumps') return;
  const both = keysDown.has('f') && keysDown.has('j');
  if (!both) { if (!keysDown.has('f') && !keysDown.has('j')) run.lock = false; return; }
  if (run.lock) return;
  run.lock = true;
  run.count++;
  flashKey('f', 'hit'); flashKey('j', 'hit');
  document.querySelectorAll('.dots span').forEach((el, i) => el.classList.toggle('on', i < run.count));
  if (run.count >= run.need) {
    const prof = Store.profile();
    prof.levels[run.lv.id] = { passed: true, stars: 3, best: 1, tries: ((prof.levels[run.lv.id] || {}).tries || 0) + 1 };
    Store.recordSession(prof, { t: Date.now(), lv: run.lv.id, st: 't', right: run.need, total: run.need, ms: 30000 });
    run.result = { passed: true, stars: 3, right: run.need, total: run.need, need: run.need };
    run.stage = 'result';
    setTimeout(render, 500);
  } else {
    Sfx.row();
    Voice.say([[run.count === 1 ? t('bumpsAgain') : t('counts')[run.count - 2], L()]]);
  }
}

function renderResult() {
  const r = run.result;
  const last = run.i === LEVELS.length - 1 || run.i === MAIN_LAST;
  const finished = run.i === MAIN_LAST;
  $app.innerHTML = `${topbar(`${run.i + 1}. ${esc(levelTitle(run.lv))}`, 'map')}
    <main class="center play">
      ${art(r.passed ? 'party' : 'cheer', '', 'xl bob')}
      <h2 class="big-h">${r.passed ? t('passed') : t('failed')}</h2>
      ${r.passed ? `<div class="bigstars">${stars(r.stars)}</div><p class="how">${t('score', { got: r.right, total: r.total })}</p>`
        : `<p class="how">${t('failedHow', { need: r.need, total: r.total, got: r.right })}</p>`}
      ${r.passed && finished ? `<p class="alldone">${art('trophy', '', 'sm')} ${t('allDone')}</p>` : ''}
      <div class="row">
        ${r.passed
          ? (last ? `<button class="btn big primary" data-act="map" data-primary>${t('toMap')} ↵</button>`
                  : `<button class="btn big primary" data-act="next" data-primary>${t('next')} ↵</button><button class="btn" data-act="map">${t('toMap')}</button>`)
          : `<button class="btn big primary" data-act="practice-again" data-primary>${t('practiceMore')} ↵</button>${run.lv.bonus ? '' : `<button class="btn" data-act="test">${t('again')}</button>`}`}
      </div>
    </main>`;
  if (r.passed) { Sfx.win(); confetti(); }
  Voice.say([[r.passed ? t('passed') : t('failed'), L()]]);
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const colours = ['#ff7fb6', '#7b4fd6', '#ffb400', '#34b980', '#5cc3f0', '#f7a85a'];
  for (let i = 0; i < 44; i++) {
    const s = document.createElement('span');
    s.style.background = colours[i % colours.length];
    s.style.left = Math.random() * 100 + '%';
    s.style.animationDelay = Math.random() * 0.8 + 's';
    s.style.width = 8 + Math.random() * 10 + 'px';
    s.style.height = 10 + Math.random() * 14 + 'px';
    s.style.borderRadius = i % 3 === 0 ? '50%' : '3px';
    box.appendChild(s);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3500);
}

/* ---------- parents' report card ---------- */
function keyScore(k) {
  if (!k || k.hit + k.miss === 0) return null;
  const r = k.recent && k.recent.length ? k.recent : null;
  return r ? r.reduce((a, b) => a + b, 0) / r.length : k.hit / (k.hit + k.miss);
}
function weekStart(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
function renderReport() {
  if (!ui.gateOk) {
    ui.gate = ui.gate || { a: 6 + Math.floor(Math.random() * 4), b: 6 + Math.floor(Math.random() * 4) };
    $app.innerHTML = `${topbar(t('parents'), 'profiles')}
      <main class="center"><form class="card gate" data-form="gate">
        <label>${t('gate', ui.gate)}<input name="ans" inputmode="numeric" autocomplete="off" required></label>
        ${ui.note ? `<p class="note">${esc(ui.note)}</p>` : ''}
        <button class="btn primary" type="submit">${t('open')}</button>
      </form></main>`;
    $app.querySelector('input').focus();
    return;
  }
  const ps = Store.data.profiles;
  const p = ps.find(x => x.id === ui.reportId) || Store.profile() || ps[0];
  const tools = `<section class="card tools">
      <p>${t('backupNote')}</p>
      <div class="row">
        <button class="btn primary" data-act="backup">⬇ ${t('backup')}</button>
        <label class="btn">⬆ ${t('restore')}<input type="file" accept="application/json,.json" data-file="restore" hidden></label>
      </div>
      ${ui.note ? `<p class="note">${esc(ui.note)}</p>` : ''}
    </section>`;
  if (!p) {
    $app.innerHTML = `${topbar(t('report'), 'profiles')}<main class="report"><p>${t('noPlayers')}</p>${tools}</main>`;
    return;
  }
  const fmtDate = ts => new Date(ts).toLocaleDateString(L() === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const pct = x => Math.round(x * 100) + '%';
  const ss = p.sessions;
  const passed = LEVELS.filter(lv => (p.levels[lv.id] || {}).passed).length;
  const starSum = LEVELS.reduce((a, lv) => a + ((p.levels[lv.id] || {}).stars || 0), 0);
  const totalMs = ss.reduce((a, s) => a + s.ms, 0);
  const typed = ss.filter(s => s.lv !== 'bumps' && s.total);
  const recent = typed.slice(-10);
  const sum = (arr, f) => arr.reduce((a, s) => a + f(s), 0);
  const acc = recent.length ? sum(recent, s => s.right) / sum(recent, s => s.total) : null;
  const kpm = recent.length ? sum(recent, s => s.total) / (sum(recent, s => s.ms) / 60000) : null;

  const heat = k => {
    const sc = keyScore(p.keys[k]);
    const n = p.keys[k] ? p.keys[k].hit + p.keys[k].miss : 0;
    if (sc === null) return 'h0';
    return sc >= 0.9 && n >= 5 ? 'h3' : sc >= 0.7 ? 'h2' : 'h1';
  };
  const trouble = Object.keys(p.keys)
    .map(k => ({ k, sc: keyScore(p.keys[k]), n: p.keys[k].hit + p.keys[k].miss, miss: p.keys[k].recent ? p.keys[k].recent.filter(x => !x).length : p.keys[k].miss, of: p.keys[k].recent ? p.keys[k].recent.length : p.keys[k].hit + p.keys[k].miss }))
    .filter(x => x.n >= 5 && x.sc < 0.85)
    .sort((a, b) => a.sc - b.sc).slice(0, 6);

  const weeks = {};
  typed.forEach(s => { const w = weekStart(s.t); (weeks[w] = weeks[w] || []).push(s); });
  const weekRows = Object.keys(weeks).sort((a, b) => b - a).slice(0, 12).map(w => {
    const a = weeks[w];
    const wa = sum(a, s => s.right) / sum(a, s => s.total);
    const wk = sum(a, s => s.total) / (sum(a, s => s.ms) / 60000);
    return `<tr><td>${fmtDate(+w)}</td><td>${a.length}</td><td>${t('minutes', { n: Math.max(1, Math.round(sum(a, s => s.ms) / 60000)) })}</td>
      <td><span class="bar"><span style="width:${pct(wa)}"></span></span> ${pct(wa)}</td><td>${Math.round(wk)}</td></tr>`;
  }).join('');

  const legend = t('keyLegend');
  $app.innerHTML = `${topbar(t('report'), 'profiles')}
    <main class="report" data-pid="${p.id}" data-avatar="${esc(p.avatar)}">
      <div class="tabs">${ps.map(x => `<button class="btn ${x.id === p.id ? 'primary' : ''}" data-act="report-pick" data-v="${x.id}"><span class="tav">${avatarHTML(x.avatar)}</span> ${esc(x.name)}</button>`).join('')}</div>
      <h2 class="rname"><span class="rav">${avatarHTML(p.avatar)}</span> ${t('reportFor', { name: esc(p.name) })}
        ${ui.editing ? '' : `<button class="btn" data-act="edit">${t('editPlayer')}</button>`}</h2>
      ${ui.editing ? `<form class="card newp editp" data-form="editp">
        <label>${t('playerName')}<input name="name" maxlength="16" autocomplete="off" required value="${esc(p.name)}"></label>
        <div class="lbl">${t('playerPicture')}</div>
        ${avatarGrid(ui.avatar)}
        <div class="row"><button class="btn big primary" type="submit">${t('save')}</button>
        <button class="btn" type="button" data-act="edit-cancel">${t('cancel')}</button></div>
      </form>` : ''}
      <div class="stats">
        <div class="stat"><b>${passed} / ${LEVELS.length}</b><span>${t('levelsDone')}</span></div>
        <div class="stat"><b>${starSum} ★</b><span>${t('starsEarned')}</span></div>
        <div class="stat"><b>${acc === null ? '–' : pct(acc)}</b><span>${t('accuracy')}</span></div>
        <div class="stat"><b>${kpm === null ? '–' : Math.round(kpm)}</b><span>${t('speed')} (${t('kpm')})</span></div>
        <div class="stat"><b>${t('minutes', { n: Math.round(totalMs / 60000) })}</b><span>${t('timePracticed')}</span></div>
        <div class="stat"><b>${ss.length ? fmtDate(ss[ss.length - 1].t) : t('never')}</b><span>${t('lastPlayed')}</span></div>
      </div>

      <section class="card">
        <h3>${t('keyMap')}</h3>
        ${keyboardHTML({ heat, shift: true, nums: true, full: true })}
        <div class="legend">${['h3', 'h2', 'h1', 'h0'].map((c, i) => `<span><i class="${c}"></i>${legend[i]}</span>`).join('')}</div>
      </section>

      <section class="card">
        <h3>${t('troubleKeys')}</h3>
        ${trouble.length ? `<div class="trouble">${trouble.map(x => `<div>${x.k === 'shift' ? art('shift', '⇧') : pic(keyEntry(x.k))}<b>${esc(x.k === 'shift' ? t('shiftKey') : keyLabel(x.k))}</b><span>${t('missed', { n: x.miss, total: x.of })}</span></div>`).join('')}</div>` : `<p>${t('noTrouble')}</p>`}
      </section>

      <section class="card">
        <h3>${t('weekly')}</h3>
        ${weekRows ? `<table><thead><tr><th>${t('week')}</th><th>${t('sessions')}</th><th>${t('timePracticed')}</th><th>${t('accuracy')}</th><th>${t('speed')}</th></tr></thead><tbody>${weekRows}</tbody></table>` : `<p>${t('never')}</p>`}
      </section>

      <section class="card">
        <h3>${t('levelTable')}</h3>
        <table><thead><tr><th>${t('level')}</th><th>${t('starsEarned')}</th><th>${t('best')}</th><th>${t('tries')}</th></tr></thead><tbody>
        ${LEVELS.map((lv, i) => { const st = p.levels[lv.id]; return `<tr class="${st ? '' : 'dim'}"><td>${i + 1}. ${esc(levelTitle(lv))}</td><td>${st ? stars(st.stars) : ''}</td><td>${st ? pct(st.best) : t('notYet')}</td><td>${st ? st.tries : ''}</td></tr>`; }).join('')}
        </tbody></table>
      </section>
      ${tools}
      <p><button class="btn danger" data-act="delete" data-v="${p.id}">${t('deletePlayer')}</button></p>
    </main>`;
}

/* ---------- events ---------- */
function go(screen) {
  Voice.stop();
  ui.screen = screen;
  ui.note = '';
  if (screen !== 'level') run = null;
  if (screen !== 'game') gameStop();
  ui.editing = false;
  if (screen === 'profiles') { ui.adding = false; ui.gateOk = false; ui.gate = null; }
  render();
  window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const v = el.dataset.v;
  if (act === 'lang') { Store.data.lang = other(L()); Store.save(); render(); if (run && run.prompts && run.stage !== 'result') announce(); }
  else if (act === 'music') { Store.data.music = Store.data.music === false; Store.save(); render(); }
  else if (act === 'sound') { Store.data.sound = !Store.data.sound; Store.save(); if (!Store.data.sound) Voice.stop(); render(); }
  else if (act === 'profiles') go('profiles');
  else if (act === 'map') go('map');
  else if (act === 'report') go('report');
  else if (act === 'new') { ui.adding = true; ui.avatar = AVATARS[0]; render(); }
  else if (act === 'listen') { Voice.say([[t('nameSay'), L()]]); document.querySelector('input[name=name]').focus(); }
  else if (act === 'cancel-new') { ui.adding = false; render(); }
  else if (act === 'avatar') { ui.avatar = v; document.querySelectorAll('.avatar').forEach(a => a.classList.toggle('sel', a.dataset.v === v)); }
  else if (act === 'pick') { Store.data.current = v; Store.save(); go('map'); }
  else if (act === 'level') { const i = +v; if (unlocked(Store.profile(), i)) startLevel(i); }
  else if (act === 'pirate') { if (gameLevel(Store.profile())) startPirate(); }
  else if (act === 'pirate-sail') pirateSail();
  else if (act === 'tower') { if (towerOpen(Store.profile())) startTower(); }
  else if (act === 'tower-go') towerClimb();
  else if (act === 'goblin') { if (gobOpen(Store.profile())) startGoblins(); }
  else if (act === 'goblin-go') gobGo();
  else if (act === 'goblin-buy') gobBuy(v);
  else if (act === 'pirate-buy') pirateBuy(v);
  else if (act === 'pirate-voy') pirateVoyage(v);
  else if (act === 'pirate-paint') piratePaint(+v);
  else if (act === 'begin') beginStages();
  else if (act === 'test') startStage('test');
  else if (act === 'practice-again') startStage('practice');
  else if (act === 'next') startLevel(run.i + 1);
  else if (act === 'backup') Store.exportFile();
  else if (act === 'report-pick') { ui.reportId = v; ui.editing = false; render(); }
  else if (act === 'edit') { ui.editing = true; ui.avatar = el.closest('main').dataset.avatar || AVATARS[0]; render(); }
  else if (act === 'edit-cancel') { ui.editing = false; render(); }
  else if (act === 'delete') {
    const p = Store.data.profiles.find(x => x.id === v);
    if (p && confirm(t('deleteSure', { name: p.name }))) { Store.removeProfile(v); ui.reportId = null; render(); }
  }
});

document.addEventListener('submit', e => {
  const f = e.target.dataset.form;
  if (!f) return;
  e.preventDefault();
  if (f === 'newp') {
    const name = e.target.name.value.trim();
    if (!name) return;
    Store.addProfile(name, ui.avatar);
    go('map');
  } else if (f === 'editp') {
    const p = Store.data.profiles.find(x => x.id === e.target.closest('main').dataset.pid);
    const name = e.target.name.value.trim();
    if (!p || !name) return;
    p.name = name; p.avatar = ui.avatar;
    Store.save(); ui.editing = false; render();
  } else if (f === 'gate') {
    if (+e.target.ans.value === ui.gate.a * ui.gate.b) { ui.gateOk = true; ui.note = ''; }
    else ui.note = t('gateWrong');
    render();
  }
});

document.addEventListener('change', e => {
  if (e.target.dataset.file !== 'restore' || !e.target.files[0]) return;
  const reader = new FileReader();
  reader.onload = () => { ui.note = Store.importText(String(reader.result)) ? t('restored') : t('restoreBad'); ui.reportId = null; render(); };
  reader.readAsText(e.target.files[0]);
});

document.addEventListener('keydown', e => {
  if ((e.target.matches && e.target.matches('input, textarea')) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (ui.screen === 'game' && game) {
    if (e.key === 'Enter') { const b = document.querySelector('[data-primary]'); if (b) { e.preventDefault(); b.click(); } return; }
    if (e.key.length !== 1) return;
    e.preventDefault();
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    return gameKey(e.shiftKey && /^[a-z]$/.test(k) ? k.toUpperCase() : k);
  }
  if (ui.screen !== 'level' || !run) return;
  const typing = ['meet', 'practice', 'test'].includes(run.stage);
  if (e.key === 'Enter' && !typing) {
    const b = document.querySelector('[data-primary]');
    if (b) { e.preventDefault(); b.click(); }
    return;
  }
  const special = SPECIAL[e.key];
  // Enter, Backspace and Tab only count in a row that asks for them. Anywhere else they do nothing,
  // so reaching for Backspace after a slip never costs a point.
  if (special && !(typing && run.prompts[run.pi].text.includes(special))) return;
  if (!special && e.key.length !== 1) return;
  const key = special || e.key.toLowerCase();
  if (typing || key === ' ') e.preventDefault(); // keep the page from scrolling, opening find or moving focus
  if (e.repeat) return;
  keysDown.add(key);
  if (run.stage === 'bumps') return bumpsCheck();
  // a big letter only counts when Shift is really held (Caps Lock does not count)
  handleKey(e.shiftKey && /^[a-z]$/.test(key) ? key.toUpperCase() : key);
});
document.addEventListener('keyup', e => {
  if (e.key.length === 1) keysDown.delete(e.key.toLowerCase());
  bumpsCheck();
});
window.addEventListener('blur', () => keysDown.clear());

Store.load();
Voice.init();
render();
