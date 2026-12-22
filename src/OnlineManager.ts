import type { Entry } from './ChallengeManager.ts';

declare const __API_URL__: string;

/** Contador y ranking mundial. Si no hay servidor (GitHub Pages, local), todo esto calla y el juego sigue igual. */
export class OnlineManager {
  enabled = false;
  private url: string;
  private game: Promise<string | null> = Promise.resolve(null);

  constructor(publicSite: boolean) {
    this.url = __API_URL__ || (publicSite && !location.hostname.endsWith('github.io') ? '/api/juego' : '');
    this.enabled = !!this.url;
  }

  private async send(body: object): Promise<Record<string, unknown> | null> {
    if (!this.enabled) return null;
    try {
      const r = await fetch(this.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true });
      return r.ok ? await r.json() : null;
    } catch { return null; }
  }

  /** Una visita por sesión de navegador. */
  visit(challenged: boolean) {
    let first = true;
    let again = false;
    try {
      again = sessionStorage.getItem('juanete.visita') === '1';
      first = localStorage.getItem('juanete.conocido') !== '1';
      sessionStorage.setItem('juanete.visita', '1');
      localStorage.setItem('juanete.conocido', '1');
    } catch { /* sin almacenamiento: cuenta como visita */ }
    if (!again) void this.send({ a: 'visita', nuevo: first, reto: challenged });
  }
  shared() { void this.send({ a: 'compartir' }); }
  start() { this.game = this.send({ a: 'empezar' }).then((r) => (typeof r?.id === 'string' ? r.id : null)); }

  /** Devuelve el puesto mundial, o null. Cada partida puntúa una vez. */
  async score(name: string, meters: number): Promise<number | null> {
    const id = await this.game;
    this.game = Promise.resolve(null);
    if (!id || !name || meters < 1) return null;
    const r = await this.send({ a: 'puntos', id, name, meters });
    return typeof r?.rank === 'number' ? r.rank : null;
  }

  /**
   * Iguala la marca de un jugador entre este móvil y el servidor: baja la que hizo en otro móvil o sube la que se
   * quedó aquí sin enviar. Devuelve la mejor.
   */
  async sync(name: string, best: number): Promise<number> {
    if (!this.enabled || !name) return best;
    try {
      const r = await fetch(`${this.url}?jugador=${encodeURIComponent(name)}`);
      if (!r.ok) return best;
      const meters = Number((await r.json()).meters) || 0;
      if (best > meters) await this.send({ a: 'recuperar', name, meters: Math.min(best, 300) });
      return Math.max(best, meters);
    } catch { return best; }
  }

  async top(): Promise<Entry[] | null> {
    if (!this.enabled) return null;
    try {
      const r = await fetch(this.url);
      if (!r.ok) return null;
      const { top } = await r.json();
      return Array.isArray(top) ? top.map((e) => ({ name: String(e.name), meters: Number(e.meters) })) : null;
    } catch { return null; }
  }
}
