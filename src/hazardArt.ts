import { ellipse, INK, inked, poly, rrect, type Ctx } from './draw.ts';
import { drawCheese, drawMelon, drawTurkey, drawTurron } from './sceneArt2.ts';
import { drawBeer, drawBrush, drawGuitar, drawTooth } from './sceneArt.ts';
import type { DropSkin } from './HazardManager.ts';

/** Lo que tiran los vecinos. Centrado en el origen, en metros. */
export function drawDrop(c: Ctx, skin: DropSkin) {
  if (skin === 'beer') drawBeer(c);
  else if (skin === 'guitar') drawGuitar(c);
  else if (skin === 'tooth') drawTooth(c);
  else if (skin === 'brush') drawBrush(c);
  else if (skin === 'turkey') drawTurkey(c);
  else if (skin === 'turron') drawTurron(c);
  else if (skin === 'cheese') drawCheese(c);
  else if (skin === 'melon') drawMelon(c);
  else if (skin === 'pot') {
    c.strokeStyle = '#2f8f4e'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0, -0.1); c.lineTo(0, -0.3); c.moveTo(0, -0.14); c.lineTo(-0.11, -0.22); c.stroke();
    for (let i = 0; i < 5; i++) { const a = i * 1.257; ellipse(c, Math.sin(a) * 0.075, -0.33 + Math.cos(a) * 0.075, 0.05, 0.05); inked(c, '#ff5d8f', 0.018); }
    ellipse(c, 0, -0.33, 0.042, 0.042); inked(c, '#ffc42e', 0.018);
    poly(c, [-0.14, -0.08, 0.14, -0.08, 0.1, 0.16, -0.1, 0.16]); inked(c, '#d1662f', 0.032);
    rrect(c, -0.17, -0.14, 0.34, 0.09, 0.02); inked(c, '#e87f45', 0.032);
  } else if (skin === 'shoe') {
    // La zapatilla de estar por casa: arma reglamentaria
    c.beginPath(); c.moveTo(-0.26, 0.08); c.quadraticCurveTo(-0.28, -0.02, -0.14, 0); c.quadraticCurveTo(0, -0.2, 0.18, -0.12); c.quadraticCurveTo(0.32, -0.04, 0.28, 0.08); c.closePath(); inked(c, '#8d2a8b', 0.032);
    rrect(c, -0.28, 0.06, 0.57, 0.06, 0.03); inked(c, '#fff3dc', 0.028);
    ellipse(c, 0.08, -0.1, 0.065, 0.055); inked(c, '#ff9ed0', 0.022);
  } else {
    ellipse(c, 0, 0.03, 0.15, 0.24, 0.25); inked(c, '#b5423c', 0.034);
    ellipse(c, 0.045, 0.06, 0.05, 0.13, 0.25); c.fillStyle = '#e88a7a'; c.fill();
    c.strokeStyle = INK; c.lineWidth = 0.08; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.06, -0.2); c.lineTo(0.12, -0.36); c.stroke();
    c.strokeStyle = '#fff3dc'; c.lineWidth = 0.04; c.stroke();
  }
}

export function drawBall(c: Ctx) {
  ellipse(c, 0, 0, 0.17, 0.17); inked(c, '#fff', 0.034);
  c.fillStyle = INK;
  for (let i = 0; i < 5; i++) { const a = i * 1.257; ellipse(c, Math.sin(a) * 0.125, Math.cos(a) * 0.125, 0.036, 0.036); c.fill(); }
  ellipse(c, 0, 0, 0.055, 0.055); c.fill();
}

/** Mira hacia la derecha; las patas quedan en el origen. */
export function drawPigeon(c: Ctx, t: number, flying: boolean) {
  const flap = flying ? Math.sin(t * 34) : 0;
  c.strokeStyle = '#ff7d66'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(-0.03, -0.08); c.lineTo(-0.03, 0); c.moveTo(0.04, -0.08); c.lineTo(0.04, 0); c.stroke();
  poly(c, [-0.14, -0.16, -0.34, -0.12, -0.32, -0.21]); inked(c, '#6f7d99', 0.026);
  ellipse(c, 0, -0.16, 0.18, 0.115, -0.15); inked(c, '#9aa8c4', 0.03);
  const peck = flying ? 0 : Math.max(0, Math.sin(t * 9)) * 0.09;
  ellipse(c, 0.17 + peck * 0.4, -0.29 + peck, 0.08, 0.08); inked(c, '#7ec4a5', 0.028);
  poly(c, [0.24 + peck * 0.4, -0.31 + peck, 0.34 + peck * 0.4, -0.27 + peck, 0.24 + peck * 0.4, -0.25 + peck]); inked(c, '#ffc42e', 0.02);
  ellipse(c, 0.19 + peck * 0.4, -0.31 + peck, 0.028, 0.028); inked(c, '#fff', 0.012);
  ellipse(c, 0.197 + peck * 0.4, -0.31 + peck, 0.011, 0.011); c.fillStyle = INK; c.fill();
  c.beginPath(); c.moveTo(0.08, -0.2); c.quadraticCurveTo(-0.05, -0.24 - flap * 0.32, -0.2, -0.16 - flap * 0.3); c.quadraticCurveTo(-0.08, -0.08, 0.08, -0.13); c.closePath(); inked(c, '#7787a8', 0.028);
}
