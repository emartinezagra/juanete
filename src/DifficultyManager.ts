import { stageIndex, STAGE_LENGTH } from './StageManager.ts';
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

/** Única fuente de verdad de la curva de dificultad, en función de los metros recorridos. */
export class DifficultyManager {
  static readonly FLAT_UNTIL = 14;
  static readonly OBSTACLES_FROM = 15;
  static readonly HAZARDS_FROM = 8;

  at(x: number): Difficulty {
    const early = smooth(0, 35, x);
    const mid = smooth(12, 95, x);
    // Cada escenario es un escalón: más velocidad y menos equilibrio que el anterior. Entra en los primeros metros.
    const i = stageIndex(x);
    const level = i === 0 ? 0 : i - 1 + smooth(0, 6, x - i * STAGE_LENGTH);
    // Los escalones son cada vez más bajos: siempre es peor, pero nunca físicamente imposible.
    const step = 1 - Math.exp(-level / 5);
    return {
      // Arranca inestable a propósito: hay que corregir desde el primer paso, pero con el cuerpo amortiguado.
      reflex: lerp(1.45, 1.8, early) - 0.25 * mid - 0.95 * step,
      damping: lerp(1.75, 1.35, early) - 0.15 * mid - 0.6 * step,
      speed: 1.25 + 0.2 * mid + 1.25 * step,
      stepKick: 0.07 + 0.04 * early + 0.03 * mid + 0.08 * step,
      maxSlope: 0.08 + 0.08 * mid + 0.15 * step,
      maxCurve: 0.3 + 0.3 * mid + 0.45 * step,
      ramp: lerp(2.6, 1.4, mid) - 0.6 * step,
      gap: lerp(5, 2.4, mid) - 1.3 * step,
      obstacleGap: lerp(12, 8, mid) - 2.6 * step,
      hazardGap: lerp(15, 11.5, mid) - 3 * step,
      hazardForce: lerp(0.65, 0.88, mid) + 0.3 * step,
      cluster: clamp(0.8 * step, 0, 0.6),
    };
  }
}
