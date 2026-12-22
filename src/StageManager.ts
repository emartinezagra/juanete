import { Rng } from './utils.ts';

export type Scene = 'street' | 'bar' | 'concert' | 'clinic';

/** Metros que dura cada escenario. */
export const STAGE_LENGTH = 50;

export const SCENES: Record<Scene, { short: string; title: string; sub: string }> = {
  street: { short: 'La calle', title: 'LA CALLE', sub: 'De paseo por el barrio' },
  bar: { short: 'El bar', title: '¡AL BAR DE PACO!', sub: 'Todos van peor que tú. Y ninguno está operado' },
  concert: { short: 'El concierto', title: '¡DE CONCIERTO!', sub: 'Primera fila, pies recién operados. Gran plan' },
  clinic: { short: 'La clínica', title: '¡A LA CLÍNICA DENTAL!', sub: 'Tu propia consulta. Y tú con estos pies' },
};

export const stageIndex = (x: number) => Math.max(0, Math.floor(x / STAGE_LENGTH));

/** Alrededor de cada puerta hay un respiro: ni cuestas, ni obstáculos, ni cosas que caen. */
export function nearDoor(x: number, before = 2, after = 4) {
  const door = Math.round(x / STAGE_LENGTH) * STAGE_LENGTH;
  return door > 0 && x > door - before && x < door + after ? door : 0;
}

/** Empieza siempre en la calle; después, los otros tres al azar y sin repetir hasta que salen todos. */
export class StageManager {
  private order: Scene[] = ['street'];
  private rng: Rng;
  constructor(rng: Rng) { this.rng = rng; }

  at(index: number): Scene {
    while (this.order.length <= index) {
      const last = this.order[this.order.length - 1];
      const next = this.rng.shuffle<Scene>(['bar', 'concert', 'clinic']);
      if (next[0] === last) next.push(next.shift()!);
      this.order.push(...next);
    }
    return this.order[index];
  }
  sceneAt = (x: number): Scene => this.at(stageIndex(x));

  /** Reparto de los metros por escenario; la suma es siempre el total. */
  breakdown(meters: number): { scene: Scene; meters: number }[] {
    const out: { scene: Scene; meters: number }[] = [];
    for (let i = 0; i * STAGE_LENGTH < meters || i === 0; i++) out.push({ scene: this.at(i), meters: Math.min(STAGE_LENGTH, meters - i * STAGE_LENGTH) });
    return out;
  }
}
