export interface KeyValue { getItem(k: string): string | null; setItem(k: string, v: string): void }

const KEY = 'juanete.record';
const PLAYS = 'juanete.partidas';

/** Distancia en metros enteros y récord personal en localStorage. */
export class ScoreManager {
  best = 0;
  plays = 0;
  private store: KeyValue | null;

  constructor(store: KeyValue | null) {
    this.store = store;
    this.best = this.read(KEY);
    this.plays = this.read(PLAYS);
  }

  /** Metros completos recorridos: 127,9 m son 127. */
  static meters(distance: number) { return Math.max(0, Math.floor(distance)); }

  submit(meters: number): { isRecord: boolean; previous: number } {
    const previous = this.best;
    this.plays++;
    this.write(PLAYS, this.plays);
    const isRecord = meters > previous;
    if (isRecord) {
      this.best = meters;
      this.write(KEY, meters);
    }
    return { isRecord, previous };
  }

  private read(k: string) {
    try {
      const n = Number(this.store?.getItem(k));
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch { return 0; }
  }
  private write(k: string, v: number) {
    try { this.store?.setItem(k, String(v)); } catch { /* modo privado o cuota llena: se juega igual */ }
  }
}

/** localStorage puede lanzar excepción con solo tocarlo (cookies bloqueadas). */
export function safeStorage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
