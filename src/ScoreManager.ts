import { cleanName, mergeRanking, type Entry } from './ChallengeManager.ts';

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

  /** Tu nombre se recuerda en este móvil. */
  get name() { try { return cleanName(this.store?.getItem('juanete.nombre')); } catch { return ''; } }
  set name(v: string) { try { this.store?.setItem('juanete.nombre', cleanName(v)); } catch { /* sin almacenamiento */ } }

  /** Ranking de amigos: todas las marcas que te han llegado por enlaces, guardadas solo en este móvil. */
  friends(add: Entry[] = []): Entry[] {
    let old: Entry[] = [];
    try {
      const raw: unknown = JSON.parse(this.store?.getItem('juanete.amigos') ?? '[]');
      if (Array.isArray(raw)) old = raw.map((e) => ({ name: cleanName(e?.name), meters: Math.floor(Number(e?.meters)) || 0 })).filter((e) => e.name && e.meters > 0);
    } catch { /* datos rotos: se empieza de cero */ }
    const all = mergeRanking(old, add).slice(0, 50);
    if (add.length) try { this.store?.setItem('juanete.amigos', JSON.stringify(all)); } catch { /* da igual */ }
    return all;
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
