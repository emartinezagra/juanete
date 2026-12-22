import type { World } from './World.ts';
import { PHYS } from './PhysicsController.ts';
import { clamp, damp, lerp, smooth } from './utils.ts';

export interface Vec { x: number; y: number }
export type Mood = 'calm' | 'worried' | 'panic' | 'pain' | 'happy' | 'ko';

/** Pose en metros, relativa al punto del suelo bajo Juanete. Y hacia abajo, como el canvas. */
export interface Pose {
  hip: Vec;
  shoulder: Vec;
  torso: number;
  head: Vec;
  headTilt: number;
  feet: [Vec & { rot: number; knee: Vec }, Vec & { rot: number; knee: Vec }];
  hands: [Vec, Vec];
  elbows: [Vec, Vec];
  /** 0 tranquilo .. 1 pánico: abre ojos y boca, sube cejas, hace sudar. */
  panic: number;
  mood: Mood;
  lookX: number;
  blink: number;
  mouth: number;
}

const HIP_H = 0.66;
const TORSO = 0.56;
const UP = Math.PI; // ángulo de brazo: 0 = colgando, PI = arriba

class Spring {
  v = 0;
  vel = 0;
  constructor(v = 0) { this.v = v; }
  to(target: number, k: number, c: number, dt: number) {
    this.vel += ((target - this.v) * k - this.vel * c) * dt;
    this.v += this.vel * dt;
    return this.v;
  }
}

/** Traduce el estado físico a una pose. No decide nada: exagera lo que la física ya está haciendo. */
export class AnimationController {
  private torso = new Spring();
  private head = new Spring();
  private arms = [new Spring(0.3), new Spring(-0.3)];
  private bends = [new Spring(0.3), new Spring(0.3)];
  private panic = 0;
  private windmill = 0;
  private painUntil = -1;
  private happyUntil = -1;
  private blinkAt = 2;
  private squash = new Spring();
  private mouth = 0;
  pose!: Pose;

  hurt(t: number) { this.painUntil = t + 0.55; this.squash.vel -= 1.6; }
  cheer(t: number) { this.happyUntil = t + 1.4; }
  footfall() { this.squash.vel -= 0.35; }

  update(dt: number, w: World, talking: boolean): Pose {
    const p = w.physics;
    const t = w.time;
    const th = p.theta;
    const fall = p.fallen ? smooth(0.95, 1.45, Math.abs(th)) : 0;
    const dir = Math.sign(th) || 1;
    const danger = smooth(0.16, 0.8, Math.abs(th) + Math.max(0, p.omega * dir) * 0.18);
    this.panic = damp(this.panic, p.fallen ? 1 : danger, danger > this.panic ? 14 : 4, dt);

    // Pequeño tembleque al andar + todo el torso va con retraso de muelle.
    const waddle = Math.sin((p.stance + p.swing) * Math.PI) * 0.05;
    const torso = p.fallen ? th : this.torso.to(th * 1.08 + waddle, 190, 17, dt);
    if (p.fallen) this.torso.v = th;
    const headRel = this.head.to(-th * 0.55 + clamp(-p.alpha * 0.05, -0.25, 0.25) + Math.sin(t * 24) * 0.07 * this.panic, 120, 9, dt);
    const sq = this.squash.to(0, 260, 15, dt);

    const bob = Math.abs(Math.sin(p.swing * Math.PI)) * 0.025 + p.hopY + sq;
    const legLean = lerp(th * 0.62, th, fall);
    const lie = 0.2;
    const hip: Vec = { x: Math.sin(legLean) * HIP_H, y: -Math.max(lie, Math.cos(legLean) * HIP_H + bob) };
    if (p.fallen) hip.y -= fall * 0.07; // en el suelo, con el culo en pompa
    const shoulder: Vec = { x: hip.x + Math.sin(torso) * TORSO, y: Math.min(-lie, hip.y - Math.cos(torso) * TORSO) };
    const headA = torso + headRel * (1 - fall);
    const head: Vec = { x: shoulder.x + Math.sin(headA) * 0.33, y: Math.min(-0.28, shoulder.y - Math.cos(headA) * 0.33) };

    const groundAt = (x: number) => -(w.terrain.height(p.x + x) - w.terrain.height(p.x));
    const slopeA = -Math.atan(w.terrain.slope(p.x));
    const feet = p.feet.map((f, i) => {
      let x = f.x - p.x;
      let y = groundAt(x) - f.lift - p.hopY * 1.1;
      let rot = slopeA + (f.lift > 0.02 ? -f.lift * 2.2 : 0);
      if (fall > 0) {
        // Patas arriba, pataleando cada vez menos.
        const kick = p.settled ? 0 : Math.sin(t * 17 + i * 2.4) * 0.09;
        const up = i === 0 ? 0.42 : 0.2;
        x = lerp(x, hip.x - dir * (0.42 + i * 0.12), fall);
        y = lerp(y, hip.y - up + kick, fall);
        rot = lerp(rot, -dir * (1.5 + i * 0.35), fall);
      }
      // La pierna no se estira más de lo que mide.
      const dx = x - hip.x;
      const dy = y - hip.y;
      const d = Math.hypot(dx, dy) || 1;
      const max = 0.78;
      if (d > max) { x = hip.x + (dx / d) * max; y = hip.y + (dy / d) * max; }
      // Rodillas torcidas: una se dobla hacia dentro y otra hacia fuera.
      const bend = Math.sqrt(Math.max(0, max * max - Math.min(d, max) ** 2)) * 0.3 + 0.035;
      const side = i === 0 ? 1 : 0.55;
      const knee = { x: (hip.x + x) / 2 + (-(y - hip.y) / d) * -bend * side * (fall ? dir : 1), y: (hip.y + y) / 2 - ((x - hip.x) / d) * bend * side };
      return { x, y, rot, knee };
    }) as Pose['feet'];

    // --- Brazos: péndulo al andar, balancín al inclinarse, molinillo al borde del desastre.
    const item = w.items.current;
    this.windmill += dt * (6 + 14 * this.panic) * -dir;
    const walk = Math.sin((p.stance + p.swing) * Math.PI);
    const hands: Vec[] = [];
    const elbows: Vec[] = [];
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1; // 0 = brazo cercano a cámara, 1 = lejano
      const spread = 0.35 + 1.35 * smooth(0.05, 0.5, Math.abs(th));
      let a = s * spread * 0.9 - th * 1.5 + walk * s * -0.22;
      let bend = 0.35;
      a += Math.sin(this.windmill + i * 2.1) * 1.5 * smooth(0.45, 0.9, this.panic);
      let len = 0.5;
      const k = item?.kind;
      const g = item && !p.fallen ? item.grip : 0;
      if (k === 'eggs') { a = lerp(a, 1.05 + 0.1 * s, g); bend = lerp(bend, 0.9, g); len = lerp(len, 0.42, g); }
      if (k === 'bread' && i === 0) { a = lerp(a, 0.35, g); bend = lerp(bend, 1.3, g); len = lerp(len, 0.3, g); }
      if ((k === 'bag' || k === 'oranges') && i === 0) a = lerp(a, 0.5 - th * 0.7, g * 0.85);
      if (k === 'twobags') a = lerp(a, s * 0.62 - th * 0.7, g * 0.85);
      if (fall > 0) a = lerp(a, (i === 0 ? 2.7 : 2.2) * dir - torso, fall);
      a = clamp(a, -UP * 1.1, UP * 1.1);
      const ang = this.arms[i].to(a, 150, 15, dt);
      const b = this.bends[i].to(bend, 120, 16, dt);
      const ox = shoulder.x + Math.cos(torso) * (i === 0 ? -0.05 : 0.09);
      const oy = shoulder.y + 0.06;
      const world = ang - torso * 0.35; // los brazos van medio a su aire respecto al tronco
      let hx = ox + Math.sin(world) * len;
      let hy = oy + Math.cos(world) * len;
      if (hy > -0.05 && fall > 0) hy = -0.05;
      hands.push({ x: hx, y: hy });
      const ex = (ox + hx) / 2;
      const ey = (oy + hy) / 2;
      elbows.push({ x: ex - Math.cos(world) * 0.12 * b * (i === 0 ? 1 : -0.6), y: ey + Math.sin(world) * 0.12 * b + 0.02 });
    }

    if (t > this.blinkAt + 0.13) this.blinkAt = t + 1.4 + ((t * 7.3) % 2.2);
    const target = talking ? 0.35 + 0.35 * Math.abs(Math.sin(t * 15)) : this.panic * 0.95;
    this.mouth = damp(this.mouth, target, 18, dt);

    let mood: Mood = this.panic > 0.62 ? 'panic' : this.panic > 0.22 ? 'worried' : 'calm';
    if (t < this.happyUntil && this.panic < 0.6) mood = 'happy';
    if (t < this.painUntil) mood = 'pain';
    if (p.fallen && fall >= 0.95) mood = 'ko';
    this.pose = {
      hip, shoulder, torso, head, headTilt: lerp(headA, torso - dir * 0.35, fall), feet,
      hands: hands as [Vec, Vec], elbows: elbows as [Vec, Vec],
      panic: this.panic, mood, mouth: this.mouth,
      lookX: clamp(th * 1.6 + 0.25, -1, 1),
      blink: t > this.blinkAt ? 1 : 0,
    };
    return this.pose;
  }

  static readonly fallAngle = PHYS.fallAngle;
}
