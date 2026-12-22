import type { ItemKind } from './CarriedItems.ts';
import { ellipse, inked, INK, poly, rrect, text, type Ctx } from './draw.ts';

/** Dibujo de cada objeto con el origen en su punto de agarre. */
export function drawBag(c: Ctx, kind: 'bag' | 'oranges' | 'twobags') {
  c.strokeStyle = INK;
  c.lineWidth = 0.03;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(-0.09, 0.16); c.moveTo(0, 0); c.lineTo(0.09, 0.16);
  c.stroke();
  if (kind === 'oranges') {
    const pts = [[-0.1, 0.42], [0.1, 0.42], [0, 0.47], [-0.07, 0.28], [0.08, 0.28], [0, 0.35]];
    for (const [x, y] of pts) { ellipse(c, x, y, 0.088, 0.088); inked(c, '#ff8c1a', 0.022); }
    c.strokeStyle = 'rgba(214,40,57,.85)';
    c.lineWidth = 0.012;
    c.beginPath();
    for (let i = -3; i <= 3; i++) { c.moveTo(i * 0.03, 0.15); c.quadraticCurveTo(i * 0.085, 0.34, i * 0.045, 0.56); }
    for (let i = 0; i < 4; i++) { c.moveTo(-0.16, 0.25 + i * 0.075); c.quadraticCurveTo(0, 0.3 + i * 0.075, 0.16, 0.25 + i * 0.075); }
    c.stroke();
    return;
  }
  poly(c, [-0.13, 0.14, 0.13, 0.14, 0.18, 0.5, 0.1, 0.53, -0.1, 0.53, -0.18, 0.5]);
  inked(c, kind === 'bag' ? '#fff8e7' : '#8be0c4');
  text(c, 'SÚPER', 0, 0.3, 0.075, '#d62839');
  text(c, 'PACO', 0, 0.385, 0.085, '#d62839');
}

export function drawBottle(c: Ctx) {
  rrect(c, -0.075, -0.31, 0.15, 0.31, 0.045);
  inked(c, '#8fdcff');
  c.fillStyle = 'rgba(255,255,255,.7)';
  c.fillRect(-0.05, -0.27, 0.025, 0.22);
  c.fillStyle = '#1d6fd1';
  c.fillRect(-0.06, -0.2, 0.12, 0.09);
  text(c, 'AGUA', 0, -0.153, 0.04, '#fff');
  rrect(c, -0.035, -0.385, 0.07, 0.075, 0.015);
  inked(c, '#d62839', 0.026);
}

export function drawEggs(c: Ctx) {
  for (let i = 0; i < 4; i++) { ellipse(c, -0.15 + i * 0.1, -0.1, 0.05, 0.068); inked(c, i % 2 ? '#ffe3c2' : '#fff6ea', 0.02); }
  poly(c, [-0.22, -0.1, 0.22, -0.1, 0.19, 0.05, -0.19, 0.05]);
  inked(c, '#b9a7c9');
  text(c, 'CAMPEROS', 0, -0.022, 0.05, INK);
}

export function drawBread(c: Ctx) {
  c.beginPath();
  c.ellipse(0, 0, 0.52, 0.075, 0, 0, Math.PI * 2);
  inked(c, '#e9a23b');
  c.strokeStyle = '#fff0c9';
  c.lineWidth = 0.028;
  c.beginPath();
  for (let i = -3; i <= 3; i++) { c.moveTo(i * 0.12 - 0.03, 0.03); c.lineTo(i * 0.12 + 0.03, -0.035); }
  c.stroke();
}

/** Versión centrada, para el vuelo tras la caída y la entrada en escena. */
export function drawItemIcon(c: Ctx, kind: ItemKind) {
  c.save();
  if (kind === 'bottle') { c.translate(0, 0.19); drawBottle(c); }
  else if (kind === 'eggs') drawEggs(c);
  else if (kind === 'bread') drawBread(c);
  else { c.translate(0, -0.3); drawBag(c, kind); }
  c.restore();
}
