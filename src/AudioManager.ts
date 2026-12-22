import { MusicPlayer } from './MusicPlayer.ts';
import type { KeyValue } from './ScoreManager.ts';

const KEY = 'juanete.sonido';

/** Medio segundo de silencio en WAV (8 bits, 8 kHz). */
function silentWav() {
  const n = 4000;
  const b = new Uint8Array(44 + n).fill(128, 44);
  const v = new DataView(b.buffer);
  const str = (at: number, t: string) => { for (let i = 0; i < t.length; i++) b[at + i] = t.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

/** Todo el sonido se sintetiza: cero descargas. El contexto nace en el primer toque (iOS/Chrome lo exigen). */
export class AudioManager {
  enabled: boolean;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noiseBuf!: AudioBuffer;
  private music: MusicPlayer | null = null;
  private mark: { real: number; audio: number } | null = null;
  private silent: HTMLAudioElement | null = null;
  private wantMusic = false;
  private wob: { o: OscillatorNode; g: GainNode } | null = null;
  private store: KeyValue | null;

  constructor(store: KeyValue | null) {
    this.store = store;
    let v: string | null = null;
    try { v = store?.getItem(KEY) ?? null; } catch { /* sin almacenamiento */ }
    this.enabled = v !== 'off';
  }

  /** ¿Ya se ha empezado a jugar? Antes de eso no se toca el audio del móvil. */
  get used() { return this.ctx !== null; }

  /** Llamar siempre desde un gesto del usuario. Se resuelve cuando ya puede sonar. */
  async unlock(): Promise<void> {
    if (!this.enabled) return;
    try {
      this.ignoreSilentSwitch(true);
      if (this.ctx && this.isFrozen()) this.discard();
      if (!this.ctx) this.build();
      const c = this.ctx as AudioContext | null;
      if (!c) return;
      if (c.state !== 'running') {
        // Safari antiguo solo se despierta si algo suena dentro del propio gesto.
        const s = c.createBufferSource();
        s.buffer = c.createBuffer(1, 1, 22050);
        s.connect(c.destination);
        s.start(0);
        await c.resume(); // «suspended», o «interrupted» tras una llamada o al volver de WhatsApp
        this.mark = null;
      }
    } catch { /* se reintenta en el siguiente toque */ }
  }

  private build() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const c = (this.ctx = new AC());
    this.out = c.createGain();
    this.out.gain.value = 0.55;
    const comp = c.createDynamicsCompressor();
    this.out.connect(comp);
    comp.connect(c.destination);
    this.noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.6), c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.music = new MusicPlayer(c, this.out, this.noiseBuf);
    if (this.wantMusic) this.music.play();
  }

  /** Fallo conocido de iOS: dice «running» pero su reloj no avanza. Solo se arregla creando otro contexto. */
  private isFrozen() {
    const c = this.ctx!;
    if (c.state !== 'running') { this.mark = null; return false; }
    const now = performance.now();
    if (!this.mark) { this.mark = { real: now, audio: c.currentTime }; return false; }
    if (now - this.mark.real < 1000) return false;
    const frozen = c.currentTime === this.mark.audio;
    this.mark = { real: now, audio: c.currentTime };
    return frozen;
  }

  private discard() {
    this.music?.stop();
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
    this.music = null;
    this.wob = null;
    this.mark = null;
  }

  /**
   * En iPhone, el interruptor de silencio apaga el audio web. Declarándolo «playback» suena como un vídeo;
   * para callarlo está el botón del juego. En iOS sin esa función se consigue con un <audio> mudo en bucle.
   */
  private ignoreSilentSwitch(on: boolean) {
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
    if (session) { session.type = on ? 'playback' : 'auto'; return; }
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios) return;
    if (on) {
      if (!this.silent) {
        this.silent = document.createElement('audio');
        this.silent.setAttribute('playsinline', '');
        this.silent.loop = true;
        this.silent.src = silentWav();
      }
      if (this.silent.paused) void this.silent.play().catch(() => {});
    } else this.silent?.pause();
  }

  toggle() {
    this.enabled = !this.enabled;
    try { this.store?.setItem(KEY, this.enabled ? 'on' : 'off'); } catch { /* da igual */ }
    if (this.enabled) void this.unlock();
    else this.suspend();
    return this.enabled;
  }

  suspend() {
    this.wobble(0);
    this.ignoreSilentSwitch(false);
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
  }

  setMusic(on: boolean) {
    this.wantMusic = on;
    if (on) this.music?.play(); else this.music?.stop();
  }
  tension(v: number) { if (this.music) this.music.tension = v; }

  private get on() { return this.enabled && this.ctx?.state === 'running'; }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, at = 0) {
    if (!this.on) return;
    const c = this.ctx!;
    const t = c.currentTime + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(freq: number, dur: number, vol: number, at = 0) {
    if (!this.on) return;
    const c = this.ctx!;
    const t = c.currentTime + at;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out);
    s.start(t);
    s.stop(t + dur);
  }

  step(foot: 0 | 1) { this.noise(foot ? 420 : 300, 0.09, 0.35); this.tone('sine', foot ? 135 : 105, 55, 0.09, 0.4); }
  hop() { this.tone('square', 260, 620, 0.13, 0.09); }
  trip() { this.noise(1400, 0.12, 0.5); this.tone('triangle', 190, 70, 0.2, 0.5); }
  slip() { this.tone('sine', 420, 1500, 0.28, 0.25); }
  item() { [523, 659, 784, 1047].forEach((f, i) => this.tone('square', f, f, 0.12, 0.12, i * 0.075)); }
  phase() { [392, 392, 587].forEach((f, i) => this.tone('triangle', f, f, 0.2, 0.3, i * 0.12)); }
  start() { this.tone('square', 330, 660, 0.12, 0.12); }
  record() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone('square', f, f, 0.18, 0.13, i * 0.09)); }
  whistleDown() { this.tone('sine', 1900, 420, 1.35, 0.13); }
  smash() { this.noise(3800, 0.28, 0.7); [2100, 1500, 2700].forEach((f, i) => this.tone('triangle', f, f * 0.7, 0.09, 0.16, 0.02 + i * 0.045)); }
  bonk() { this.tone('sine', 520, 130, 0.22, 0.7); this.tone('square', 980, 700, 0.07, 0.14); }
  boing() { this.tone('triangle', 130, 430, 0.16, 0.6); this.tone('triangle', 430, 190, 0.2, 0.4, 0.15); }
  flap() { for (let i = 0; i < 9; i++) this.noise(1100 + (i % 2) * 500, 0.07, 0.3, i * 0.085); }
  wind() { for (let i = 0; i < 5; i++) this.noise(500 + 420 * Math.sin(i), 0.55, 0.32, i * 0.3); }
  fall() { this.tone('sine', 1250, 160, 0.65, 0.22); }
  /** «Uoh, uoh, uoooh». */
  sadTrombone() { if (this.on) this.music?.sad(); }
  impact(force: number) { this.noise(900, 0.3, 0.9 * force); this.tone('sine', 120, 38, 0.32, 0.9 * force); }

  /** Sierra musical que sube con el peligro. 0 = silencio. */
  wobble(level: number) {
    if (!this.ctx) return;
    if (!this.wob) {
      if (level <= 0 || !this.on) return;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      g.gain.value = 0;
      o.connect(g).connect(this.out);
      o.start();
      this.wob = { o, g };
    }
    const t = this.ctx.currentTime;
    const l = this.enabled ? level : 0;
    this.wob.g.gain.setTargetAtTime(l * 0.11, t, 0.05);
    this.wob.o.frequency.setTargetAtTime(330 + l * 420 + Math.sin(t * 28) * 60 * l, t, 0.02);
  }
}
