/* Little Typist — saving, voices and sounds. No server: everything lives in this browser. */

const STORE_KEY = 'little-typist-v1';

const Store = {
  data: { app: 'little-typist', version: 1, lang: 'id', sound: true, profiles: [], current: null },

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && raw.app === 'little-typist' && Array.isArray(raw.profiles)) this.data = raw;
    } catch (e) { /* first run or unreadable data: start fresh */ }
  },
  save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { console.warn('could not save', e); }
  },
  profile() {
    return this.data.profiles.find(p => p.id === this.data.current) || null;
  },
  addProfile(name, avatar) {
    const p = { id: 'p' + Date.now().toString(36), name, avatar, created: Date.now(), levels: {}, keys: {}, sessions: [] };
    this.data.profiles.push(p);
    this.data.current = p.id;
    this.save();
    return p;
  },
  removeProfile(id) {
    this.data.profiles = this.data.profiles.filter(p => p.id !== id);
    if (this.data.current === id) this.data.current = null;
    this.save();
  },
  recordKey(p, key, ok) {
    const k = p.keys[key] || (p.keys[key] = { hit: 0, miss: 0, recent: [] });
    ok ? k.hit++ : k.miss++;
    k.recent.push(ok ? 1 : 0);
    if (k.recent.length > 20) k.recent.shift();
  },
  recordSession(p, s) {
    p.sessions.push(s);
    if (p.sessions.length > 600) p.sessions.splice(0, p.sessions.length - 600);
    this.save();
  },
  exportFile() {
    const blob = new Blob([JSON.stringify(this.data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'little-typist-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  importText(text) {
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return false; }
    if (!raw || raw.app !== 'little-typist' || !Array.isArray(raw.profiles)) return false;
    for (const p of raw.profiles) {
      if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') return false;
      p.levels = p.levels || {}; p.keys = p.keys || {}; p.sessions = p.sessions || [];
    }
    this.data = { app: 'little-typist', version: 1, lang: raw.lang === 'en' ? 'en' : 'id', sound: raw.sound !== false, profiles: raw.profiles, current: null };
    this.save();
    return true;
  },
};

/* Voices: recorded clips made on this computer (English: Kokoro; Indonesian: a neural voice),
   listed in js/audio.js. If a clip is missing, the browser's own speech is used instead. */
const Voice = {
  voices: { en: null, id: null },
  token: 0,
  audio: null,
  pending: null,
  init() {
    // browsers refuse to play sound before the first click or key press: say it then
    const retry = () => { if (this.pending) { const p = this.pending; this.pending = null; this.say(p); } };
    document.addEventListener('pointerdown', retry, true);
    document.addEventListener('keydown', retry, true);
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const all = speechSynthesis.getVoices();
      const best = prefix => all.find(v => v.lang.replace('_', '-').startsWith(prefix) && v.localService) || all.find(v => v.lang.replace('_', '-').startsWith(prefix)) || null;
      this.voices.en = best('en');
      this.voices.id = best('id');
    };
    pick();
    speechSynthesis.onvoiceschanged = pick;
  },
  stop() {
    this.token++;
    this.pending = null;
    if (this.audio) { this.audio.pause(); this.audio = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
  // parts: [[text, 'en' | 'id'], ...] spoken one after another
  say(parts) {
    this.stop();
    if (!Store.data.sound) return;
    const token = this.token;
    const queue = parts.filter(p => p[0]);
    const next = () => {
      if (token !== this.token || !queue.length) return;
      const [text, lang] = queue.shift();
      const file = typeof AUDIO !== 'undefined' && AUDIO[lang + '|' + text];
      if (file) {
        const a = (this.audio = new Audio('assets/voice/' + file));
        a.onended = next;
        a.onerror = next;
        a.play().catch(err => {
          if (token !== this.token) return;
          if (err && err.name === 'NotAllowedError') this.pending = [[text, lang]].concat(queue);
          else next();
        });
      } else if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === 'id' ? 'id-ID' : 'en-US';
        if (this.voices[lang]) u.voice = this.voices[lang];
        u.rate = 0.85;
        u.onend = next;
        u.onerror = next;
        speechSynthesis.speak(u);
      } else next();
    };
    next();
  },
};

/* Little sound effects made with the Web Audio API (no sound files needed). */
const Sfx = {
  ctx: null,
  tone(freq, start, dur, type, gain) {
    if (!Store.data.sound) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t = this.ctx.currentTime + start;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch (e) { /* no audio available */ }
  },
  good() { this.tone(880, 0, 0.12, 'triangle'); },
  bad() { this.tone(180, 0, 0.18, 'sine', 0.1); },
  row() { this.tone(660, 0, 0.1, 'triangle'); this.tone(990, 0.09, 0.16, 'triangle'); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.25, 'triangle')); },
};
