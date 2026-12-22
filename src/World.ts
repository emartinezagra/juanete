import { CarriedItem, ItemSchedule, type ItemKind, type ItemLoad } from './CarriedItems.ts';
import { DifficultyManager } from './DifficultyManager.ts';
import { HazardManager, type Hazard } from './HazardManager.ts';
import { OBSTACLES, ObstacleManager, type Obstacle } from './ObstacleManager.ts';
import { PHYS, PhysicsController } from './PhysicsController.ts';
import { StageManager } from './StageManager.ts';
import { Terrain } from './Terrain.ts';
import { clamp, Rng, type Dir } from './utils.ts';

export type WorldEvent =
  | { type: 'step'; foot: 0 | 1; x: number }
  | { type: 'hop' }
  | { type: 'trip'; obstacle: Obstacle }
  | { type: 'warn' | 'hit' | 'miss'; hazard: Hazard }
  | { type: 'pickup'; item: CarriedItem }
  | { type: 'drop'; kind: ItemKind }
  | { type: 'fall'; dir: 1 | -1 }
  | { type: 'impact'; force: number };

export const STEP = 1 / 120;

/** Simulación completa y determinista (misma semilla + mismas pulsaciones = misma partida). Sin DOM. */
export class World {
  readonly physics = new PhysicsController();
  readonly difficulty = new DifficultyManager();
  readonly stages: StageManager;
  readonly terrain: Terrain;
  readonly obstacles: ObstacleManager;
  readonly items: ItemSchedule;
  readonly hazards: HazardManager;
  lastHit: Hazard | null = null;
  lastHitAt = -99;
  load: ItemLoad | null = null;
  time = 0;
  lastTrip: Obstacle | null = null;
  lastTripAt = -99;
  /** Distancia oficial: se congela en el momento de la caída, no al acabar de rodar. */
  distance = 0;

  constructor(seed: number) {
    // Un generador por sistema: tocar los obstáculos no cambia el terreno.
    this.stages = new StageManager(new Rng(seed ^ 0x6a09e667));
    this.terrain = new Terrain(new Rng(seed), this.difficulty);
    this.obstacles = new ObstacleManager(new Rng(seed ^ 0x9e3779b9), this.difficulty, this.stages.sceneAt);
    this.hazards = new HazardManager(new Rng(seed ^ 0x2545f491), this.difficulty, this.stages.sceneAt);
    this.items = new ItemSchedule(new Rng(seed ^ 0x51ed270b));
  }

  step(dir: Dir): WorldEvent[] {
    const out: WorldEvent[] = [];
    const p = this.physics;
    const x = p.x;
    this.time += STEP;
    this.obstacles.update(x);

    if (!p.fallen) {
      const prev = this.items.current;
      const change = this.items.update(x);
      if (change === 'pickup') out.push({ type: 'pickup', item: this.items.current! });
      if (change === 'drop') out.push({ type: 'drop', kind: prev!.kind });
    }
    const item = this.items.current;
    this.load = item ? item.update(STEP, p.theta, p.omega, p.alpha, p.accel) : null;

    let push = 0;
    if (!p.fallen) {
      const h = this.hazards.update(STEP, p);
      push = h.torque;
      for (const e of h.events) {
        if (e.type === 'hit') { this.lastHit = e.hazard; this.lastHitAt = this.time; }
        out.push(e);
      }
    }

    const events = p.step(STEP, dir, {
      slope: this.terrain.slope(x),
      curve: this.terrain.curve(x),
      diff: this.difficulty.at(x),
      load: this.load,
      push,
    });
    if (!p.fallen) this.distance = Math.max(this.distance, p.x);

    for (const e of events) {
      out.push(e);
      if (e.type === 'step') {
        const o = this.obstacles.stepOn(e.x);
        if (o) {
          const s = OBSTACLES[o.kind];
          // Tropezar deprisa duele más: correr es rentable, pero arriesgado.
          p.impulse(s.kick * o.dir * clamp(p.v / PHYS.refSpeed, 0.5, 1.5), 1 + (this.load?.inertia ?? 0));
          p.v *= s.brake;
          this.lastTrip = o;
          this.lastTripAt = this.time;
          out.push({ type: 'trip', obstacle: o });
        }
      }
    }
    return out;
  }
}
