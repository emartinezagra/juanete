import { clamp, lerp, smooth } from './utils.ts';

export interface Difficulty {
  /** Rigidez del «reflejo» de tobillo de Juanete: ayuda con inclinaciones pequeñas. */
  reflex: number;
  /** Amortiguación del cuerpo: al principio va «agarrotado», luego se suelta. */
  damping: number;
  /** Velocidad de crucero en m/s. */
  speed: number;
  /** Impulso angular que genera cada paso torpe. */
  stepKick: number;
  /** Pendiente máxima (tangente). */
  maxSlope: number;
  /** Empuje lateral máximo de las curvas. */
  maxCurve: number;
  /** Longitud (m) de la transición de entrada/salida de cuestas y curvas. */
  ramp: number;
  /** Metros llanos entre tramos especiales. */
  gap: number;
  /** Separación media entre obstáculos. */
  obstacleGap: number;
  /** Probabilidad de que un obstáculo venga acompañado de más. */
  cluster: number;
  /** Metros entre sustos (macetas, balones, palomas, viento) y fuerza con que pegan. */
  hazardGap: number;
  hazardForce: number;
}

export interface Phase { from: number; title: string; sub: string }

export const PHASES: readonly Phase[] = [
  { from: 17, title: 'SE ACABÓ LO LLANO', sub: 'Vienen curvas, cuestas y baches' },
  { from: 85, title: 'ESTO YA ES SENDERISMO', sub: 'Cuestas serias. Suerte, campeón' },
  { from: 160, title: 'NI EL TRAUMATÓLOGO SE LO CREE', sub: 'A partir de aquí, leyenda' },
  { from: 260, title: 'CAMINO DE SANTIAGO', sub: 'Con los pies así. Qué barbaridad' },
];

/** Única fuente de verdad de la curva de dificultad, en función de los metros recorridos. */
export class DifficultyManager {
  static readonly FLAT_UNTIL = 14;
  static readonly OBSTACLES_FROM = 15;
  static readonly HAZARDS_FROM = 8;

  at(x: number): Difficulty {
    const early = smooth(0, 35, x);
    const mid = smooth(12, 95, x);
    // Crece siempre, pero cada vez más despacio: no hay un muro, hay un desgaste.
    const late = 1 - Math.exp(-Math.max(0, x - 90) / 220);
    return {
      // Arranca inestable a propósito: hay que corregir desde el primer paso, pero con el cuerpo amortiguado.
      reflex: lerp(1.45, 1.8, early) - 0.4 * mid - 0.4 * late,
      damping: lerp(1.75, 1.35, early) - 0.25 * mid - 0.3 * late,
      speed: 1.25 + 0.35 * mid + 0.45 * late,
      stepKick: 0.07 + 0.04 * early + 0.04 * mid + 0.04 * late,
      maxSlope: 0.08 + 0.1 * mid + 0.12 * late,
      maxCurve: 0.3 + 0.35 * mid + 0.5 * late,
      ramp: lerp(2.6, 1.3, mid) - 0.6 * late,
      gap: lerp(5, 2.2, mid) - 1.2 * late,
      obstacleGap: lerp(12, 7.8, mid) - 2.6 * late,
      hazardGap: lerp(15, 11, mid) - 3 * late,
      hazardForce: lerp(0.65, 0.9, mid) + 0.25 * late,
      cluster: clamp(0.35 * smooth(80, 140, x) + 0.35 * late, 0, 0.7),
    };
  }
}
