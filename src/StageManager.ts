import { Rng } from './utils.ts';

export type Scene = 'street' | 'bar' | 'concert' | 'clinic' | 'xmas' | 'village';

/** Metros que dura la calle y cada uno de los demás escenarios. */
export const STREET_LENGTH = 25;
export const STAGE_LENGTH = 50;

export const SCENES: Record<Scene, { short: string; title: string; sub: string }> = {
  street: { short: 'La calle', title: 'LA CALLE', sub: 'De paseo por el barrio' },
  bar: { short: 'El bar', title: '¡AL BAR DE PACO!', sub: 'Todos van peor que tú. Y ninguno está operado' },
  concert: { short: 'El concierto', title: '¡DE CONCIERTO!', sub: 'Primera fila, pies recién operados. Gran plan' },
  clinic: { short: 'La clínica', title: '¡A LA CLÍNICA DENTAL!', sub: 'Tu propia consulta. Y tú con estos pies' },
  xmas: { short: 'La cena', title: '¡CENA CON LOS CUÑADOS!', sub: 'Ellos sí que saben de equilibrio. Y de todo' },
  village: { short: 'El pueblo', title: '¡AL PUEBLO!', sub: 'Aire puro, cuestas y una cabra que te mira mal' },
};

export const stageIndex = (x: number) => (x < STREET_LENGTH ? 0 : 1 + Math.floor((x - STREET_LENGTH) / STAGE_LENGTH));
export const stageStart = (i: number) => (i <= 0 ? 0 : STREET_LENGTH + (i - 1) * STAGE_LENGTH);
export const stageLength = (i: number) => (i <= 0 ? STREET_LENGTH : STAGE_LENGTH);

/** Alrededor de cada puerta hay un respiro: ni cuestas, ni obstáculos, ni cosas que caen. */
export function nearDoor(x: number, before = 2, after = 4) {
  const i = stageIndex(x);
  if (i > 0 && x < stageStart(i) + after) return stageStart(i);
  return x > stageStart(i + 1) - before ? stageStart(i + 1) : 0;
}

/** Empieza siempre en la calle; después, los demás al azar y sin repetir hasta que salen todos. */
export class StageManager {
  private order: Scene[] = ['street'];
  private rng: Rng;
  constructor(rng: Rng) { this.rng = rng; }

  at(index: number): Scene {
    while (this.order.length <= index) {
      const last = this.order[this.order.length - 1];
      const next = this.rng.shuffle<Scene>(['bar', 'concert', 'clinic', 'xmas', 'village']);
      if (next[0] === last) next.push(next.shift()!);
      this.order.push(...next);
    }
    return this.order[index];
  }
  sceneAt = (x: number): Scene => this.at(stageIndex(x));

  /** Reparto de los metros por escenario; la suma es siempre el total. */
  breakdown(meters: number): { scene: Scene; meters: number }[] {
    const out: { scene: Scene; meters: number }[] = [];
    for (let i = 0; stageStart(i) < meters || i === 0; i++) out.push({ scene: this.at(i), meters: Math.min(stageLength(i), meters - stageStart(i)) });
    return out;
  }
}
