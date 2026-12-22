import type { Pose } from './AnimationController.ts';
import type { CarriedItem } from './CarriedItems.ts';
import { ellipse, INK, inked, limb, type Ctx } from './draw.ts';
import { drawBag, drawBottle, drawBread, drawEggs } from './itemArt.ts';

const SKIN = '#f6b88f';
const SKIN_D = '#e2946c';
const COAT = '#ffffff';
const COAT_D = '#d5dfee';
const SCRUB = '#19b3a6';
const PANTS = '#3f6fd8';
const PANTS_D = '#2f55ad';
const GAUZE = '#fffdf4';
const GAUZE_D = '#d9cfc0';
const HAIR = '#5a3423';
const HAIR_L = '#8a5736';

/** Juanete: dentista de baja. Buen pelazo, nariz de patata, bata blanca, pantalón de pijama y pies como hogazas. */
export class JuaneteCharacter {
  draw(c: Ctx, p: Pose, item: CarriedItem | null, t: number) {
    this.arm(c, p, 1);
    if (item?.kind === 'twobags') this.hanging(c, p.hands[1], item, 1);
    this.leg(c, p, 1);
    this.leg(c, p, 0);
    if (item?.kind === 'bread') this.bread(c, p, item);
    this.torso(c, p);
    this.head(c, p, t);
    if (item?.kind === 'bottle') {
      c.save();
      c.translate(p.head.x, p.head.y);
      c.rotate(p.headTilt);
      c.translate(0, -0.36);
      c.rotate(item.wobble * 0.9);
      drawBottle(c);
      c.restore();
    }
    if (item?.kind === 'eggs') {
      c.save();
      c.translate((p.hands[0].x + p.hands[1].x) / 2 + 0.02, (p.hands[0].y + p.hands[1].y) / 2 - 0.04);
      c.rotate(p.torso * 0.6 + item.wobble);
      drawEggs(c);
      c.restore();
    }
    if (item && (item.kind === 'bag' || item.kind === 'oranges' || item.kind === 'twobags')) this.hanging(c, p.hands[0], item, 0);
    this.arm(c, p, 0);
  }

  private hanging(c: Ctx, hand: { x: number; y: number }, item: CarriedItem, i: number) {
    c.save();
    c.translate(hand.x, hand.y);
    c.rotate(-(item.pendulums[i]?.angle ?? 0));
    drawBag(c, item.kind as 'bag');
    c.restore();
  }

  private bread(c: Ctx, p: Pose, item: CarriedItem) {
    c.save();
    c.translate(p.shoulder.x - Math.sin(p.torso) * 0.16 - 0.04, p.shoulder.y + Math.cos(p.torso) * 0.16);
    c.rotate(p.torso * 0.9 - 0.18 + item.wobble);
    drawBread(c);
    c.restore();
  }

  private arm(c: Ctx, p: Pose, i: 0 | 1) {
    const h = p.hands[i];
    const e = p.elbows[i];
    const ox = p.shoulder.x + Math.cos(p.torso) * (i === 0 ? -0.05 : 0.09) - Math.sin(p.torso) * 0.07;
    const oy = p.shoulder.y + 0.07 * Math.cos(p.torso);
    limb(c, ox, oy, e.x, e.y, h.x, h.y, 0.115, i ? SKIN_D : SKIN);
    // Manga de la bata, hasta la muñeca
    limb(c, ox, oy, e.x + (ox - e.x) * 0.06, e.y + (oy - e.y) * 0.06, ox + (h.x - ox) * 0.78, oy + (h.y - oy) * 0.78, 0.16, i ? COAT_D : COAT);
    // Mano: con los dedos abiertos cuando cunde el pánico
    const a = Math.atan2(h.y - e.y, h.x - e.x);
    c.save();
    c.translate(h.x, h.y);
    c.rotate(a);
    const open = 0.25 + p.panic * 0.45;
    for (let f = -1; f <= 1; f++) {
      const fa = f * open;
      limb(c, 0.02, 0, 0.05 * Math.cos(fa) + 0.02, 0.05 * Math.sin(fa), 0.09 * Math.cos(fa) + 0.02, 0.09 * Math.sin(fa), 0.036, i ? SKIN_D : SKIN, 0.022);
    }
    ellipse(c, 0.015, 0, 0.065, 0.06);
    c.fillStyle = i ? SKIN_D : SKIN;
    c.fill();
    if (i === 0) { // pulsera del hospital
      c.lineCap = 'butt';
      c.strokeStyle = INK; c.lineWidth = 0.055;
      c.beginPath(); c.moveTo(-0.075, -0.062); c.lineTo(-0.075, 0.062); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 0.03; c.stroke();
    }
    c.restore();
  }

  private leg(c: Ctx, p: Pose, i: 0 | 1) {
    const f = p.feet[i];
    const ox = p.hip.x + (i ? -0.05 : 0.05) * Math.cos(p.torso);
    const oy = p.hip.y;
    const ax = f.x + Math.sin(f.rot) * 0.1;
    const ay = f.y - Math.cos(f.rot) * 0.12;
    limb(c, ox, oy, f.knee.x, f.knee.y, ax, ay, 0.2, i ? PANTS_D : PANTS);
    // Raya lateral del pijama
    c.strokeStyle = i ? '#7f9be0' : '#cfe0ff';
    c.lineWidth = 0.026;
    c.beginPath();
    c.moveTo(ox, oy + 0.05);
    c.quadraticCurveTo(2 * f.knee.x - (ox + ax) / 2, 2 * f.knee.y - (oy + ay) / 2, ax, ay - 0.02);
    c.stroke();
    this.foot(c, f.x, f.y, f.rot, i, p.mood === 'pain');
  }

  /** El vendaje: enorme, con vueltas, esparadrapo y el dedo gordo asomando. */
  private foot(c: Ctx, x: number, y: number, rot: number, i: 0 | 1, throb: boolean) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    const k = throb ? 1.26 : 1.14;
    c.scale(k, k);
    // Dedos
    for (let d = 2; d >= 0; d--) {
      const r = d === 0 ? 0.062 : 0.04;
      ellipse(c, 0.265 - d * 0.012, -0.062 - d * 0.045, r, r * 0.9);
      inked(c, d === 0 ? (throb ? '#ff3b3b' : '#ff8a73') : i ? SKIN_D : SKIN, 0.026);
    }
    c.beginPath();
    c.moveTo(-0.12, 0);
    c.quadraticCurveTo(-0.17, -0.08, -0.11, -0.17);
    c.quadraticCurveTo(-0.06, -0.24, 0.05, -0.215);
    c.quadraticCurveTo(0.14, -0.2, 0.23, -0.17);
    c.quadraticCurveTo(0.3, -0.09, 0.24, 0);
    c.closePath();
    inked(c, i ? '#ece4d6' : GAUZE);
    c.strokeStyle = GAUZE_D;
    c.lineWidth = 0.018;
    c.beginPath();
    c.moveTo(-0.13, -0.1); c.quadraticCurveTo(-0.02, -0.06, 0.05, -0.2);
    c.moveTo(-0.11, -0.03); c.quadraticCurveTo(0.06, -0.03, 0.12, -0.185);
    c.moveTo(0.02, -0.015); c.quadraticCurveTo(0.15, -0.04, 0.19, -0.165);
    c.moveTo(0.13, -0.012); c.quadraticCurveTo(0.22, -0.05, 0.245, -0.13);
    c.stroke();
    // Tirita
    c.save();
    c.translate(0.035, -0.115);
    c.rotate(-0.5);
    c.fillStyle = '#f2a48c';
    c.fillRect(-0.055, -0.02, 0.11, 0.04);
    c.fillStyle = '#fff';
    c.fillRect(-0.018, -0.014, 0.036, 0.028);
    c.restore();
    c.restore();
  }

  private torso(c: Ctx, p: Pose) {
    c.save();
    c.translate(p.hip.x, p.hip.y);
    c.rotate(p.torso);
    c.scale(1.3, 1);
    // Cinturilla
    ellipse(c, 0, 0, 0.175, 0.1);
    inked(c, PANTS);
    // Casaca de dentista, con barriga
    c.beginPath();
    c.moveTo(-0.13, 0.02);
    c.lineTo(-0.12, -0.52);
    c.quadraticCurveTo(0, -0.62, 0.13, -0.52);
    c.quadraticCurveTo(0.17, -0.42, 0.2, -0.3);
    c.quadraticCurveTo(0.29, -0.1, 0.18, 0.02);
    c.closePath();
    inked(c, SCRUB);
    // Bata blanca abierta: el faldón se queda atrás con el movimiento
    const sway = Math.max(-0.12, Math.min(0.12, p.torso * -0.14));
    c.beginPath();
    c.moveTo(0.05, -0.565);
    c.quadraticCurveTo(-0.06, -0.6, -0.14, -0.52);
    c.quadraticCurveTo(-0.21, -0.25, -0.2 + sway * 0.4, 0.0);
    c.lineTo(-0.23 + sway, 0.21);
    c.quadraticCurveTo(-0.05 + sway, 0.27, 0.13 + sway, 0.22);
    c.quadraticCurveTo(0.2, 0.02, 0.17, -0.12);
    c.quadraticCurveTo(0.15, -0.3, 0.05, -0.565);
    c.closePath();
    inked(c, COAT);
    c.save();
    c.clip();
    c.fillStyle = COAT_D;
    c.beginPath();
    c.ellipse(-0.2, -0.12, 0.085, 0.5, 0.02, 0, Math.PI * 2);
    c.fill();
    c.restore();
    // Solapa
    c.beginPath();
    c.moveTo(0.04, -0.57); c.lineTo(0.135, -0.3); c.lineTo(0.04, -0.37); c.lineTo(0.055, -0.43); c.lineTo(-0.02, -0.47);
    c.closePath();
    inked(c, COAT, 0.024);
    // Bolsillo bajo con una muela bordada, y botones
    c.beginPath(); c.rect(-0.03, -0.085, 0.13, 0.13); inked(c, COAT, 0.022);
    c.save();
    c.translate(0.035, -0.02);
    c.beginPath();
    c.moveTo(-0.035, -0.03);
    c.quadraticCurveTo(-0.018, -0.05, 0, -0.035);
    c.quadraticCurveTo(0.018, -0.05, 0.035, -0.03);
    c.quadraticCurveTo(0.042, 0, 0.022, 0.045);
    c.lineTo(0, 0.01); c.lineTo(-0.022, 0.045);
    c.quadraticCurveTo(-0.042, 0, -0.035, -0.03);
    c.fillStyle = SCRUB;
    c.fill();
    c.restore();
    c.fillStyle = INK;
    for (const y of [-0.2, -0.13]) { ellipse(c, 0.125, y, 0.011, 0.014); c.fill(); }
    c.restore();
  }

  private head(c: Ctx, p: Pose, t: number) {
    // Cuello
    limb(c, p.shoulder.x, p.shoulder.y + 0.02, (p.shoulder.x + p.head.x) / 2, (p.shoulder.y + p.head.y) / 2, p.head.x, p.head.y, 0.1, SKIN_D);
    c.save();
    c.translate(p.head.x, p.head.y);
    c.rotate(p.headTilt);
    c.scale(1.13, 1.13);
    const { panic } = p;
    // Pelo de la nuca
    c.beginPath();
    c.moveTo(-0.05, -0.12);
    c.quadraticCurveTo(-0.29, -0.16, -0.27, 0.05);
    c.quadraticCurveTo(-0.26, 0.17, -0.12, 0.17);
    c.closePath();
    inked(c, HAIR);
    // Cráneo
    c.beginPath();
    c.moveTo(-0.17, 0.08);
    c.quadraticCurveTo(-0.24, -0.26, 0.02, -0.27);
    c.quadraticCurveTo(0.24, -0.26, 0.22, -0.02);
    c.quadraticCurveTo(0.24, 0.23, 0.05, 0.245);
    c.quadraticCurveTo(-0.14, 0.24, -0.17, 0.08);
    c.closePath();
    inked(c, SKIN);
    // Oreja
    ellipse(c, -0.15, 0.02, 0.05, 0.07);
    inked(c, SKIN, 0.028);
    // Flequillo y tupé: con el susto se le ponen los pelos de punta
    const lift = panic * 0.13;
    const w = Math.sin(t * 9) * 0.012 * (1 + panic * 2);
    c.beginPath();
    c.moveTo(-0.19, 0.0);
    c.quadraticCurveTo(-0.3, -0.12, -0.24, -0.23);
    c.lineTo(-0.27 - lift * 0.4, -0.3 - lift * 0.5 + w);
    c.quadraticCurveTo(-0.2, -0.29, -0.15, -0.31);
    c.lineTo(-0.13 - lift * 0.2, -0.39 - lift + w);
    c.quadraticCurveTo(-0.06, -0.35, -0.01, -0.35);
    c.lineTo(0.05 + w, -0.42 - lift);
    c.quadraticCurveTo(0.08, -0.36, 0.13, -0.35);
    c.quadraticCurveTo(0.24, -0.4 - lift, 0.29 + w, -0.31 - lift);
    c.quadraticCurveTo(0.29, -0.2 - lift * 0.4, 0.17, -0.18 - lift * 0.3);
    c.quadraticCurveTo(0.04, -0.17, -0.04, -0.21);
    c.quadraticCurveTo(-0.06, -0.12, -0.13, -0.09);
    c.closePath();
    inked(c, HAIR);
    c.strokeStyle = HAIR_L;
    c.lineWidth = 0.022;
    c.beginPath();
    c.moveTo(-0.13, -0.25); c.quadraticCurveTo(-0.04, -0.3, 0.05, -0.27);
    c.moveTo(0.1, -0.27); c.quadraticCurveTo(0.18, -0.27 - lift * 0.5, 0.23, -0.3 - lift * 0.7);
    c.stroke();
    this.face(c, p, t);
    c.restore();
  }

  private face(c: Ctx, p: Pose, t: number) {
    const { mood, panic } = p;
    const ex = [0.035, 0.165];
    const ey = -0.065;
    const shut = mood === 'pain' || (p.blink && mood === 'calm');
    if (mood === 'ko') {
      c.strokeStyle = INK;
      c.lineWidth = 0.03;
      c.beginPath();
      for (const x of ex) {
        c.moveTo(x - 0.035, ey - 0.035); c.lineTo(x + 0.035, ey + 0.035);
        c.moveTo(x + 0.035, ey - 0.035); c.lineTo(x - 0.035, ey + 0.035);
      }
      c.stroke();
    } else if (shut) {
      c.strokeStyle = INK;
      c.lineWidth = 0.028;
      c.beginPath();
      if (mood === 'pain') {
        c.moveTo(0, ey - 0.04); c.lineTo(0.06, ey); c.lineTo(0, ey + 0.04);
        c.moveTo(0.205, ey - 0.04); c.lineTo(0.145, ey); c.lineTo(0.205, ey + 0.04);
      } else for (const x of ex) { c.moveTo(x - 0.04, ey); c.quadraticCurveTo(x, ey + 0.025, x + 0.04, ey); }
      c.stroke();
    } else if (mood === 'happy') {
      c.strokeStyle = INK;
      c.lineWidth = 0.03;
      c.beginPath();
      for (const x of ex) { c.moveTo(x - 0.045, ey + 0.02); c.quadraticCurveTo(x, ey - 0.06, x + 0.045, ey + 0.02); }
      c.stroke();
    } else {
      const r = 0.058 + panic * 0.03;
      for (const x of ex) {
        ellipse(c, x, ey, r * 0.92, r * 1.15);
        inked(c, '#fff', 0.024);
        const pr = 0.026 - panic * 0.008;
        const jx = panic > 0.6 ? Math.sin(t * 40) * 0.006 : 0;
        ellipse(c, x + p.lookX * 0.026 + jx, ey + 0.012, pr, pr * 1.2);
        c.fillStyle = INK;
        c.fill();
      }
    }
    // Cejas
    c.strokeStyle = HAIR;
    c.lineWidth = 0.042;
    c.lineCap = 'round';
    const up = 0.1 + panic * 0.075;
    const tilt = mood === 'pain' ? -0.045 : 0.01 + panic * 0.045;
    c.beginPath();
    c.moveTo(ex[0] - 0.055, ey - up + tilt); c.lineTo(ex[0] + 0.035, ey - up - tilt);
    c.moveTo(ex[1] - 0.03, ey - up - tilt); c.lineTo(ex[1] + 0.055, ey - up + tilt);
    c.stroke();
    // Boca
    const open = mood === 'ko' ? 0.35 : mood === 'pain' ? 0.25 : p.mouth;
    if (mood === 'happy') {
      c.beginPath();
      c.moveTo(0.0, 0.115); c.quadraticCurveTo(0.09, 0.24, 0.19, 0.115); c.closePath();
      inked(c, '#7a1626', 0.024);
    } else if (open > 0.12) {
      ellipse(c, 0.095, 0.135 + open * 0.03, 0.045 + open * 0.035, 0.02 + open * 0.07);
      inked(c, '#7a1626', 0.024);
      if (open > 0.3) {
        ellipse(c, 0.095, 0.155 + open * 0.06, 0.035 + open * 0.015, 0.012 + open * 0.02);
        c.fillStyle = '#ff6b6b';
        c.fill();
      }
      if (mood === 'pain') { c.fillStyle = '#fff'; c.fillRect(0.06, 0.12, 0.07, 0.022); }
    } else {
      c.strokeStyle = INK;
      c.lineWidth = 0.024;
      c.beginPath();
      c.moveTo(0.04, 0.15); c.quadraticCurveTo(0.1, mood === 'worried' ? 0.13 : 0.185, 0.16, 0.15);
      c.stroke();
    }
    // Nariz de patata
    ellipse(c, 0.125, 0.025, 0.07, 0.056);
    inked(c, mood === 'pain' || mood === 'ko' ? '#ff7d66' : '#f59a78', 0.028);
    c.fillStyle = 'rgba(255,255,255,.6)';
    ellipse(c, 0.145, 0.005, 0.018, 0.012);
    c.fill();
    // Sudor
    if (panic > 0.25 && mood !== 'ko') {
      for (let i = 0; i < 2; i++) {
        const k = (t * 1.6 + i * 0.5) % 1;
        const x = -0.12 - i * 0.04 - k * 0.08;
        const y = -0.16 + k * 0.16;
        c.beginPath();
        c.moveTo(x, y - 0.045); c.quadraticCurveTo(x + 0.035, y + 0.02, x, y + 0.022); c.quadraticCurveTo(x - 0.035, y + 0.02, x, y - 0.045);
        inked(c, '#7fd6ff', 0.014);
      }
    }
  }
}
