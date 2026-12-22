import { DifficultyManager } from './DifficultyManager.ts';
import type { PhysicsController } from './PhysicsController.ts';
import { nearDoor, type Scene } from './StageManager.ts';
import { clamp, Rng } from './utils.ts';

export type HazardKind = 'drop' | 'ball' | 'pigeon' | 'gust';
export type DropSkin = 'pot' | 'shoe' | 'ham' | 'beer' | 'guitar' | 'tooth' | 'brush' | 'turkey' | 'turron' | 'cheese' | 'melon';

export interface Hazard {
  kind: HazardKind;
  skin: DropSkin;
  scene: Scene;
  /** Hacia dónde empuja. En los que caen se decide al golpear, según por qué lado le den. */
  dir: 1 | -1;
  t: number;
  /** Segundos de aviso antes del golpe. */
  warn: number;
  /** Segundos que sigue actuando después (paloma y viento). */
  hold: number;
  /** Punto de la acera al que cae. */
  x: number;
  state: 'warn' | 'active' | 'done';
  hit: boolean;
}

export type HazardEvent = { type: 'warn' | 'hit' | 'miss'; hazard: Hazard };

export const HAZARDS: Record<HazardKind, { warn: number; hold: number }> = {
  drop: { warn: 1.5, hold: 0 },
  ball: { warn: 1.15, hold: 0 },
  pigeon: { warn: 1.2, hold: 2.6 },
  gust: { warn: 0.8, hold: 1.4 },
};
export const HAZARD_LABELS: Record<Scene, Record<HazardKind, string>> = {
  street: { drop: '¡CUIDADO ARRIBA!', ball: '¡BALONAZO!', pigeon: '¡PALOMA!', gust: '¡VENTOLERA!' },
  bar: { drop: '¡VUELAN COSAS!', ball: '¡ACEITUNA!', pigeon: '¡PALOMA!', gust: '¡MENUDO ERUCTO!' },
  concert: { drop: '¡CUIDADO ARRIBA!', ball: '¡BALÓN DE PLAYA!', pigeon: '¡PALOMA ROCKERA!', gust: '¡SUBEN LOS GRAVES!' },
  clinic: { drop: '¡CUIDADO ARRIBA!', ball: '¡CARAMELO!', pigeon: '¡PALOMA SIN CITA!', gust: '¡CHORRO DE AIRE!' },
  xmas: { drop: '¡VUELA LA CENA!', ball: '¡TAPONAZO!', pigeon: '¡PALOMA DE LA PAZ!', gust: '¡EL CUÑADO OPINA!' },
  village: { drop: '¡CUIDADO ARRIBA!', ball: '¡GALLINA VOLADORA!', pigeon: '¡PALOMA DEL PUEBLO!', gust: '¡VENDAVAL!' },
};
export const DROP_FALL = 0.85;
const ORDER: HazardKind[] = ['drop', 'ball', 'pigeon', 'gust'];
const SKINS: Record<Scene, DropSkin[]> = { street: ['pot', 'shoe', 'ham'], bar: ['beer', 'ham'], concert: ['guitar', 'beer', 'shoe'], clinic: ['tooth', 'brush'], xmas: ['turkey', 'turron'], village: ['cheese', 'melon', 'shoe'] };

/**
 * Cosas que le pasan a Juanete sin pisarlas. Siempre avisan antes: las macetas se esquivan
 * cambiando el paso (inclinarse acelera o frena) y el resto se compensa cargando al lado contrario.
 */
export class HazardManager {
  current: Hazard | null = null;
  private nextX = DifficultyManager.HAZARDS_FROM;
  private introduced = 0;
  private rng: Rng;
  private diff: DifficultyManager;
  private sceneAt: (x: number) => Scene;

  constructor(rng: Rng, diff: DifficultyManager, sceneAt: (x: number) => Scene = () => 'street') {
    this.sceneAt = sceneAt;
    this.rng = rng;
    this.diff = diff;
  }

  start(kind: HazardKind, p: PhysicsController): Hazard {
    const { rng } = this;
    const s = HAZARDS[kind];
    const scene = this.sceneAt(p.x);
    this.current = {
      kind, scene, skin: rng.pick(SKINS[scene]), dir: rng.sign(), t: 0, warn: s.warn, hold: s.hold, state: 'warn', hit: false,
      // Apunta a donde estará la cabeza si no cambia nada.
      x: p.x + p.v * s.warn + Math.sin(p.theta) * 1.2 + rng.range(-0.12, 0.12),
    };
    return this.current;
  }

  /** Devuelve el par continuo (viento, paloma) y los sucesos de este paso. */
  update(dt: number, p: PhysicsController): { torque: number; events: HazardEvent[] } {
    const events: HazardEvent[] = [];
    const d = this.diff.at(p.x);
    if (!this.current && p.x >= this.nextX && !nearDoor(p.x, 4, 3)) {
      const kind = this.introduced < ORDER.length ? ORDER[this.introduced++] : this.rng.pick(ORDER);
      events.push({ type: 'warn', hazard: this.start(kind, p) });
      this.nextX = p.x + d.hazardGap * this.rng.range(0.75, 1.25);
    }
    const h = this.current;
    if (!h) return { torque: 0, events };
    h.t += dt;
    if (h.state === 'warn' && h.t >= h.warn) {
      h.state = h.hold ? 'active' : 'done';
      h.hit = true;
      const force = d.hazardForce;
      if (h.kind === 'drop') {
        const off = p.x + Math.sin(p.theta) * 1.6 - h.x;
        h.hit = Math.abs(off) < 0.34;
        // Si le da por delante lo echa hacia atrás, y al revés.
        h.dir = off >= 0 ? 1 : -1;
        if (h.hit) { p.impulse(0.72 * force * h.dir); p.v *= 0.7; }
      } else if (h.kind === 'ball') p.impulse(0.68 * force * h.dir);
      else if (h.kind === 'pigeon') p.impulse(0.2 * force * h.dir);
      events.push({ type: h.hit ? 'hit' : 'miss', hazard: h });
    }
    let torque = 0;
    if (h.state === 'active') {
      const k = clamp((h.t - h.warn) / h.hold, 0, 1);
      torque = h.kind === 'gust' ? 1.25 * d.hazardForce * h.dir * Math.sin(k * Math.PI) : 0.3 * d.hazardForce * h.dir;
      if (k >= 1) h.state = 'done';
    }
    // Se queda un instante más para que se vea cómo se estrella o se marcha.
    if (h.state === 'done' && h.t > h.warn + h.hold + 0.7) this.current = null;
    return { torque, events };
  }
}
