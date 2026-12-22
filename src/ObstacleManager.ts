import { DifficultyManager } from './DifficultyManager.ts';
import { nearDoor, type Scene } from './StageManager.ts';
import { Rng } from './utils.ts';

export type ObstacleKind = 'pothole' | 'tile' | 'curb' | 'bump' | 'banana';

export interface Obstacle {
  kind: ObstacleKind;
  x: number;
  width: number;
  /** Hacia dónde empuja: +1 delante (derecha), -1 atrás (izquierda). Siempre visible en el dibujo. */
  dir: 1 | -1;
  hit: boolean;
  /** Según el escenario, el mismo tropiezo es un bache, un borracho, un cable o una dentadura. */
  scene: Scene;
}

export interface ObstacleSpec {
  width: number;
  /** Impulso angular (rad/s) a velocidad de referencia. */
  kick: number;
  /** Factor que se aplica a la velocidad de avance. */
  brake: number;
  from: number;
}

export const OBSTACLES: Record<ObstacleKind, ObstacleSpec> = {
  pothole: { width: 0.6, kick: 0.52, brake: 0.72, from: 0 },
  tile: { width: 0.6, kick: 0.57, brake: 0.9, from: 25 },
  curb: { width: 0.5, kick: 0.7, brake: 0.55, from: 36 },
  bump: { width: 0.7, kick: 0.61, brake: 0.6, from: 48 },
  banana: { width: 0.45, kick: 0.84, brake: 1.15, from: 60 },
};

export const OBSTACLE_NAMES: Record<Scene, Record<ObstacleKind, string>> = {
  street: { pothole: '¡BACHE!', tile: '¡BALDOSA SUELTA!', curb: '¡ESCALÓN!', bump: '¡RAÍCES!', banana: '¡PLÁTANO!' },
  bar: { pothole: '¡UNO DURMIENDO!', tile: '¡CERVEZA!', curb: '¡TABURETE!', bump: '¡BOTELLAS!', banana: '¡GAMBAS!' },
  concert: { pothole: '¡CABLES!', tile: '¡CUBATA!', curb: '¡ALTAVOZ!', bump: '¡FAN DESMAYADO!', banana: '¡PÚA!' },
  clinic: { pothole: '¡DENTADURA!', tile: '¡PASTA DE DIENTES!', curb: '¡MALETÍN!', bump: '¡MANGUERA!', banana: '¡ENJUAGUE!' },
  xmas: { pothole: '¡TRENECITO!', tile: '¡CAVA!', curb: '¡REGALO!', bump: '¡LUCES!', banana: '¡LANGOSTINOS!' },
  village: { pothole: '¡BOÑIGA!', tile: '¡ADOQUÍN!', curb: '¡PACA DE PAJA!', bump: '¡GALLINA!', banana: '¡SANDÍA!' },
};

const ORDER: ObstacleKind[] = ['pothole', 'tile', 'curb', 'bump', 'banana'];

/** Genera obstáculos por delante y decide cuándo los pisa un pie. */
export class ObstacleManager {
  list: Obstacle[] = [];
  private nextX = DifficultyManager.OBSTACLES_FROM;
  private introduced = 0;
  private rng: Rng;
  private diff: DifficultyManager;
  private sceneAt: (x: number) => Scene;

  constructor(rng: Rng, diff: DifficultyManager, sceneAt: (x: number) => Scene = () => 'street') {
    this.sceneAt = sceneAt;
    this.rng = rng;
    this.diff = diff;
  }

  update(x: number) {
    while (this.nextX < x + 14) this.spawn();
    if (this.list.length && this.list[0].x < x - 8) this.list.shift();
  }

  private spawn() {
    const { rng } = this;
    const door = nearDoor(this.nextX);
    if (door) this.nextX = door + 4 + rng.range(0, 2);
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
    if (nearDoor(x)) return;
    const dir = kind === 'banana' ? -1 : kind === 'tile' ? this.rng.sign() : 1;
    this.list.push({ kind, x, width: OBSTACLES[kind].width, dir, hit: false, scene: this.sceneAt(x) });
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
