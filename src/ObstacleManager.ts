import { DifficultyManager } from './DifficultyManager.ts';
import { Rng } from './utils.ts';

export type ObstacleKind = 'pothole' | 'tile' | 'curb' | 'bump' | 'banana';

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  width: number;
  /** Hacia dónde empuja: +1 delante (derecha), -1 atrás (izquierda). Siempre visible en el dibujo. */
  dir: 1 | -1;
  hit: boolean;
}

export interface ObstacleSpec {
  name: string;
  width: number;
  /** Impulso angular (rad/s) a velocidad de referencia. */
  kick: number;
  /** Factor que se aplica a la velocidad de avance. */
  brake: number;
  from: number;
}

export const OBSTACLES: Record<ObstacleKind, ObstacleSpec> = {
  pothole: { name: '¡BACHE!', width: 0.6, kick: 0.42, brake: 0.72, from: 0 },
  tile: { name: '¡BALDOSA SUELTA!', width: 0.6, kick: 0.46, brake: 0.9, from: 25 },
  curb: { name: '¡ESCALÓN!', width: 0.5, kick: 0.58, brake: 0.55, from: 36 },
  bump: { name: '¡RAÍCES!', width: 0.7, kick: 0.5, brake: 0.6, from: 48 },
  banana: { name: '¡PLÁTANO!', width: 0.45, kick: 0.72, brake: 1.15, from: 60 },
};

const ORDER: ObstacleKind[] = ['pothole', 'tile', 'curb', 'bump', 'banana'];

/** Genera obstáculos por delante y decide cuándo los pisa un pie. */
export class ObstacleManager {
  list: Obstacle[] = [];
  private nextX = DifficultyManager.OBSTACLES_FROM;
  private introduced = 0;
  private rng: Rng;
  private diff: DifficultyManager;

  constructor(rng: Rng, diff: DifficultyManager) {
    this.rng = rng;
    this.diff = diff;
  }

  update(x: number) {
    while (this.nextX < x + 14) this.spawn();
    if (this.list.length && this.list[0].x < x - 8) this.list.shift();
  }

  private spawn() {
    const { rng } = this;
    const d = this.diff.at(this.nextX);
    // Cada tipo nuevo se estrena en solitario; después se mezclan.
    const next = ORDER[this.introduced];
    if (next && this.nextX >= OBSTACLES[next].from) {
      this.introduced++;
      this.add(next, this.nextX);
    } else {
      const kind = rng.pick(ORDER.slice(0, Math.max(1, this.introduced)));
      this.add(kind, this.nextX);
      if (rng.next() < d.cluster) {
        const n = rng.next() < 0.4 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          this.nextX += rng.range(1.3, 1.9);
          this.add(rng.next() < 0.6 ? 'pothole' : 'tile', this.nextX);
        }
      }
    }
    this.nextX += d.obstacleGap * rng.range(0.7, 1.3);
  }

  add(kind: ObstacleKind, x: number) {
    const dir = kind === 'banana' ? -1 : kind === 'tile' ? this.rng.sign() : 1;
    this.list.push({ kind, x, width: OBSTACLES[kind].width, dir, hit: false });
  }

  /** Un pie acaba de apoyarse en footX: ¿ha pisado algo? */
  stepOn(footX: number): Obstacle | null {
    for (const o of this.list) {
      if (!o.hit && Math.abs(footX - o.x) < o.width / 2 + 0.06) {
        o.hit = true;
        return o;
      }
    }
    return null;
  }

  next(x: number): Obstacle | null {
    return this.list.find((o) => !o.hit && o.x > x) ?? null;
  }
}
