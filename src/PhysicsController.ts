import type { Difficulty } from './DifficultyManager.ts';
import type { ItemLoad } from './CarriedItems.ts';
import { clamp, type Dir } from './utils.ts';

/**
 * Unidades: metros y segundos; masa del cuerpo = 1 y centro de gravedad a 1 m,
 * así que el momento de inercia propio es 1 y los pares se leen como rad/s².
 */
export const PHYS = {
  gravity: 2.8,          // rebajada: con 9.8 no da tiempo a reaccionar con el pulgar
  fallAngle: 1.02,       // ~58°: a partir de aquí no hay quien lo levante
  dangerAngle: 0.42,
  muscleMax: 3.1,        // par máximo de corrección del jugador
  muscleTap: 0.22,       // fracción de fuerza de un toque instantáneo
  muscleRamp: 0.42,      // segundos manteniendo pulsado hasta la fuerza máxima
  muscleFatigueAt: 1.3,  // a partir de aquí se cansa
  muscleFatigue: 0.72,
  friction: 1.7,         // agarre: lo que tarda en ajustarse la velocidad de avance
  refSpeed: 1.4,
} as const;

export interface Foot {
  x: number;
  /** Altura de vuelo sobre el suelo. */
  lift: number;
  from: number;
}

export interface PhysicsEnv { slope: number; curve: number; diff: Difficulty; load: ItemLoad | null; push?: number }

export type PhysicsEvent =
  | { type: 'step'; foot: 0 | 1; x: number }
  | { type: 'hop' }
  | { type: 'fall'; dir: 1 | -1 }
  | { type: 'impact'; force: number };

/** Péndulo invertido que camina: el cuerpo pivota sobre el pie de apoyo. */
export class PhysicsController {
  /** Inclinación del cuerpo (rad). Positivo = derecha/delante. */
  theta = 0.06;
  omega = 0.2;
  alpha = 0;
  x = 0;
  v = 0.5;
  accel = 0;
  /** Fuerza de corrección efectiva, -1..1. */
  muscle = 0;
  holdDir: Dir = 0;
  holdTime = 0;
  feet: [Foot, Foot] = [{ x: 0.1, lift: 0, from: 0.1 }, { x: -0.15, lift: 0, from: -0.15 }];
  stance: 0 | 1 = 0;
  swing = 0;
  stepLen = 0.42;
  steps = 0;
  /** Saltito vertical involuntario. */
  hopY = 0;
  hopV = 0;
  fallen = false;
  settled = false;
  /** Centro de gravedad del conjunto cuerpo + carga, relativo a los pies. */
  com = { x: 0, h: 1 };
  private hopCooldown = 0;
  private bounces = 0;

  step(dt: number, dir: Dir, env: PhysicsEnv): PhysicsEvent[] {
    const ev: PhysicsEvent[] = [];
    if (this.fallen) {
      this.stepFallen(dt, env.slope, ev);
      return ev;
    }
    this.updateMuscle(dt, dir);

    const { diff, load, slope } = env;
    const lean = this.theta;
    const speedK = this.v / PHYS.refSpeed;

    // --- Pares sobre el pie de apoyo -------------------------------------------------
    // 1. Gravedad: el centro de gravedad se sale de la base y tira más cuanto más inclinado.
    //    En cuesta la base está girada: subir echa hacia atrás, bajar echa hacia delante.
    let torque = PHYS.gravity * Math.sin(lean - slope * 0.85);
    // 2. Posición del pie de apoyo respecto a la cadera (vaivén natural de la zancada).
    const base = this.x - this.feet[this.stance].x;
    torque += PHYS.gravity * 0.22 * clamp(base, -0.4, 0.4);
    // 3. Reflejo de tobillo: solo ayuda cerca de la vertical y se satura enseguida.
    torque -= diff.reflex * 0.32 * Math.tanh(lean / 0.32);
    // 4. Curva: la inercia lo saca hacia fuera, con el cuadrado de la velocidad.
    torque += env.curve * speedK * speedK;
    // 4b. Empujones sostenidos: viento, paloma en la cabeza.
    torque += env.push ?? 0;
    // 5. El jugador. Muy inclinado hay menos palanca, y encima la gravedad tira más.
    const leverage = 1 - 0.5 * Math.min(1, (lean / PHYS.fallAngle) ** 2);
    torque += this.muscle * PHYS.muscleMax * leverage;
    // 6. Rozamiento, y aspavientos de emergencia cuando está a punto de caer.
    const flail = Math.abs(lean) > PHYS.dangerAngle ? 0.35 : 0;
    torque -= this.omega * (diff.damping + flail);
    // 7. Acelerar el cuerpo hacia delante lo echa para atrás, y al revés.
    torque -= this.accel * 0.3;

    let inertia = 1;
    this.com.x = Math.sin(lean);
    this.com.h = Math.cos(lean);
    if (load) {
      torque += load.torque;
      inertia += load.inertia;
      this.com.x = (this.com.x + load.comX * load.mass) / (1 + load.mass);
      this.com.h = (this.com.h + load.comH * load.mass) / (1 + load.mass);
    }
    this.alpha = torque / inertia;
    this.omega = clamp(this.omega + this.alpha * dt, -5, 5);
    this.theta += this.omega * dt;

    // --- Avance: inclinarse hacia delante acelera (y arriesga); hacia atrás frena -----
    const target = diff.speed * clamp(1 + 1.1 * lean - slope * 1.2, 0.35, 1.7);
    this.accel = (target - this.v) * PHYS.friction;
    this.v = Math.max(0.15, this.v + this.accel * dt);
    this.x += this.v * dt;

    this.updateFeet(dt, diff, ev);
    this.updateHop(dt);

    if (Math.abs(this.theta) > PHYS.fallAngle) {
      this.fallen = true;
      ev.push({ type: 'fall', dir: this.theta > 0 ? 1 : -1 });
    }
    return ev;
  }

  /** Impulso externo (tropiezo, resbalón...). Llevar carga lo amortigua por inercia. */
  impulse(kick: number, inertia = 1) {
    this.omega += kick / inertia;
  }

  private updateMuscle(dt: number, dir: Dir) {
    if (dir !== this.holdDir) {
      this.holdDir = dir;
      this.holdTime = 0;
    }
    let target = 0;
    if (dir !== 0) {
      this.holdTime += dt;
      const ramp = Math.min(1, this.holdTime / PHYS.muscleRamp);
      let f = PHYS.muscleTap + (1 - PHYS.muscleTap) * ramp * ramp * (3 - 2 * ramp);
      if (this.holdTime > PHYS.muscleFatigueAt) f *= PHYS.muscleFatigue;
      target = dir * f;
    }
    // El músculo no es un interruptor: tarda en contraerse y algo menos en soltarse.
    const rate = dir === 0 ? 12 : 16;
    this.muscle += (target - this.muscle) * Math.min(1, rate * dt);
  }

  private updateFeet(dt: number, diff: Difficulty, ev: PhysicsEvent[]) {
    this.stepLen = 0.36 + 0.07 * this.v;
    const swingFoot = this.feet[this.stance === 0 ? 1 : 0];
    this.swing += (dt * Math.max(0.5, this.v)) / this.stepLen;
    // Cuanto más inclinado, más lejos planta el pie para intentar recogerse.
    const landing = this.x + this.stepLen * 0.5 + 0.22 * this.theta;
    const p = Math.min(1, this.swing);
    const e = p * p * (3 - 2 * p);
    swingFoot.x = swingFoot.from + (landing - swingFoot.from) * e;
    swingFoot.lift = Math.sin(p * Math.PI) * 0.1;

    if (this.swing >= 1) {
      this.swing = 0;
      this.stance = this.stance === 0 ? 1 : 0;
      const landed = this.feet[this.stance];
      landed.lift = 0;
      const other = this.feet[this.stance === 0 ? 1 : 0];
      other.from = other.x;
      this.steps++;
      // Cojea: el pie derecho lo empuja hacia delante; el izquierdo, algo menos hacia atrás.
      const limp = this.stance === 0 ? 1 : -0.85;
      this.omega += diff.stepKick * limp * (this.v / PHYS.refSpeed);
      ev.push({ type: 'step', foot: this.stance, x: landed.x });

      if (this.hopCooldown <= 0 && Math.abs(this.theta) > 0.34) {
        // Saltito involuntario: le duele el pie cargado y bota hacia donde ya se iba.
        this.hopCooldown = 1.6;
        this.hopV = 1.15;
        this.omega += 0.1 * Math.sign(this.theta);
        ev.push({ type: 'hop' });
      }
    }
  }

  private updateHop(dt: number) {
    this.hopCooldown -= dt;
    if (this.hopV !== 0 || this.hopY > 0) {
      this.hopV -= 9 * dt;
      this.hopY += this.hopV * dt;
      if (this.hopY <= 0) { this.hopY = 0; this.hopV = 0; }
    }
  }

  private stepFallen(dt: number, slope: number, ev: PhysicsEvent[]) {
    if (this.settled) return;
    const dir = Math.sign(this.theta);
    const floor = Math.PI / 2;
    this.alpha = 6.5 * Math.sin(this.theta - slope * dir * 0.2);
    this.omega += this.alpha * dt;
    this.theta += this.omega * dt;
    this.v *= Math.exp(-2.6 * dt);
    this.x += this.v * dt * dir;
    this.updateHop(dt);
    if (Math.abs(this.theta) >= floor && this.omega * dir > 0) {
      this.theta = floor * dir;
      ev.push({ type: 'impact', force: Math.min(1, Math.abs(this.omega) / 3.5) });
      this.omega *= -0.32;
      this.v *= 0.5;
      if (++this.bounces >= 4 || Math.abs(this.omega) < 0.25) {
        this.omega = 0;
        this.v = 0;
        this.settled = true;
      }
    }
  }
}
