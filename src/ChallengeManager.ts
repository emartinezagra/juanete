export type Outcome = 'none' | 'won' | 'lost' | 'tied';
export interface ShareInput { meters: number; itemShare?: string | null; name?: string }
export interface Entry { name: string; meters: number }

const MAX_NAMES = 8;
/** Letras, números, espacios y guiones; 14 caracteres. Igual que en api/juego.js. */
export function cleanName(raw: string | null | undefined) {
  return String(raw ?? '').normalize('NFC').replace(/[^\p{L}\p{N} -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
}
const same = (a: string, b: string) => a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es');

/** Junta listas quedándose con la mejor marca de cada nombre, de mayor a menor. */
export function mergeRanking(...lists: Entry[][]): Entry[] {
  const out: Entry[] = [];
  for (const e of lists.flat()) {
    const old = out.find((o) => same(o.name, e.name));
    if (!old) out.push({ ...e }); else if (e.meters > old.meters) old.meters = e.meters;
  }
  return out.sort((a, b) => b.meters - a.meters);
}

const NAME = 'JUANETE: ¡NO TE ME CAIGAS!';
const MAX = 99999;
const m = (n: number) => `${n} ${n === 1 ? 'metro' : 'metros'}`;

/** ¿Es una dirección que un amigo pueda abrir desde su móvil? */
function isPublic(u: URL) {
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
  const h = u.hostname;
  if (!h.includes('.') || h.startsWith('[') || /\.(local|lan|home|internal|localhost)$/.test(h)) return false;
  return !/^(127|10|0)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(h);
}

/** El reto viaja entero en la URL (?challenge=127): ni servidor, ni cuentas. */
export class ChallengeManager {
  readonly target: number | null;
  /** Quién manda el reto y marcas del grupo que vienen en el enlace. */
  readonly from: string;
  readonly group: Entry[];
  private base: string;
  /** Mejor marca propia desde que se abrió este enlace. */
  private mine = 0;

  /** true si el enlace apunta a este ordenador o a la red de casa: WhatsApp no lo hace pulsable. */
  readonly privateLink: boolean;

  constructor(href: string, publicUrl = '') {
    const url = new URL(href);
    this.target = ChallengeManager.parse(url.searchParams.get('challenge'));
    this.from = this.target ? cleanName(url.searchParams.get('de')) : '';
    const group = this.target ? ChallengeManager.parseGroup(url.searchParams.get('r')) : [];
    // Sin lista en el enlace, la marca a batir es de quien reta.
    this.group = !group.length && this.from && this.target ? [{ name: this.from, meters: this.target }] : group;
    // Se conserva la ruta (sirve en subcarpetas) y se descarta cualquier otro parámetro (fbclid, etc.).
    const local = !isPublic(url);
    this.base = local && publicUrl ? publicUrl : url.origin + url.pathname;
    this.privateLink = local && !publicUrl;
  }

  static parse(raw: string | null): number | null {
    if (!raw || !/^\d{1,7}([.,]\d+)?$/.test(raw.trim())) return null;
    const n = parseInt(raw, 10);
    return n >= 1 && n <= MAX ? n : null;
  }

  /** Formato: Gabino.127_Ana.90 (sin caracteres que rompan el vínculo en WhatsApp). */
  static parseGroup(raw: string | null): Entry[] {
    const list = (raw ?? '').slice(0, 400).split('_').slice(0, MAX_NAMES).map((p) => {
      const i = p.lastIndexOf('.');
      return { name: cleanName(p.slice(0, i)), meters: ChallengeManager.parse(p.slice(i + 1)) ?? 0 };
    });
    return mergeRanking(list.filter((e) => e.name && e.meters));
  }

  /** De quién es la marca a batir, si se sabe. */
  get holder(): string { return this.group.find((e) => e.meters === this.target)?.name ?? (this.group.length ? '' : this.from); }

  /** El grupo más tu mejor marca de esta tanda. */
  ranking(name: string, meters: number): Entry[] {
    this.mine = Math.max(this.mine, meters);
    const own = name && this.mine ? [{ name, meters: this.mine }] : [];
    return mergeRanking(this.group, own).slice(0, MAX_NAMES);
  }

  outcome(meters: number): Outcome {
    if (this.target === null) return 'none';
    return meters > this.target ? 'won' : meters === this.target ? 'tied' : 'lost';
  }

  /** En la cadena siempre viaja la mejor marca: si pierdes, el listón no baja. */
  nextTarget(meters: number) { return Math.max(meters, this.target ?? 0); }

  url(meters: number, name = '') {
    const t = this.nextTarget(meters);
    if (!t) return this.base;
    const q = new URLSearchParams({ challenge: String(t) });
    if (name) q.set('de', name);
    const r = this.ranking(name, meters);
    if (r.length) q.set('r', r.map((e) => `${e.name}.${e.meters}`).join('_'));
    return `${this.base}?${q}`;
  }

  message(input: ShareInput): string {
    const name = cleanName(input.name);
    const who = name ? `🥊 *${name} te reta a JUANETE*\n\n` : '';
    return who + this.body({ ...input, name });
  }

  private body({ meters, itemShare, name = '' }: ShareInput): string {
    const list = this.ranking(name, meters);
    const table = list.length > 1 ? `🏆 *Ranking*\n${list.slice(0, 5).map((e, i) => `${i + 1}. ${e.name}: ${e.meters} m`).join('\n')}\n\n` : '';
    // La URL va sola en su línea y sin nada pegado: así WhatsApp la detecta como vínculo.
    const link = `${table}👇 Juega aquí:\n${this.url(meters, name)}`;
    const t = this.target ?? 0;
    switch (this.outcome(meters)) {
      case 'won':
        return `😎 ¡JA! He conseguido que Juanete camine ${m(meters)}. Tus ${m(t)} son cosa del pasado.\n\n¡Inténtalo otra vez!\n\n🩹 ${NAME}\n\n${link}`;
      case 'tied':
        return `😤 ¡EMPATE! Juanete ha caminado ${m(meters)}, clavado a tu marca. Esto hay que desempatarlo.\n\n¿Quién pasa de ${m(t)}?\n\n🩹 ${NAME}\n\n${link}`;
      case 'lost':
        return `😭 Me has ganado por ${m(t - meters)}: mi Juanete se ha caído a los ${m(meters)}. Pero esto no se va a quedar así...\n\nLa marca a batir sigue en ${m(t)}. ¿Quién se atreve a superarla?\n\n🩹 ${NAME}\n\n${link}`;
    }
    if (meters < 10) {
      return `😂 Mi Juanete se ha pegado el tortazo a los ${m(meters)}.\n\nTiene los pies recién operados y yo no he ayudado mucho.\n\n¿A que tú tampoco llegas lejos? Supérame si puedes.\n\n🩹 ${NAME}\n\n${link}`;
    }
    const why = itemShare ? `Tiene los pies recién operados, ${itemShare} y aun así` : 'Tiene los pies recién operados y aun así';
    return `😂 ¡He conseguido que Juanete camine ${m(meters)} sin partirse la crisma!\n\n${why} ha llegado más lejos que tú en toda tu vida.\n\n¿Te atreves a superarme?\n\n🩹 ${NAME}\n\n${link}`;
  }

  whatsappLink(input: ShareInput) {
    return `https://wa.me/?text=${encodeURIComponent(this.message(input))}`;
  }
}
