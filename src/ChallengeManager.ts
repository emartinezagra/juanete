export type Outcome = 'none' | 'won' | 'lost' | 'tied';
export interface ShareInput { meters: number; itemShare?: string | null }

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
  private base: string;

  /** true si el enlace apunta a este ordenador o a la red de casa: WhatsApp no lo hace pulsable. */
  readonly privateLink: boolean;

  constructor(href: string, publicUrl = '') {
    const url = new URL(href);
    this.target = ChallengeManager.parse(url.searchParams.get('challenge'));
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

  outcome(meters: number): Outcome {
    if (this.target === null) return 'none';
    return meters > this.target ? 'won' : meters === this.target ? 'tied' : 'lost';
  }

  /** En la cadena siempre viaja la mejor marca: si pierdes, el listón no baja. */
  nextTarget(meters: number) { return Math.max(meters, this.target ?? 0); }

  url(meters: number) {
    const t = this.nextTarget(meters);
    return t > 0 ? `${this.base}?challenge=${t}` : this.base;
  }

  message({ meters, itemShare }: ShareInput): string {
    // La URL va sola en su línea y sin nada pegado: así WhatsApp la detecta como vínculo.
    const link = `👇 Juega aquí:\n${this.url(meters)}`;
    const t = this.target ?? 0;
    switch (this.outcome(meters)) {
      case 'won':
        return `😎 ¡JA! He conseguido que Juanete camine ${m(meters)}. Tus ${m(t)} son cosa del pasado.\n\n¡Inténtalo otra vez!\n\n🩹 ${NAME}\n${link}`;
      case 'tied':
        return `😤 ¡EMPATE! Juanete ha caminado ${m(meters)}, clavado a tu marca. Esto hay que desempatarlo.\n\n¿Quién pasa de ${m(t)}?\n\n🩹 ${NAME}\n${link}`;
      case 'lost':
        return `😭 Me has ganado por ${m(t - meters)}: mi Juanete se ha caído a los ${m(meters)}. Pero esto no se va a quedar así...\n\nLa marca a batir sigue en ${m(t)}. ¿Quién se atreve a superarla?\n\n🩹 ${NAME}\n${link}`;
    }
    if (meters < 10) {
      return `😂 Mi Juanete se ha pegado el tortazo a los ${m(meters)}.\n\nTiene los pies recién operados y yo no he ayudado mucho.\n\n¿A que tú tampoco llegas lejos? Supérame si puedes.\n\n🩹 ${NAME}\n${link}`;
    }
    const why = itemShare ? `Tiene los pies recién operados, ${itemShare} y aun así` : 'Tiene los pies recién operados y aun así';
    return `😂 ¡He conseguido que Juanete camine ${m(meters)} sin partirse la crisma!\n\n${why} ha llegado más lejos que tú en toda tu vida.\n\n¿Te atreves a superarme?\n\n🩹 ${NAME}\n${link}`;
  }

  whatsappLink(input: ShareInput) {
    return `https://wa.me/?text=${encodeURIComponent(this.message(input))}`;
  }
}
