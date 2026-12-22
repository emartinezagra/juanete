import { DifficultyManager } from './DifficultyManager.ts';
import { nearDoor, STAGE_LENGTH } from './StageManager.ts';
import { clamp, Rng } from './utils.ts';

export type SegmentKind = 'slope' | 'curve' | 'both';
export interface Segment { x0: number; x1: number; kind: SegmentKind; slope: number; curve: number }

const DX = 0.1;

/**
 * Camino procedural. La pendiente y la curvatura son funciones continuas de x;
 * la altura y la «profundidad» (el camino que se aleja o se acerca) son sus integrales.
 */
export class Terrain {
  readonly segments: Segment[] = [];
  private slopes: number[] = [0];
  private curves: number[] = [0];
  private heights: number[] = [0];
  private depths: number[] = [0];
  private nextX = DifficultyManager.FLAT_UNTIL;
  private lastCurve = 0;
  private lastSlope = 0;
  private active: Segment[] = [];
  private rng: Rng;
  private diff: DifficultyManager;

  constructor(rng: Rng, diff: DifficultyManager) {
    this.rng = rng;
    this.diff = diff;
  }

  slope(x: number) { return this.sample(this.slopes, x); }
  curve(x: number) { return this.sample(this.curves, x); }
  height(x: number) { return this.sample(this.heights, x); }
  /** -1 = camino alejado (al fondo), +1 = camino cerca de la cámara. */
  depth(x: number) { return this.sample(this.depths, x); }

  private sample(arr: number[], x: number) {
    if (x <= 0) return arr[0];
    this.ensure(x + DX);
    const f = x / DX;
    const i = Math.floor(f);
    return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
  }

  private ensure(x: number) {
    while ((this.slopes.length - 2) * DX < x) {
      const i = this.slopes.length;
      const px = i * DX;
      while (this.nextX < px + 1) this.addSegment();
      let s = 0;
      let c = 0;
      this.active = this.active.filter((g) => g.x1 > px);
      for (const g of this.active) {
        if (px < g.x0) continue;
        const r = this.diff.at(g.x0).ramp;
        const k = clamp(Math.min(px - g.x0, g.x1 - px) / r, 0, 1);
        const w = k * k * (3 - 2 * k);
        s += g.slope * w;
        c += g.curve * w;
      }
      this.slopes.push(s);
      this.curves.push(c);
      this.heights.push(this.heights[i - 1] + s * DX);
      // La profundidad sigue a la curva y vuelve despacio a su sitio en las rectas.
      const d = this.depths[i - 1];
      this.depths.push(clamp(d + (c * 0.55 - d * 0.12) * DX, -1, 1));
    }
  }

  private addSegment() {
    const { rng } = this;
    const len = rng.range(6, 10);
    // Ningún tramo cruza una puerta: el suelo es llano al cambiar de escenario.
    const behind = nearDoor(this.nextX, 0, 3);
    if (behind) this.nextX = behind + 3;
    const door = Math.ceil(this.nextX / STAGE_LENGTH) * STAGE_LENGTH;
    if (this.nextX + len > door - 1.5) this.nextX = door + 3;
    const x0 = this.nextX;
    const d = this.diff.at(x0);
    const roll = rng.next();
    const kind: SegmentKind = this.segments.length === 0 ? 'curve'
      : this.segments.length === 1 ? 'slope'
        : x0 > 120 && roll < 0.3 ? 'both' : roll < 0.62 ? 'slope' : 'curve';
    // Alternar el sentido evita que el camino se vaya de la pantalla; a veces repite para sorprender.
    const alt = (last: number) => (last === 0 ? rng.sign() : rng.next() < 0.75 ? -Math.sign(last) : Math.sign(last));
    const seg: Segment = { x0, x1: x0 + len, kind, slope: 0, curve: 0 };
    if (kind !== 'curve') this.lastSlope = seg.slope = alt(this.lastSlope) * d.maxSlope * rng.range(0.6, 1);
    if (kind !== 'slope') this.lastCurve = seg.curve = alt(this.lastCurve) * d.maxCurve * rng.range(0.6, 1);
    this.segments.push(seg);
    this.active.push(seg);
    this.nextX = seg.x1 + d.gap * rng.range(0.5, 1.3);
  }
}
