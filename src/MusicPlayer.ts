/**
 * Polca de circo original para este juego, sintetizada en directo: el xilófono canta el estribillo, el trombón le
 * contesta resbalando, la trompeta lleva la marcha, y debajo van tuba y batería. Sin archivos ni derechos de terceros.
 * Si al compilar existe public/musica.mp3, se usa esa pista en su lugar.
 */
declare const __HAS_MUSIC_FILE__: boolean;

// Una casilla por corchea, 8 por compás. «.» silencio, «-» mantiene la nota, «~» llega resbalando desde la anterior,
// «C5/D5» dos semicorcheas.
type Voice = 'xylo' | 'trumpet' | 'trombone';
interface Bar { chord: string; parts: [Voice, string][]; fill?: boolean }
const x = (n: string): [Voice, string] => ['xylo', n];
const tp = (n: string): [Voice, string] => ['trumpet', n];
const tb = (n: string): [Voice, string] => ['trombone', n];

/** Estribillo: pregunta el xilófono, responde el trombón. */
const HOOK: Bar[] = [
  { chord: 'C', parts: [x('G5 . E5 G5 . E5 C5 .')] },
  { chord: 'C', parts: [tb('C4 . ~G3 . ~C4 - . .'), x('. . . . . . E5/G5 C6')] },
  { chord: 'G', parts: [x('F5 . D5 F5 . D5 B4 .')] },
  { chord: 'G', parts: [tb('G3 . ~D4 . ~G3 - . .'), x('. . . . . . D5/G5 B5')] },
  { chord: 'C', parts: [x('E5/F5 G5 . E5 G5 . C6 .')] },
  { chord: 'F', parts: [x('A5 . F5 A5 . C6 A5 .'), tb('. . . . ~F3 - ~A3 .')] },
  { chord: 'G', parts: [x('G5/F5 E5/D5 G5 . B4 . D5 .')] },
  { chord: 'C', parts: [x('C5 . C5/C5 C5 C6 . . .'), tb('. . . . C4 . ~C3 .')], fill: true },
];
/** Segunda vuelta: entra la trompeta a contratiempo por encima. */
const HOOK2: Bar[] = HOOK.map((b, i) => ({
  ...b, parts: [...b.parts, tp(['. . . . . . C5 E5', 'G5 - . . . . . .', '. . . . . . B4 D5', 'F5 - . . . . . .', '. . . . . . E5 G5', 'A5 - . . . . . .', 'D5 . . . . . . .', 'E5 . E5/E5 E5 G5 . . .'][i])],
}));
const MARCH: Bar[] = [
  { chord: 'F', parts: [tp('C5 - . C5/C5 F5 - A5 .')] },
  { chord: 'C', parts: [tp('G5 - . E5 C5 - . .'), x('. . . . . . G5/C6 E6')] },
  { chord: 'G', parts: [tp('D5 . D5/D5 D5 G5 - F5 .')] },
  { chord: 'C', parts: [tp('E5 - - . . . . .'), x('. . . E5/G5 C6 G5/E5 C5 .')] },
  { chord: 'F', parts: [tp('A5 - . F5 C5 . F5 .'), tb('F3 - - ~A3 - - . .')] },
  { chord: 'C', parts: [tp('E5 G5 . E5 C5 - . .'), x('. . . . . . G5/C6 E6')] },
  { chord: 'D', parts: [tp('D5/E5 F#5 A5 . F#5 . D5 .')] },
  { chord: 'G', parts: [tp('G5 . G5/G5 G5 G4 . . .'), tb('. . . . . ~G3 - .')], fill: true },
];
/** Solo de trombón, con el xilófono riéndose de él. */
const SOLO: Bar[] = [
  { chord: 'Am', parts: [tb('A3 . A3 C4 ~E4 - . .'), x('. . . . . . E5/A5 C6')] },
  { chord: 'E', parts: [tb('E3 . E3 G#3 ~B3 - . .'), x('. . . . . . B4/E5 G#5')] },
  { chord: 'Am', parts: [tb('A3 . A3 C4 ~E4 - . .'), x('. . . . . . E5/A5 C6')] },
  { chord: 'E', parts: [tb('E4 - ~G#3 - ~B3 - ~E3 .')] },
  { chord: 'F', parts: [x('F5/A5 C6 . A5 F5 . C5 .'), tb('F3 . . . ~C4 - . .')] },
  { chord: 'C', parts: [x('E5/G5 C6 . G5 E5 . C5 .'), tb('E3 . . . ~G3 - . .')] },
  { chord: 'D', parts: [tp('D5 . F#5 . A5 . F#5 .'), tb('D4 . ~A3 . ~D4 - . .')] },
  { chord: 'G', parts: [x('G4/G#4 A4/A#4 B4/C5 C#5/D5 D#5/E5 F5/F#5 G5 .'), tb('G3 - - - ~G4 - - .')], fill: true },
];
/** Tuba en 1 y en 3, y dos notas de metal a contratiempo. */
export const CHORDS: Record<string, [string, string, string, string]> = {
  C: ['C3', 'G2', 'E4', 'G4'], G: ['G2', 'D3', 'F4', 'B4'], F: ['F2', 'C3', 'A4', 'C5'],
  Am: ['A2', 'E2', 'C4', 'E4'], E: ['E2', 'B2', 'D4', 'G#4'], D: ['D3', 'A2', 'F#4', 'C5'],
};
export const SONG: Bar[] = [...HOOK, ...HOOK2, ...MARCH, ...HOOK2, ...SOLO, ...MARCH];
const BARS = SONG.map((b) => ({ ...b, chord: CHORDS[b.chord], parts: b.parts.map(([v, n]) => ({ v, notes: n.split(' ') })) }));

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const freq = (n: string) => 440 * 2 ** ((NAMES.indexOf(n.slice(0, -1)) + Number(n.slice(-1)) * 12 - 57) / 12);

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
    this.bus.gain.linearRampToValueAtTime(this.file ? 0.5 : 0.8, t + 0.25);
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
      const len = 60 / (152 + 30 * this.tension) / 2;
      const t = this.nextAt;
      if (s === 0) this.bass(freq(bar.chord[0]), t);
      if (s === 4) this.bass(freq(bar.chord[1]), t);
      if (s === 2 || s === 6) { this.pah(freq(bar.chord[2]), t); this.pah(freq(bar.chord[3]), t); }
      // Batería de charanga: bombo y caja se alternan, platillo cerrado empujando
      if (bar.fill && s > 3) { this.snare(t, 0.2); this.snare(t + len / 2, 0.13); } else {
        if (s === 0 || s === 4 || s === 3) this.kick(t, s === 3 ? 0.3 : 0.6);
        if (s === 2 || s === 6) this.snare(t, 0.26);
        if (s === 7) this.snare(t, 0.09);
      }
      this.hit(t, 'highpass', 8000, s % 2 ? 0.035 : 0.07, 0.035);
      if (i % 64 === 0) this.hit(t, 'highpass', 5000, 0.22, 0.6);
      for (const { v, notes } of bar.parts) {
        const n = notes[s];
        if (n === '.' || n === '-') continue;
        let hold = 1;
        while (notes[s + hold] === '-') hold++;
        n.split('/').forEach((q, k, all) => {
          const f = freq(q.replace('~', ''));
          const at = t + (k * len) / all.length;
          const dur = (len * hold) / all.length;
          if (v === 'xylo') this.xylo(f, at);
          else if (v === 'trumpet') this.brass(f, at, dur * 0.88, f * 0.97, this.bus, 0.1, 3600);
          else { this.brass(f, at, dur * 0.95, q[0] === '~' ? this.lastF : f * 0.92, this.bus, 0.19, 1900); this.lastF = f; }
        });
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
    return o;
  }
  private bass(f: number, t: number) { this.note('triangle', f, t, 0.24, 0.5, 600); this.note('square', f, t, 0.16, 0.06, 420); }
  private pah(f: number, t: number) { this.note('sawtooth', f, t, 0.11, 0.075, 1700, 0.01); }
  /** Láminas de madera: fundamental corta, el armónico 3 típico del xilófono y el golpecito de la baqueta. */
  private xylo(f: number, t: number) {
    this.note('sine', f, t, 0.26, 0.27, 9000, 0.002);
    this.note('sine', f * 3, t, 0.1, 0.1, 12000, 0.002);
    this.note('triangle', f * 6.2, t, 0.03, 0.05, 14000, 0.001);
  }
  private kick(t: number, v: number) {
    const o = this.note('sine', 140, t, 0.17, v, 900, 0.003);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.1);
  }
  private snare(t: number, v: number) {
    this.hit(t, 'bandpass', 2400, v * 1.6, 0.11);
    this.note('triangle', 210, t, 0.06, v * 0.6, 1500, 0.002);
  }

  /** Trombón o trompeta según el brillo: el filtro se abre y se cierra («uah») y la afinación entra resbalando. */
  private brass(f: number, t: number, dur: number, from: number, out: AudioNode, vol: number, bright: number) {
    const { c } = this;
    const slide = Math.min(dur * 0.55, from > f * 0.9 && from <= f ? 0.04 : 0.2);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(bright * 0.22, t);
    lp.frequency.exponentialRampToValueAtTime(bright, t + Math.min(0.09, dur * 0.4));
    lp.frequency.exponentialRampToValueAtTime(bright * 0.42, t + dur);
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
      this.brass(freq(n), t, d, freq(n) * 1.03, this.out, 0.34, 1900);
      t += d + 0.04;
    }
  }

  private hit(t: number, type: BiquadFilterType, f: number, v: number, dur: number) {
    const s = this.c.createBufferSource();
    const flt = this.c.createBiquadFilter();
    const g = this.c.createGain();
    s.buffer = this.noise;
    flt.type = type;
    flt.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(flt).connect(g).connect(this.bus);
    s.start(t);
    s.stop(t + dur + 0.02);
  }
}
