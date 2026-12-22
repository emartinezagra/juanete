import { cleanName, mergeRanking, type Entry } from './ChallengeManager.ts';

export interface KeyValue { getItem(k: string): string | null; setItem(k: string, v: string): void }

const KEY = 'juanete.record';
const PLAYS = 'juanete.partidas';

const NAME = 'juanete.nombre';
const PLAYERS = 'juanete.jugadores';
const FRIENDS = 'juanete.amigos';
const same = (a: string, b: string) => a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es');

/** Distancia en metros enteros y récord de cada jugador que use este móvil. */
export class ScoreManager {
  plays = 0;
  /** Nombre del jugador actual; vacío hasta que se lo ponga. */
  name = '';
  private players: Entry[] = [];
  /** Récord de quien aún no ha puesto nombre. */
  private anonymous = 0;
  private previous = 0;
  private store: KeyValue | null;

  constructor(store: KeyValue | null) {
    this.store = store;
    this.plays = this.read(PLAYS);
    this.name = cleanName(this.get(NAME));
    this.players = this.list(PLAYERS);
    this.anonymous = this.read(KEY);
    // Versiones anteriores guardaban un solo récord por móvil: pasa a quien tenía puesto el nombre.
    if (this.name && this.anonymous) this.give(this.name, this.anonymous);
  }

  /** Metros completos recorridos: 127,9 m son 127. */
  static meters(distance: number) { return Math.max(0, Math.floor(distance)); }

  get best() { return this.name ? this.players.find((p) => same(p.name, this.name))?.meters ?? 0 : this.anonymous; }

  submit(meters: number): { isRecord: boolean; previous: number } {
    const previous = (this.previous = this.best);
    this.plays++;
    this.set(PLAYS, String(this.plays));
    const isRecord = meters > previous;
    if (isRecord) this.adopt(meters);
    return { isRecord, previous };
  }

  /** Sube el récord del jugador actual (partida nueva, o marca recuperada de otro móvil). */
  adopt(meters: number) {
    if (meters <= this.best) return;
    if (this.name) this.players = mergeRanking(this.players, [{ name: this.name, meters }]);
    else this.anonymous = meters;
    this.save();
  }

  /**
   * Cambia de jugador. claim = metros de la partida que se está firmando ahora mismo: si el móvil
   * tenía el nombre de otra persona, la marca es de quien firma y la otra recupera la suya.
   */
  setName(raw: string, claim = 0) {
    const name = cleanName(raw);
    if (!name) return;
    const old = this.name;
    if (!old) { if (this.anonymous) this.give(name, this.anonymous); } else if (!same(old, name) && claim) {
      this.players = this.players.map((p) => (same(p.name, old) ? { ...p, meters: this.previous } : p)).filter((p) => p.meters > 0);
      this.give(name, claim);
    }
    this.name = name;
    // Si solo cambian mayúsculas o acentos de caja, se queda la forma nueva.
    this.players = this.players.map((p) => (same(p.name, name) ? { ...p, name } : p));
    this.save();
  }

  private give(name: string, meters: number) {
    this.players = mergeRanking(this.players, [{ name, meters }]);
    this.anonymous = 0;
    this.save();
  }

  private save() {
    this.set(NAME, this.name);
    this.set(PLAYERS, JSON.stringify(this.players.slice(0, 30)));
    this.set(KEY, String(this.anonymous));
  }

  /** Ranking de este móvil: quienes han jugado en él más las marcas que han llegado en enlaces. */
  friends(add: Entry[] = []): Entry[] {
    const all = mergeRanking(this.list(FRIENDS), add).slice(0, 50);
    if (add.length) this.set(FRIENDS, JSON.stringify(all));
    return mergeRanking(all, this.players);
  }

  private list(k: string): Entry[] {
    try {
      const raw: unknown = JSON.parse(this.get(k) || '[]');
      if (Array.isArray(raw)) return mergeRanking(raw.map((e) => ({ name: cleanName(e?.name), meters: Math.floor(Number(e?.meters)) || 0 })).filter((e) => e.name && e.meters > 0));
    } catch { /* datos rotos: se empieza de cero */ }
    return [];
  }
  private read(k: string) { const n = Number(this.get(k)); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; }
  private get(k: string) { try { return this.store?.getItem(k) ?? ''; } catch { return ''; } }
  private set(k: string, v: string) { try { this.store?.setItem(k, v); } catch { /* modo privado o cuota llena: se juega igual */ } }
}

/** localStorage puede lanzar excepción con solo tocarlo (cookies bloqueadas). */
export function safeStorage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}
