/* Little Typist — background music for the mini games.
   No sound files: each tune is written out as notes below and played by the browser's own synthesizer.
   A tune is a few parts (melody, bass, drums) that loop together. In a part, each token is one step:
   a note name (A4), a rest (.), or either one held for several steps (A4:3). Drums: k kick, s snare, h hat. */

const TUNES = {
  // a rolling sea shanty in D minor, six steps to the bar
  pirate: {
    step: 0.2,
    parts: [
      { wave: 'sawtooth', gain: 0.045, cut: 1800, seq: 'D4:2 F4 A4:2 F4 G4:2 A4 A#4:2 A4 A4:2 F4 D4:2 F4 E4:3 A3:3 D4:2 F4 A4:2 D5 C5:2 A#4 A4:2 G4 F4:2 E4 D4:2 E4 D4:3 .:3' },
      { wave: 'triangle', gain: 0.1, seq: 'D2:3 A2:3 G2:3 D2:3 D2:3 A2:3 A2:3 E2:3 D2:3 A2:3 A#2:3 F2:3 G2:3 A2:3 D2:3 D2:3' },
      { drum: true, gain: 0.05, seq: 'k . . h . .' },
    ],
  },
  // a tense climb in E minor with a bass line that never stops
  tower: {
    step: 0.19,
    parts: [
      { wave: 'square', gain: 0.03, cut: 2200, seq: 'E4:2 G4 B4:2 A4 G4 F#4 E4:2 G4 C5:2 B4 G4 E4 F#4:2 A4 D5:2 C5 A4 F#4 B4:3 A4 F#4:2 D#4:2' },
      { wave: 'triangle', gain: 0.1, seq: 'E2 E2 E3 E2 G2 E2 B2 D3 C2 C2 C3 C2 E2 C2 G2 B2 D2 D2 D3 D2 F#2 D2 A2 C3 B1 B1 B2 B1 D#2 B1 F#2 B2' },
      { drum: true, gain: 0.04, seq: 'k h s h k k s h' },
    ],
  },
  // a bouncy little march for the castle
  goblin: {
    step: 0.19,
    parts: [
      { wave: 'triangle', gain: 0.09, seq: 'G4:2 B4 D5:2 B4 G4:2 A4:2 C5 E5:2 C5 A4:2 B4 D5 G5:2 F5 E5 D5 B4 C5 B4 A4:2 D4:2 .:2 G4:2 B4 D5:2 B4 G4:2 A4:2 C5 E5:2 C5 A4:2 D5 E5 F5:2 E5 D5 C5 A4 B4:2 A4 G4:3 .:2' },
      { wave: 'square', gain: 0.03, cut: 900, seq: 'G2 . D3 . G2 . D3 . A2 . E3 . A2 . E3 . G2 . D3 . G2 . D3 . D2 . A2 . D2 . A2 . G2 . D3 . G2 . D3 . A2 . E3 . A2 . E3 . F2 . C3 . F2 . C3 . G2 . D3 . G2:2 .:2' },
      { drum: true, gain: 0.04, seq: 'k . h . s . h .' },
    ],
  },
};
// which tune goes with which scene, and how fast
const SCENE_TUNE = { day: ['pirate', 1], storm: ['pirate', 1.12], red: ['pirate', 1.25], lava: ['tower', 1], field: ['goblin', 1] };
const NOTE_STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const Music = {
  name: null, timer: null, out: null, rate: 1, boost: 1,
  parse(seq) {
    const steps = [];
    seq.split(' ').forEach(tok => {
      const [n, len] = tok.split(':');
      steps.push(n === '.' ? null : { n, len: +len || 1 });
      for (let i = 1; i < (+len || 1); i++) steps.push(null);
    });
    return steps;
  },
  freq(n) {
    const m = /^([A-G])(#?)(\d)$/.exec(n);
    return 440 * Math.pow(2, (NOTE_STEP[m[1]] + (m[2] ? 1 : 0) - 9 + (m[3] - 4) * 12) / 12);
  },
  on() { return Store.data.sound && Store.data.music !== false; },
  set(scene) {
    const pick = (this.on() && SCENE_TUNE[scene]) || [null, 1];
    this.rate = pick[1];
    if (pick[0] === this.name) return;
    this.stop();
    this.name = pick[0];
    this.boost = 1;
    if (!this.name) return;
    const ac = Snd.ac();
    this.out = ac.createGain();
    this.out.gain.value = 0.0001;
    this.out.gain.exponentialRampToValueAtTime(0.7, ac.currentTime + 0.6);
    this.out.connect(ac.destination);
    this.parts = TUNES[this.name].parts.map(p => ({ ...p, steps: this.parse(p.seq) }));
    this.i = 0;
    this.next = ac.currentTime + 0.15;
    this.timer = setInterval(() => this.tick(), 50);
  },
  stop() {
    clearInterval(this.timer);
    this.timer = null;
    if (this.out) {
      const out = this.out; const ac = Snd.ac();
      out.gain.cancelScheduledValues(ac.currentTime);
      out.gain.setTargetAtTime(0.0001, ac.currentTime, 0.08);
      setTimeout(() => out.disconnect(), 500);
    }
    this.out = null;
    this.name = null;
  },
  // schedule the notes that fall in the next third of a second
  tick() {
    const ac = Snd.ac();
    if (this.next < ac.currentTime - 0.5) this.next = ac.currentTime + 0.05; // the tab was asleep: pick up from now
    while (this.next < ac.currentTime + 0.3) {
      const step = TUNES[this.name].step / (this.rate * this.boost);
      this.parts.forEach(p => {
        const s = p.steps[this.i % p.steps.length];
        if (!s) return;
        if (p.drum) this.drum(s.n, this.next, p.gain);
        else this.note(p, this.freq(s.n), this.next, step * s.len);
      });
      this.i++;
      this.next += step;
    }
  },
  note(p, f, at, dur) {
    const ac = Snd.ac();
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = p.wave; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(p.gain, at + 0.015);
    g.gain.setValueAtTime(p.gain, at + Math.max(0.02, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur * 0.97);
    let node = o;
    if (p.cut) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = p.cut; o.connect(lp); node = lp; }
    node.connect(g).connect(this.out);
    o.start(at); o.stop(at + dur);
  },
  drum(kind, at, gain) {
    const ac = Snd.ac();
    const g = ac.createGain();
    g.connect(this.out);
    if (kind === 'k') {
      const o = ac.createOscillator();
      o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(45, at + 0.12);
      g.gain.setValueAtTime(gain * 2.4, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
      o.connect(g); o.start(at); o.stop(at + 0.17);
      return;
    }
    const src = ac.createBufferSource(); src.buffer = Snd.noiseBuf();
    const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = kind === 's' ? 1800 : 6000;
    const len = kind === 's' ? 0.11 : 0.04;
    g.gain.setValueAtTime(gain * (kind === 's' ? 1.3 : 0.7), at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    src.connect(f).connect(g); src.start(at, Math.random()); src.stop(at + len + 0.01);
  },
};
