/**
 * Marcha de circo original para este juego, sintetizada en directo: trombón con glissandos, tuba y platillo a
 * contratiempo, y flautín que le contesta. Sin archivos ni derechos de terceros.
 * Si al compilar existe public/musica.mp3, se usa esa pista en su lugar.
 */
declare const __HAS_MUSIC_FILE__: boolean;

// Una casilla por corchea, 8 por compás. «.» silencio, «-» mantiene la nota, «~» llega resbalando desde la anterior.
type Voice = 'trombone' | 'piccolo';
type Bar = [string, string, Voice];
const A: Bar[] = [
  ['G3 . C4 . E4 . C4 .', 'C', 'trombone'], ['D4 D#4 E4 . ~G3 - - .', 'C', 'trombone'],
  ['G3 . B3 . D4 . B3 .', 'G', 'trombone'], ['C4 C#4 D4 . ~G3 - - .', 'G', 'trombone'],
  ['E4 . E4 D#4 E4 . C4 .', 'C', 'trombone'], ['F4 . F4 E4 F4 . ~A3 .', 'F', 'trombone'],
  ['G4 F#4 F4 E4 D#4 D4 C#4 B3', 'G', 'trombone'], ['C4 . G3 . ~C4 - - .', 'C', 'trombone'],
];
const B: Bar[] = [
  ['A5 G#5 A5 . E5 . C5 .', 'Am', 'piccolo'], ['A3 - ~E4 - - ~A3 - .', 'Am', 'trombone'],
  ['G#5 G5 G#5 . E5 . B4 .', 'E', 'piccolo'], ['E3 - ~B3 - - ~E3 - .', 'E', 'trombone'],
  ['A5 . C6 . A5 . F5 .', 'F', 'piccolo'], ['G5 . E5 . C5 . E5 .', 'C', 'piccolo'],
  ['D5 D#5 E5 F5 F#5 G5 G#5 A5', 'G', 'piccolo'], ['G3 - ~G4 - - - ~G3 .', 'G', 'trombone'],
];
const CHORDS: Record<string, [string, string, string, string]> = {
  // tuba en 1, tuba en 3, y dos notas de metal a contratiempo: chun-ta, chun-ta
  C: ['C3', 'G2', 'E4', 'G4'], G: ['G2', 'D3', 'F4', 'B4'], F: ['F2', 'C3', 'A4', 'C5'],
  Am: ['A2', 'E2', 'C4', 'E4'], E: ['E2', 'B2', 'D4', 'G#4'],
};
const BARS = [...A, ...A, ...B, ...A, ...B].map(([m, h, voice]) => ({ notes: m.split(' '), chord: CHORDS[h], voice }));

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const freq = (n: string) => 440 * 2 ** ((NAMES.indexOf(n.slice(0, -1)) + Number(n.slice(-1)) * 12 - 57) / 12);

export class MusicPlayer {
  playing = false;
  private c: AudioContext;
  private bus: GainNode;
  private noise: AudioBuffer;
  private out: AudioNode;
  private lastF = 200;
  private step = 0;
  private nextAt = 0;
  private timer = 0;
  private file: AudioBuffer | null = null;
  private src: AudioBufferSourceNode | null = null;
  /** 0..1: con el peligro la música se acelera. */
  tension = 0;

  constructor(c: AudioContext, out: AudioNode, noise: AudioBuffer) {
    this.c = c;
    this.noise = noise;
    this.out = out;
    this.bus = c.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(out);
    if (__HAS_MUSIC_FILE__) {
      fetch('./musica.mp3').then((r) => r.arrayBuffer()).then((b) => new Promise<AudioBuffer>((ok, ko) => c.decodeAudioData(b, ok, ko)))
        .then((b) => { this.file = b; if (this.playing) { this.stop(); this.play(); } }).catch(() => { /* suena la sintetizada */ });
    }
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    const t = this.c.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setValueAtTime(0.0001, t);
    this.bus.gain.linearRampToValueAtTime(this.file ? 0.5 : 0.95, t + 0.25);
    if (this.file) {
      this.src = this.c.createBufferSource();
      this.src.buffer = this.file;
      this.src.loop = true;
      this.src.connect(this.bus);
      this.src.start();
      return;
    }
    this.step = 0;
    this.nextAt = t + 0.12;
    this.timer = window.setInterval(() => this.schedule(), 60);
  }

  /** Se para en seco, como cuando se cae alguien en los dibujos. */
  stop() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    const t = this.c.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setTargetAtTime(0, t, 0.025);
    this.src?.stop(t + 0.2);
    this.src = null;
  }

  private schedule() {
    if (this.c.state !== 'running') return;
    const now = this.c.currentTime;
    if (this.nextAt < now - 0.3) this.nextAt = now + 0.05; // pestaña dormida: no soltar todo de golpe
    while (this.nextAt < now + 0.2) {
      const i = this.step++;
      const bar = BARS[Math.floor(i / 8) % BARS.length];
      const s = i % 8;
      const len = 60 / (142 + 34 * this.tension) / 2;
      const t = this.nextAt;
      if (s === 0) this.bass(freq(bar.chord[0]), t);
      if (s === 4) this.bass(freq(bar.chord[1]), t);
      if (s === 2 || s === 6) { this.pah(freq(bar.chord[2]), t); this.pah(freq(bar.chord[3]), t); this.tick(t, 6500, 0.09); }
      if (i % 64 === 0) this.crash(t);
      if (Math.floor(i / 8) % 8 === 7 && s > 3) this.tick(t, 1900, 0.12); // redoble antes de repetir
      const n = bar.notes[s];
      if (n !== '.' && n !== '-') {
        let hold = 1;
        while (bar.notes[s + hold] === '-') hold++;
        const f = freq(n.replace('~', ''));
        if (bar.voice === 'piccolo') this.piccolo(f, t, len * hold);
        else { this.trombone(f, t, len * hold * 0.95, n[0] === '~' ? this.lastF : f * 0.92, this.bus); this.lastF = f; }
      }
      this.nextAt += len;
    }
  }

  private note(type: OscillatorType, f: number, t: number, dur: number, vol: number, cut: number, attack = 0.008) {
    const { c } = this;
    const o = c.createOscillator();
    const g = c.createGain();
    const lp = c.createBiquadFilter();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    lp.type = 'lowpass';
    lp.frequency.value = cut;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  private bass(f: number, t: number) { this.note('triangle', f, t, 0.24, 0.5, 600); this.note('square', f, t, 0.16, 0.06, 420); }
  private pah(f: number, t: number) { this.note('sawtooth', f, t, 0.11, 0.075, 1700, 0.01); }
  private piccolo(f: number, t: number, len: number) {
    this.note('sine', f, t, Math.max(0.12, len), 0.11, 9000, 0.012);
    this.note('triangle', f * 2, t, Math.max(0.1, len * 0.7), 0.02, 9000, 0.012);
  }

  /** Metal con sordina «uah»: el filtro se abre y se cierra, y la afinación entra siempre resbalando. */
  private trombone(f: number, t: number, dur: number, from: number, out: AudioNode, vol = 0.2) {
    const { c } = this;
    const slide = Math.min(dur * 0.55, from === f * 0.92 ? 0.05 : 0.22);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(380, t);
    lp.frequency.exponentialRampToValueAtTime(1900, t + Math.min(0.09, dur * 0.4));
    lp.frequency.exponentialRampToValueAtTime(750, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.setValueAtTime(vol, t + Math.max(0.035, dur * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.04);
    lp.connect(g).connect(out);
    const vib = c.createOscillator();
    const vg = c.createGain();
    vib.frequency.value = 6;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(dur > 0.35 ? f * 0.022 : 0, t + dur * 0.8);
    vib.connect(vg);
    vib.start(t); vib.stop(t + dur + 0.06);
    for (const det of [-5, 5]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.detune.value = det;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(f, t + slide);
      vg.connect(o.frequency);
      o.connect(lp);
      o.start(t); o.stop(t + dur + 0.06);
    }
  }

  /** El clásico del que se acaba de caer. Va directo a la salida: la música ya está parada. */
  sad() {
    let t = this.c.currentTime + 0.05;
    for (const [n, d] of [['D4', 0.3], ['C#4', 0.3], ['C4', 0.3], ['B3', 1.1]] as const) {
      this.trombone(freq(n), t, d, freq(n) * 1.03, this.out, 0.34);
      t += d + 0.04;
    }
  }

  private crash(t: number) {
    const s = this.c.createBufferSource();
    const hp = this.c.createBiquadFilter();
    const g = this.c.createGain();
    s.buffer = this.noise;
    hp.type = 'highpass'; hp.frequency.value = 5000;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    s.connect(hp).connect(g).connect(this.bus);
    s.start(t); s.stop(t + 0.58);
  }
  private tick(t: number, f: number, v: number) {
    const s = this.c.createBufferSource();
    const bp = this.c.createBiquadFilter();
    const g = this.c.createGain();
    s.buffer = this.noise;
    bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 4;
    g.gain.setValueAtTime(v * 4, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(bp).connect(g).connect(this.bus);
    s.start(t); s.stop(t + 0.06);
  }
}
