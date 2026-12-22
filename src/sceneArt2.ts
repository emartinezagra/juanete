import { ellipse, INK, inked, limb, poly, rrect, text, type Ctx } from './draw.ts';
import type { ObstacleKind } from './ObstacleManager.ts';
import { bottle, h1, headOf, pickOf, SKINS } from './sceneArt.ts';

/* ================================================ Cena de Navidad con los cuñados */
function bauble(c: Ctx, x: number, y: number, col: string, r = 0.09) {
  ellipse(c, x, y, r, r); inked(c, col, 0.024); ellipse(c, x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.18); c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
}
const LIGHTS = ['#ffe14d', '#7ff0b8', '#ff5d8f', '#7fd6ff'];

export function xmas(c: Ctx, i: number) {
  c.fillStyle = '#b8323f'; c.fillRect(0, 0, 3.31, 5.9);
  c.fillStyle = '#a32638'; for (let k = 0; k < 6; k++) c.fillRect(k * 0.55, 0, 0.27, 5.9);
  // Espumillón de lado a lado
  c.strokeStyle = INK; c.lineWidth = 0.17; c.beginPath(); c.moveTo(-0.05, 1.7); c.quadraticCurveTo(0.83, 2.35, 1.65, 1.7); c.quadraticCurveTo(2.48, 2.35, 3.36, 1.7); c.stroke(); c.strokeStyle = '#2f9e5b'; c.lineWidth = 0.1; c.stroke();
  for (let k = 0; k < 8; k++) { const u = (k + 0.5) / 4; const f = u % 1; bauble(c, u * 1.65, 1.72 + 1.3 * f * (1 - f), LIGHTS[k % 4], 0.075); }
  if (i === 0) {
    // Árbol
    c.beginPath(); c.rect(1.5, 4.9, 0.3, 0.8); inked(c, '#8a4b2a', 0.035);
    for (const [y, w] of [[5.1, 1.2], [4.35, 0.98], [3.65, 0.72]]) { poly(c, [1.65 - w, y, 1.65 + w, y, 1.65, y - 1.25]); inked(c, '#1f8a50', 0.045); }
    [[1.0, 4.95], [1.6, 4.85], [2.25, 4.95], [1.2, 4.2], [1.95, 4.22], [1.55, 3.55], [1.75, 3.0]].forEach(([x, y], k) => bauble(c, x, y, LIGHTS[k % 4]));
    text(c, '★', 1.65, 2.35, 0.55, '#ffe14d');
  } else if (i === 1) {
    // Chimenea y calcetines
    rrect(c, 0.5, 3.35, 2.3, 2.5, 0.04); inked(c, '#c96a4c', 0.045); c.fillStyle = '#a34f35'; for (let k = 0; k < 14; k++) c.fillRect(0.58 + (k % 5) * 0.44, 3.6 + Math.floor(k / 5) * 0.7 + (k % 2) * 0.2, 0.32, 0.12);
    rrect(c, 0.95, 4.3, 1.4, 1.6, 0.5); inked(c, '#2b1622', 0.045);
    c.beginPath(); c.moveTo(1.2, 5.6); c.quadraticCurveTo(1.15, 5.0, 1.45, 4.75); c.quadraticCurveTo(1.55, 5.0, 1.7, 4.6); c.quadraticCurveTo(2.2, 5.1, 2.08, 5.6); c.closePath(); inked(c, '#ff8c1a', 0.035);
    c.beginPath(); c.rect(0.35, 3.2, 2.6, 0.2); inked(c, '#fff8e7', 0.04);
    for (let k = 0; k < 4; k++) { const x = 0.6 + k * 0.6; c.beginPath(); c.moveTo(x, 3.4); c.lineTo(x + 0.2, 3.4); c.lineTo(x + 0.2, 3.72); c.quadraticCurveTo(x + 0.36, 3.75, x + 0.34, 3.9); c.lineTo(x, 3.88); c.closePath(); inked(c, k % 2 ? '#19936f' : '#d62839', 0.03); c.beginPath(); c.rect(x - 0.03, 3.36, 0.26, 0.09); inked(c, '#fff', 0.024); }
    rrect(c, 0.85, 2.35, 1.6, 0.7, 0.05); inked(c, '#fff8e7', 0.045); text(c, 'FAMILIA', 1.65, 2.58, 0.22, '#d62839'); text(c, '(qué remedio)', 1.65, 2.84, 0.13, INK);
  } else {
    // Ventana nevando y cuadro
    rrect(c, 0.35, 2.4, 1.25, 1.65, 0.04); inked(c, '#24356b', 0.07); c.fillStyle = '#fff'; for (let k = 0; k < 16; k++) { ellipse(c, 0.45 + h1(k) * 1.05, 2.5 + h1(k + 40) * 1.4, 0.03, 0.03); c.fill(); } c.beginPath(); c.ellipse(0.97, 4.05, 0.6, 0.14, 0, Math.PI, 0); c.fill();
    c.strokeStyle = '#fff8e7'; c.lineWidth = 0.06; c.beginPath(); c.moveTo(0.97, 2.42); c.lineTo(0.97, 4.02); c.moveTo(0.37, 3.2); c.lineTo(1.58, 3.2); c.stroke();
    rrect(c, 1.95, 2.55, 1.1, 1.3, 0.04); inked(c, '#ffc42e', 0.045); c.fillStyle = '#7fbf8f'; c.fillRect(2.04, 2.64, 0.92, 1.12); headOf(c, 7, 2.5, 3.1); text(c, 'LA SUEGRA', 2.5, 3.63, 0.13, INK);
  }
  // Mesa puesta
  c.beginPath(); c.rect(-0.1, 4.95, 3.6, 1.1); inked(c, '#fff8e7', 0.04); c.fillStyle = '#d62839'; for (let k = 0; k < 7; k++) { poly(c, [k * 0.5, 4.97, k * 0.5 + 0.5, 4.97, k * 0.5 + 0.25, 5.2]); c.fill(); }
  bottle(c, 0.35, 4.95, '#2f8f4e'); bottle(c, 2.95, 4.95, '#8a1c3a');
  c.save(); c.translate(2.15, 4.8); drawTurkey(c); c.restore();
  ellipse(c, 1.1, 4.9, 0.36, 0.07); inked(c, '#fff', 0.026); for (let k = 0; k < 5; k++) { ellipse(c, 0.86 + k * 0.12, 4.82 - (k % 2) * 0.06, 0.08, 0.055); inked(c, k % 2 ? '#e8c98a' : '#c9762b', 0.02); }
}

const CUNADO = ['¡Yo te lo sacaba más barato!', 'Eso es que aprietas mal', 'Por la nacional se tarda menos', 'Hazme caso, que yo entiendo', '¿Dentista? Yo es que no voy', 'El mío gasta la mitad'];

export function xmasGuest(c: Ctx, s: number, t: number) {
  const ph = h1(s) * 6.28;
  const skin = pickOf(SKINS, s);
  const talk = Math.sin(t * 0.8 + ph) > 0.25;
  const wag = talk ? Math.sin(t * 9 + ph) * 0.07 : 0;
  c.save();
  c.rotate(Math.sin(t * 1.4 + ph) * 0.03);
  limb(c, -0.08, -0.6, -0.1, -0.3, -0.12, 0, 0.15, '#4a3550'); limb(c, 0.08, -0.6, 0.12, -0.3, 0.12, 0, 0.15, '#4a3550');
  limb(c, -0.17, -1.05, -0.36, -0.85, -0.2, -0.72, 0.1, skin);
  // Jersey navideño con barriga
  c.beginPath(); c.moveTo(-0.17, -1.15); c.quadraticCurveTo(-0.32, -0.7, -0.2, -0.52); c.lineTo(0.2, -0.52); c.quadraticCurveTo(0.34, -0.7, 0.17, -1.15); c.closePath(); inked(c, s % 2 ? '#19936f' : '#d62839', 0.034);
  c.fillStyle = '#fff8e7'; for (let k = -2; k <= 2; k++) { poly(c, [k * 0.1 - 0.045, -0.76, k * 0.1, -0.87, k * 0.1 + 0.045, -0.76]); c.fill(); } c.fillRect(-0.24, -0.7, 0.48, 0.03);
  // Dedo índice en alto: el arma del cuñado
  limb(c, 0.17, -1.05, 0.36, -1.0, 0.37 + wag, -1.3, 0.1, skin); limb(c, 0.37 + wag, -1.32, 0.38 + wag, -1.38, 0.385 + wag, -1.45, 0.04, skin, 0.02);
  c.translate(0, -1.32); c.rotate(wag * 0.6);
  headOf(c, s, 0, 0);
  if (h1(s + 5) > 0.4) { c.beginPath(); c.moveTo(-0.2, -0.1); c.quadraticCurveTo(-0.05, -0.52, 0.28, -0.3); c.lineTo(0.2, -0.1); c.closePath(); inked(c, '#d62839', 0.03); rrect(c, -0.22, -0.15, 0.44, 0.1, 0.05); inked(c, '#fff', 0.026); ellipse(c, 0.29, -0.28, 0.06, 0.06); inked(c, '#fff', 0.024); } else { poly(c, [-0.19, -0.08, -0.22, -0.32, -0.09, -0.2, 0, -0.36, 0.09, -0.2, 0.22, -0.32, 0.19, -0.08]); inked(c, '#ffc42e', 0.03); }
  c.fillStyle = INK; ellipse(c, -0.06, -0.01, 0.02, 0.028); c.fill(); ellipse(c, 0.07, -0.01, 0.02, 0.028); c.fill();
  c.strokeStyle = INK; c.lineWidth = 0.026; c.beginPath(); c.moveTo(-0.1, -0.055); c.lineTo(-0.03, -0.045); c.moveTo(0.03, -0.075); c.lineTo(0.11, -0.085); c.stroke();
  ellipse(c, 0.01, 0.035, 0.036, 0.032); inked(c, '#ff8a73', 0.016);
  ellipse(c, 0.01, 0.105, 0.045, talk ? 0.012 + Math.abs(Math.sin(t * 12 + ph)) * 0.03 : 0.01); c.fillStyle = '#7a1626'; c.fill();
  c.restore();
  if (talk && s % 2 === 0) {
    const line = pickOf(CUNADO, s + 3);
    const w = line.length * 0.077 + 0.2;
    poly(c, [-0.02, -1.92, 0.12, -1.92, 0.04, -1.78]); inked(c, '#fff', 0.026);
    rrect(c, -w / 2, -2.17, w, 0.26, 0.1); inked(c, '#fff', 0.026); c.fillStyle = '#fff'; c.fillRect(-0.01, -1.95, 0.12, 0.05);
    text(c, line, 0, -2.035, 0.135, INK, 'Comic Neue');
  }
}

export function prawns(c: Ctx, since: number) {
  for (let i = 0; i < 3; i++) { c.save(); c.translate(-0.15 + i * 0.15, 0.03 - (i % 2) * 0.07); c.rotate(i * 1.3 + since * 12); c.beginPath(); c.arc(0, 0, 0.08, 0.4, 4.6); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = '#ff7d5c'; c.lineWidth = 0.055; c.stroke(); c.restore(); }
}

export function xmasObstacle(c: Ctx, kind: ObstacleKind, dir: 1 | -1, t: number, since: number, shake: number) {
  const hit = since < 0.8;
  if (kind === 'pothole') { // trenecito
    c.translate(hit ? since * 0.4 : Math.sin(t * 3) * 0.03, 0); c.rotate(shake);
    for (let k = 0; k < 2; k++) { const x = -0.27 + k * 0.29; rrect(c, x - 0.11, -0.13, 0.24, 0.19, 0.03); inked(c, k ? '#d62839' : '#3f6fd8', 0.028); for (const q of [-0.05, 0.08]) { ellipse(c, x + q, 0.08, 0.05, 0.05); inked(c, '#ffc42e', 0.022); } }
    c.beginPath(); c.rect(0.05, -0.28, 0.07, 0.15); inked(c, INK, 0.02); c.beginPath(); c.rect(-0.09, -0.24, 0.1, 0.13); inked(c, '#ffc42e', 0.024);
    const k = (t * 1.4) % 1; c.globalAlpha = 1 - k; ellipse(c, 0.08 - k * 0.12, -0.33 - k * 0.2, 0.04 + k * 0.05, 0.04 + k * 0.05); inked(c, '#fff', 0.014); c.globalAlpha = 1;
  } else if (kind === 'tile') { // cava
    ellipse(c, dir * 0.12, 0.05, 0.34, 0.11); inked(c, '#ffe9a0', 0.026); for (let i = 0; i < 4; i++) { const k = (t + i * 0.25) % 1; ellipse(c, dir * (0.02 + i * 0.08), 0.04 - k * 0.12, 0.02, 0.02); c.fillStyle = '#fff'; c.fill(); }
    c.save(); c.translate(-dir * 0.12, -0.02); c.rotate(dir * 1.45 + shake); bottle(c, 0, 0.2, '#1f6b45', 0.95); c.restore();
  } else if (kind === 'curb') { // regalo
    c.rotate(shake * 0.5); c.beginPath(); c.rect(-0.25, -0.22, 0.5, 0.37); inked(c, '#8d2fd0', 0.036); c.fillStyle = '#ffe14d'; c.fillRect(-0.05, -0.21, 0.1, 0.35); c.fillRect(-0.24, -0.09, 0.48, 0.08);
    for (const d of [-1, 1]) { ellipse(c, d * 0.09, -0.28, 0.09, 0.05, d * -0.4); inked(c, '#ffe14d', 0.026); }
  } else if (kind === 'bump') { // ristra de luces
    c.beginPath(); c.moveTo(-0.42, 0.06); c.bezierCurveTo(-0.15, -0.25 + shake, 0.05, 0.25, 0.42, -0.02); c.strokeStyle = INK; c.lineWidth = 0.05; c.stroke();
    for (let k = 0; k < 6; k++) { const on = Math.floor(t * 5 + k) % 2; ellipse(c, -0.36 + k * 0.145, -0.02 + Math.sin(k * 1.4) * 0.05, 0.055, 0.07); inked(c, on || hit ? LIGHTS[k % 4] : '#6b5b75', 0.022); }
  } else { c.translate(hit ? -since * 1.6 : 0, hit ? -Math.sin(Math.min(1, since * 1.3) * Math.PI) * 0.5 : 0); prawns(c, hit ? since : 0); }
}

/* ================================================ El pueblo */
export function village(c: Ctx, i: number) {
  const g = c.createLinearGradient(0, 0, 0, 5);
  g.addColorStop(0, '#4fbce9'); g.addColorStop(1, '#fff2cf');
  c.fillStyle = g; c.fillRect(0, 0, 3.31, 5.9);
  // Cerros: empiezan y acaban a la misma altura para que las piezas casen
  c.beginPath(); c.moveTo(-0.1, 4.0); c.quadraticCurveTo(0.8, 3.1, 1.65, 3.8); c.quadraticCurveTo(2.5, 3.2, 3.41, 4.0); c.lineTo(3.41, 6); c.lineTo(-0.1, 6); c.closePath(); inked(c, '#8fbf5a', 0.04);
  // Banderines de fiesta
  c.strokeStyle = INK; c.lineWidth = 0.025; c.beginPath(); c.moveTo(0, 1.75); c.quadraticCurveTo(1.65, 2.3, 3.31, 1.75); c.stroke();
  for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9; const y = 1.75 + 1.1 * u * (1 - u); poly(c, [u * 3.3 - 0.13, y, u * 3.3 + 0.13, y, u * 3.3, y + 0.28]); inked(c, ['#d62839', '#ffc42e', '#3f6fd8'][k % 3], 0.024); }
  const house = (x: number, w: number, y: number, door: string) => {
    c.beginPath(); c.rect(x, y, w, 6 - y); inked(c, '#fffaf0', 0.042); c.beginPath(); c.rect(x, 5.15, w, 1); inked(c, '#7fb2e5', 0.035);
    poly(c, [x - 0.12, y + 0.04, x + w + 0.12, y + 0.04, x + w - 0.12, y - 0.42, x + 0.12, y - 0.42]); inked(c, '#d1662f', 0.042);
    c.beginPath(); c.rect(x + w * 0.58, 4.75, w * 0.27, 1.2); inked(c, door, 0.034);
    c.beginPath(); c.rect(x + w * 0.14, y + 0.4, w * 0.3, 0.5); inked(c, '#4a6f8f', 0.034); for (let m = 0; m < 3; m++) { ellipse(c, x + w * (0.16 + m * 0.13), y + 0.93, 0.08, 0.07); inked(c, m % 2 ? '#ff5d8f' : '#e63946', 0.02); }
  };
  if (i === 0) {
    // Iglesia con campanario y su nido de cigüeña
    house(1.75, 1.45, 3.9, '#8a4b2a');
    c.beginPath(); c.rect(0.45, 2.75, 0.95, 3.3); inked(c, '#f0dfc4', 0.045); poly(c, [0.33, 2.78, 1.52, 2.78, 0.925, 2.1]); inked(c, '#b5521b', 0.045);
    rrect(c, 0.68, 2.98, 0.5, 0.62, 0.22); inked(c, '#3b2f4a', 0.035); c.beginPath(); c.moveTo(0.78, 3.42); c.quadraticCurveTo(0.8, 3.1, 0.93, 3.1); c.quadraticCurveTo(1.06, 3.1, 1.08, 3.42); c.closePath(); inked(c, '#ffc42e', 0.03);
    ellipse(c, 0.925, 4.05, 0.2, 0.2); inked(c, '#fff', 0.035); c.strokeStyle = INK; c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.925, 3.92); c.lineTo(0.925, 4.05); c.lineTo(1.02, 4.09); c.stroke();
  } else if (i === 1) {
    house(0.15, 1.4, 3.7, '#19936f'); house(1.75, 1.4, 4.05, '#3f6fd8');
    rrect(c, 1.83, 3.32, 1.2, 0.34, 0.04); inked(c, '#fff8e7', 0.035); text(c, 'BAR LA PLAZA', 2.43, 3.5, 0.145, '#d62839');
  } else {
    // Fuente y olivo
    c.beginPath(); c.rect(0.72, 4.35, 0.2, 1.3); inked(c, '#8a6a4a', 0.04); for (const [x, y, r] of [[0.45, 4.1, 0.42], [1.15, 4.1, 0.42], [0.8, 3.75, 0.5]]) { ellipse(c, x, y, r, r * 0.8); inked(c, '#6f9a4a', 0.04); } ellipse(c, 0.8, 4.05, 0.55, 0.3); c.fillStyle = '#6f9a4a'; c.fill();
    house(1.85, 1.3, 3.85, '#d62839');
  }
}

export function villager(c: Ctx, s: number, t: number) {
  const k = ((s % 3) + 3) % 3;
  if (k === 2) { goat(c, t + h1(s) * 9); return; }
  if (k === 1) { // paca de paja con gallina
    rrect(c, -0.42, -0.55, 0.84, 0.55, 0.07); inked(c, '#f0c04a', 0.036); c.strokeStyle = '#c48a2a'; c.lineWidth = 0.025; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(-0.33 + i * 0.15, -0.48 + (i % 2) * 0.12); c.lineTo(-0.24 + i * 0.15, -0.35 + (i % 2) * 0.16); } c.moveTo(-0.18, -0.55); c.lineTo(-0.18, 0); c.moveTo(0.18, -0.55); c.lineTo(0.18, 0); c.stroke();
    c.translate(0, -0.54); drawChicken(c, t + s, false); return;
  }
  // Abuela al fresco, en silla de enea, abanicándose
  for (const x of [-0.27, 0.22]) { c.beginPath(); c.rect(x, -0.45, 0.055, 0.45); inked(c, '#8a4b2a', 0.022); }
  c.beginPath(); c.rect(-0.3, -1.05, 0.06, 0.62); inked(c, '#8a4b2a', 0.024); rrect(c, -0.32, -0.5, 0.62, 0.1, 0.03); inked(c, '#e9a23b', 0.026);
  c.beginPath(); c.moveTo(-0.2, -1.02); c.quadraticCurveTo(-0.32, -0.6, -0.24, -0.4); c.lineTo(0.3, -0.42); c.lineTo(0.3, -0.12); c.lineTo(0.08, -0.12); c.lineTo(-0.02, -0.38); c.lineTo(0.2, -0.75); c.lineTo(0.16, -1.02); c.closePath(); inked(c, '#4a3d66', 0.034);
  const fan = Math.sin(t * 11 + s) * 0.35;
  limb(c, 0.13, -0.92, 0.33, -0.75, 0.32, -0.98, 0.085, '#f6b88f'); c.save(); c.translate(0.32, -1.02); c.rotate(fan); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.23, -2.4, -0.75); c.closePath(); inked(c, '#d62839', 0.028); c.restore();
  ellipse(c, -0.02, -1.22, 0.17, 0.18); inked(c, '#f6b88f', 0.03); c.beginPath(); c.arc(-0.02, -1.25, 0.185, Math.PI, 0); c.quadraticCurveTo(-0.02, -1.33, -0.205, -1.25); c.closePath(); inked(c, '#e4e0ec', 0.026); ellipse(c, -0.06, -1.47, 0.09, 0.08); inked(c, '#e4e0ec', 0.026);
  c.strokeStyle = INK; c.lineWidth = 0.02; for (const x of [-0.08, 0.06]) { c.beginPath(); c.arc(x, -1.2, 0.05, 0, 7); c.stroke(); } c.beginPath(); c.moveTo(-0.05, -1.1); c.quadraticCurveTo(0, -1.13, 0.05, -1.1); c.stroke();
}

function goat(c: Ctx, t: number) {
  const chew = Math.sin(t * 8) * 0.018;
  for (const x of [-0.27, -0.16, 0.12, 0.23]) limb(c, x, -0.4, x, -0.2, x, 0, 0.055, '#e8ddd0', 0.024);
  ellipse(c, -0.02, -0.55, 0.36, 0.2); inked(c, '#fff8ef', 0.034); ellipse(c, -0.13, -0.6, 0.12, 0.09); c.fillStyle = '#a5795a'; c.fill();
  poly(c, [-0.36, -0.65, -0.47, -0.78, -0.33, -0.7]); inked(c, '#fff8ef', 0.024);
  limb(c, 0.25, -0.62, 0.32, -0.75, 0.36, -0.88, 0.13, '#fff8ef', 0.028);
  c.strokeStyle = INK; c.lineWidth = 0.07; c.beginPath(); c.moveTo(0.33, -1.02); c.quadraticCurveTo(0.27, -1.2, 0.14, -1.2); c.moveTo(0.41, -1.02); c.quadraticCurveTo(0.4, -1.2, 0.29, -1.25); c.stroke(); c.strokeStyle = '#c9a876'; c.lineWidth = 0.032; c.stroke();
  ellipse(c, 0.42, -0.93, 0.17, 0.115, 0.35); inked(c, '#fff8ef', 0.032); poly(c, [0.45, -0.82 + chew, 0.55, -0.82 + chew, 0.49, -0.65 + chew]); inked(c, '#e8ddd0', 0.022);
  ellipse(c, 0.4, -0.97, 0.045, 0.045); inked(c, '#ffe14d', 0.018); c.fillStyle = INK; c.fillRect(0.375, -0.98, 0.05, 0.018); // la mirada
  ellipse(c, 0.26, -0.93, 0.08, 0.035, -0.3); inked(c, '#e8ddd0', 0.022);
}

/** Con las patas en el origen, mirando a la derecha. */
export function drawChicken(c: Ctx, t: number, flying: boolean) {
  const flap = flying ? Math.sin(t * 40) * 0.12 : 0;
  const peck = flying ? 0 : Math.max(0, Math.sin(t * 5)) * 0.05;
  c.strokeStyle = '#ff8c1a'; c.lineWidth = 0.025; c.beginPath(); c.moveTo(-0.04, -0.1); c.lineTo(-0.05, 0); c.moveTo(0.04, -0.1); c.lineTo(0.05, 0); c.stroke();
  poly(c, [-0.14, -0.2, -0.3, -0.36, -0.26, -0.13]); inked(c, '#d1662f', 0.026);
  ellipse(c, 0, -0.2, 0.19, 0.14); inked(c, '#fff8ef', 0.03);
  ellipse(c, 0.17, -0.35 + peck, 0.085, 0.09); inked(c, '#fff8ef', 0.028);
  for (const x of [0.12, 0.18, 0.23]) { ellipse(c, x, -0.445 + peck, 0.034, 0.04); inked(c, '#d62839', 0.014); }
  poly(c, [0.24, -0.37 + peck, 0.33, -0.33 + peck, 0.24, -0.31 + peck]); inked(c, '#ffc42e', 0.018); ellipse(c, 0.24, -0.28 + peck, 0.025, 0.035); inked(c, '#d62839', 0.012);
  ellipse(c, 0.19, -0.37 + peck, 0.016, 0.02); c.fillStyle = INK; c.fill();
  c.beginPath(); c.moveTo(0.07, -0.23); c.quadraticCurveTo(-0.04, -0.27 - flap * 2, -0.14, -0.2 - flap * 2); c.quadraticCurveTo(-0.04, -0.1, 0.07, -0.15); c.closePath(); inked(c, '#eadfce', 0.026);
}

export function villageObstacle(c: Ctx, kind: ObstacleKind, dir: 1 | -1, t: number, since: number, shake: number) {
  const hit = since < 0.8;
  if (kind === 'pothole') {
    const sq = hit ? 0.6 : 1;
    for (const [w, y] of [[0.3, 0.04], [0.21, -0.07], [0.12, -0.16]]) { ellipse(c, 0, y * sq + (hit ? 0.03 : 0), w * (hit ? 1.2 : 1), 0.09 * sq); inked(c, '#7a5230', 0.028); }
    for (let i = 0; i < 2; i++) { const a = t * 4 + i * 3; ellipse(c, Math.cos(a) * 0.24, -0.27 + Math.sin(a * 1.7) * 0.07, 0.022, 0.016); c.fillStyle = INK; c.fill(); }
  } else if (kind === 'tile') {
    ellipse(c, 0, 0.06, 0.3, 0.1); c.fillStyle = '#8a744f'; c.fill(); c.rotate(dir * 0.24 + shake);
    rrect(c, -0.26, -0.17, 0.52, 0.27, 0.08); inked(c, '#b9b4c4', 0.036); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-0.17, -0.12, 0.2, 0.04);
  } else if (kind === 'curb') {
    c.rotate(shake * 0.5); rrect(c, -0.28, -0.25, 0.56, 0.41, 0.06); inked(c, '#f0c04a', 0.036); c.strokeStyle = '#b5521b'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-0.12, -0.25); c.lineTo(-0.12, 0.16); c.moveTo(0.12, -0.25); c.lineTo(0.12, 0.16); c.stroke();
  } else if (kind === 'bump') {
    if (hit) { c.translate(since * 0.9, -Math.sin(Math.min(1, since * 1.25) * Math.PI) * 0.8); c.rotate(shake * 2); }
    c.scale(1.25, 1.25); c.translate(0, 0.08); drawChicken(c, t, hit);
  } else {
    c.translate(hit ? since * 2 : 0, hit ? -Math.sin(Math.min(1, since * 1.3) * Math.PI) * 0.5 : 0); c.rotate(hit ? since * 10 : -0.08);
    c.beginPath(); c.arc(0, -0.08, 0.27, 0, Math.PI); c.closePath(); inked(c, '#2f8f4e', 0.036); c.beginPath(); c.arc(0, -0.08, 0.21, 0, Math.PI); c.closePath(); c.fillStyle = '#ff4d5e'; c.fill(); c.fillStyle = INK; for (const [x, y] of [[-0.1, -0.02], [0, 0.04], [0.1, -0.02]]) { ellipse(c, x, y, 0.014, 0.022); c.fill(); }
  }
}

/* ================================================ Lo que cae */
export function drawTurkey(c: Ctx) {
  for (const d of [-1, 1]) { limb(c, d * 0.16, 0, d * 0.24, -0.08, d * 0.3, -0.18, 0.09, '#c9762b', 0.026); ellipse(c, d * 0.32, -0.21, 0.045, 0.04); inked(c, '#fff8e7', 0.02); }
  ellipse(c, 0, 0, 0.25, 0.18); inked(c, '#d98a35', 0.034); ellipse(c, -0.08, -0.07, 0.08, 0.035, -0.3); c.fillStyle = 'rgba(255,255,255,.5)'; c.fill();
}
export function drawTurron(c: Ctx) {
  rrect(c, -0.27, -0.12, 0.54, 0.24, 0.02); inked(c, '#f0dcae', 0.034); for (let i = 0; i < 7; i++) { ellipse(c, -0.2 + i * 0.065, i % 2 ? -0.045 : 0.045, 0.035, 0.024, i); inked(c, '#c9762b', 0.012); }
}
export function drawCheese(c: Ctx) {
  ellipse(c, 0, 0.05, 0.25, 0.13); inked(c, '#e0a92e', 0.034); ellipse(c, 0, -0.06, 0.25, 0.13); inked(c, '#ffd23f', 0.034); poly(c, [0, -0.06, 0.24, -0.09, 0.17, 0.02]); inked(c, '#fff3b8', 0.02); for (const [x, y] of [[-0.12, -0.08], [-0.04, -0.13], [-0.07, 0]]) { ellipse(c, x, y, 0.03, 0.018); c.fillStyle = '#e0a92e'; c.fill(); }
}
export function drawMelon(c: Ctx) {
  ellipse(c, 0, 0, 0.27, 0.19); inked(c, '#7cc243', 0.034); c.strokeStyle = '#3f8f3a'; c.lineWidth = 0.028; c.beginPath(); for (const k of [-0.1, 0, 0.1]) { c.moveTo(-0.25, 0); c.quadraticCurveTo(0, k * 3, 0.25, 0); } c.stroke(); c.beginPath(); c.rect(-0.3, -0.02, 0.05, 0.04); inked(c, '#8a6a1c', 0.016);
}
