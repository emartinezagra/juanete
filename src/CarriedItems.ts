import { nearDoor } from './StageManager.ts';
import { clamp, Rng } from './utils.ts';
import { PHYS } from './PhysicsController.ts';

export type ItemKind = 'bag' | 'bottle' | 'eggs' | 'oranges' | 'bread' | 'twobags';

export interface ItemSpec {
  title: string;
  sub: string;
  /** «... lleva X y aun así...» para el mensaje de WhatsApp. */
  share: string;
  mass: number;
  /** Altura del punto de agarre sobre el suelo. */
  h: number;
  /** Desplazamiento horizontal del agarre respecto al eje del cuerpo. */
  x: number;
  /** Longitud del péndulo (0 = no cuelga). */
  len: number;
  damping: number;
}

export const ITEMS: Record<ItemKind, ItemSpec> = {
  bag: { title: 'LA BOLSA DE LA COMPRA', sub: 'Se balancea y tira de él', share: 'va cargado con la bolsa de la compra', mass: 0.17, h: 0.78, x: 0.24, len: 0.42, damping: 0.6 },
  bread: { title: 'UNA BARRA DE PAN', sub: 'Larga como un día sin ídem', share: 'lleva una barra de pan bajo el brazo', mass: 0.16, h: 1.12, x: -0.2, len: 0, damping: 0 },
  bottle: { title: 'BOTELLA EN LA CABEZA', sub: '¿Y esto a quién se le ocurre?', share: 'lleva una botella en la cabeza', mass: 0.085, h: 1.9, x: 0, len: 0, damping: 0 },
  eggs: { title: 'UNA CAJA DE HUEVOS', sub: 'Pesa por delante. ¡Que son camperos!', share: 'lleva una caja de huevos en las manos', mass: 0.1, h: 1.05, x: 0.36, len: 0, damping: 0 },
  oranges: { title: 'DOS KILOS DE NARANJAS', sub: 'Con mucho, pero mucho vaivén', share: 'va cargado con dos kilos de naranjas', mass: 0.18, h: 0.78, x: 0.17, len: 0.55, damping: 0.35 },
  twobags: { title: 'DOS BOLSAS DEL SÚPER', sub: 'Un solo viaje, como los valientes', share: 'lleva dos bolsas del súper en un solo viaje', mass: 0.16, h: 0.78, x: 0.22, len: 0.42, damping: 0.5 },
};

interface Pendulum { x: number; h: number; angle: number; vel: number }

export interface ItemLoad { torque: number; inertia: number; comX: number; mass: number; comH: number }

const G_ITEM = 7; // gravedad «de dibujos» para los colgantes: vaivén visible, sin latigazos

/**
 * Objeto transportado como cuerpo acoplado: tiene masa, inercia y estado propio, y
 * devuelve al cuerpo la reacción real (tensión del asa, peso desplazado, masa en alto).
 */
export class CarriedItem {
  readonly kind: ItemKind;
  readonly spec: ItemSpec;
  readonly pendulums: Pendulum[] = [];
  /** Bamboleo relativo (botella sobre la cabeza, barra de pan bajo el brazo). */
  wobble = 0;
  wobbleVel = 0;
  /** 0..1: el peso entra poco a poco al recogerlo, para que no sea un golpe injusto. */
  grip = 0;
  age = 0;

  constructor(kind: ItemKind) {
    this.kind = kind;
    const s = (this.spec = ITEMS[kind]);
    if (s.len) this.pendulums.push({ x: s.x, h: s.h, angle: 0, vel: 0 });
    if (kind === 'twobags') this.pendulums.push({ x: -s.x, h: s.h, angle: 0, vel: 0 });
  }

  /** theta/alpha: inclinación y aceleración angular del cuerpo; accel: aceleración de avance. */
  update(dt: number, theta: number, omega: number, alpha: number, accel: number): ItemLoad {
    this.age += dt;
    this.grip = clamp(this.age / 1.1, 0, 1);
    const s = this.spec;
    const m = s.mass * this.grip;
    const sin = Math.sin(theta);
    const cos = Math.cos(theta);
    let torque = 0;
    let inertia = 0;
    let mx = 0;
    let mh = 0;
    let mass = 0;

    for (const p of this.pendulums) {
      const handA = clamp(p.h * alpha + accel, -9, 9);
      const acc = (-G_ITEM * Math.sin(p.angle) - handA * Math.cos(p.angle)) / s.len - s.damping * p.vel;
      p.vel += acc * dt;
      p.angle = clamp(p.angle + p.vel * dt, -1.4, 1.4);
      const tension = Math.max(0, m * (G_ITEM * Math.cos(p.angle) + s.len * p.vel * p.vel));
      const handX = p.x * cos + p.h * sin;
      const handH = p.h * cos - p.x * sin;
      const k = PHYS.gravity / G_ITEM;
      // Momento de la tensión respecto a los pies: componente vertical (peso) + horizontal (tirón).
      torque += tension * Math.cos(p.angle) * handX * k + tension * Math.sin(p.angle) * handH * 0.9;
      inertia += m * p.h * p.h * 0.35;
      mx += m * (handX + s.len * Math.sin(p.angle));
      mh += m * p.h;
      mass += m;
    }

    if (!this.pendulums.length) {
      const isBottle = this.kind === 'bottle';
      // Muelle poco amortiguado: la botella va siempre con retraso respecto a la cabeza.
      const spring = isBottle ? 26 : 34;
      const c = isBottle ? 1.6 : 2.2;
      this.wobbleVel += (-spring * this.wobble - c * this.wobbleVel - alpha * 1.3 + omega * (isBottle ? 1.1 : 0.4)) * dt;
      this.wobble = clamp(this.wobble + this.wobbleVel * dt, -0.6, 0.6);
      const lag = isBottle ? this.wobble : this.wobble * 0.25;
      const comX = s.x * cos + s.h * Math.sin(theta + lag * 0.5);
      torque += m * PHYS.gravity * comX;
      if (isBottle) torque += m * spring * this.wobble * 0.55;
      inertia += m * s.h * s.h;
      if (this.kind === 'bread') inertia += 0.22 * this.grip; // barra larga: cuesta arrancarla y pararla
      mx += m * comX;
      mh += m * s.h;
      mass += m;
    }
    return { torque, inertia, comX: mass ? mx / mass : 0, comH: mass ? mh / mass : 0, mass };
  }
}

/** Cuándo aparece y cuándo suelta cada encargo. */
export class ItemSchedule {
  current: CarriedItem | null = null;
  static readonly FIRST = 11;
  static readonly DURATION = 17;
  static readonly GAP = 5;
  private nextAt = ItemSchedule.FIRST;
  private dropAt = Infinity;
  private queue: ItemKind[];
  private last: ItemKind = 'bag';
  private rng: Rng;

  constructor(rng: Rng) {
    this.rng = rng;
    // De lo razonable a lo absurdo, con sorpresa dentro de cada escalón.
    this.queue = [...rng.shuffle<ItemKind>(['bag', 'bread']), ...rng.shuffle<ItemKind>(['bottle', 'eggs', 'oranges']), 'twobags'];
  }

  update(x: number): 'pickup' | 'drop' | null {
    if (this.current && x >= this.dropAt) {
      this.current = null;
      this.nextAt = x + ItemSchedule.GAP;
      return 'drop';
    }
    if (!this.current && x >= this.nextAt && !nearDoor(x, 3, 5)) {
      const pool = (Object.keys(ITEMS) as ItemKind[]).filter((k) => k !== this.last);
      this.last = this.queue.shift() ?? this.rng.pick(pool);
      this.current = new CarriedItem(this.last);
      this.dropAt = x + ItemSchedule.DURATION;
      return 'pickup';
    }
    return null;
  }
}
