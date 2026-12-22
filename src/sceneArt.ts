import { ellipse, INK, inked, limb, poly, rrect, text, type Ctx } from './draw.ts';
import { drawChicken, prawns, village, villager, villageObstacle, xmas, xmasGuest, xmasObstacle } from './sceneArt2.ts';
import type { ObstacleKind } from './ObstacleManager.ts';
import type { Scene } from './StageManager.ts';

/** Colores del suelo y del zócalo de cada escenario. */
export interface Theme { back: string; hedge: string; wavy: boolean; wall: string; floor: string; joint: string; kerb: [string, string]; road: string; dash: string; props: number }
export const THEMES: Record<Scene, Theme> = {
  street: { back: '#8d8799', hedge: '#2f9e5b', wavy: true, wall: '#f0dfc4', floor: '#ffe9c4', joint: 'rgba(150,105,70,.38)', kerb: ['#cfc6d6', '#bdb2c8'], road: '#5b5470', dash: '#fff3dc', props: 4.4 },
  bar: { back: '#7a3b2e', hedge: '#8a4b2a', wavy: false, wall: '#5f321f', floor: '#e0a765', joint: 'rgba(90,45,25,.5)', kerb: ['#8a4b2a', '#74401f'], road: '#3b2230', dash: '#56333f', props: 1.55 },
  concert: { back: '#2a1b52', hedge: '#51487a', wavy: false, wall: '#393160', floor: '#8b7fc9', joint: 'rgba(40,25,90,.45)', kerb: ['#ff2e93', '#00c8f0'], road: '#1b1236', dash: '#3a2b6b', props: 0.62 },
  clinic: { back: '#7cc9c4', hedge: '#5fb8b2', wavy: false, wall: '#f4fffd', floor: '#dff1ef', joint: 'rgba(25,120,115,.32)', kerb: ['#19b3a6', '#ffffff'], road: '#4d8f93', dash: '#bfe6e4', props: 3.1 },
  xmas: { back: '#7a1b2b', hedge: '#fff8e7', wavy: false, wall: '#b8323f', floor: '#b5703f', joint: 'rgba(70,30,15,.5)', kerb: ['#19936f', '#ffc42e'], road: '#43202a', dash: '#6b3440', props: 1.9 },
  village: { back: '#c9b27a', hedge: '#cbb79a', wavy: true, wall: '#b09a7d', floor: '#e8d3a4', joint: 'rgba(120,85,45,.45)', kerb: ['#b9a68b', '#a08c72'], road: '#8fae4f', dash: '#a9c766', props: 2.5 },
};

export const h1 = (i: number) => { const s = Math.sin(i * 91.7 + 4.3) * 24634.63; return s - Math.floor(s); };
export const pickOf = <T>(a: readonly T[], i: number) => a[Math.floor(h1(i) * a.length)];
export const SKINS = ['#f6b88f', '#e2946c', '#c98556', '#8d5a3a', '#ffd0ad'];
const HAIRS = ['#3a2a2a', '#5a3423', '#c9862b', '#d9d4e3', '#b23a2a', '#241a33'];
export const TOPS = ['#e63946', '#ffc42e', '#3f6fd8', '#19b38a', '#ff5d8f', '#ff8c1a', '#fff8e7'];

/* ------------------------------------------------ Fondos (3,3 x 5,9 m, se pintan una vez) */
export const BACKDROPS: Record<Exclude<Scene, 'street'>, number> = { bar: 3, concert: 3, clinic: 3, xmas: 3, village: 3 };

export function backdrop(c: Ctx, scene: Exclude<Scene, 'street'>, i: number) {
  ({ bar, concert, clinic, xmas, village })[scene](c, i);
}

export function bottle(c: Ctx, x: number, y: number, col: string, k = 1) {
  c.beginPath(); c.moveTo(x - 0.07 * k, y); c.lineTo(x - 0.07 * k, y - 0.26 * k); c.lineTo(x - 0.028 * k, y - 0.34 * k); c.lineTo(x - 0.028 * k, y - 0.46 * k); c.lineTo(x + 0.028 * k, y - 0.46 * k); c.lineTo(x + 0.028 * k, y - 0.34 * k); c.lineTo(x + 0.07 * k, y - 0.26 * k); c.lineTo(x + 0.07 * k, y); c.closePath();
  inked(c, col, 0.022);
  c.fillStyle = '#fff3dc'; c.fillRect(x - 0.05 * k, y - 0.2 * k, 0.1 * k, 0.1 * k);
}

function bar(c: Ctx, i: number) {
  c.fillStyle = '#b5523b'; c.fillRect(0, 0, 3.31, 5.9);
  // Ladrillo y vigas
  c.fillStyle = '#a34630';
  for (let y = 0; y < 14; y++) for (let x = 0; x < 6; x++) if (h1(y * 7 + x + i * 40) > 0.45) c.fillRect(x * 0.56 + (y % 2) * 0.28, y * 0.33 + 0.02, 0.5, 0.14);
  c.beginPath(); c.rect(-0.1, 1.55, 3.6, 0.2); inked(c, '#6b3a20', 0.035);
  if (i === 0) {
    for (const y of [2.75, 3.55, 4.35]) {
      for (let b = 0; b < 9; b++) if (h1(b + y * 9) > 0.15) bottle(c, 0.38 + b * 0.32, y, pickOf(['#2f8f4e', '#8a4b2a', '#e9a23b', '#8fdcff', '#d62839'], b + y * 13));
      c.beginPath(); c.rect(0.1, y, 3.1, 0.09); inked(c, '#8a4b2a', 0.03);
    }
  } else if (i === 1) {
    rrect(c, 0.3, 2.1, 2.7, 0.95, 0.15); inked(c, '#3b1c2c', 0.045);
    text(c, 'BAR PACO', 1.65, 2.44, 0.42, '#ffe14d'); text(c, 'COPAS Y TROPEZONES', 1.65, 2.81, 0.175, '#ff7ab8');
    // Diana, con los dardos por todas partes menos en ella
    for (const [r, col] of [[0.5, '#241a33'], [0.41, '#fff3dc'], [0.3, '#d62839'], [0.18, '#fff3dc'], [0.08, '#19936f']] as const) { ellipse(c, 0.95, 3.95, r, r); c.fillStyle = col; c.fill(); }
    c.strokeStyle = '#ffe14d'; c.lineWidth = 0.035; c.beginPath(); for (const [x, y] of [[1.62, 3.5], [0.3, 4.5], [1.7, 4.3]]) { c.moveTo(x, y); c.lineTo(x + 0.16, y - 0.1); } c.stroke();
    rrect(c, 2.0, 3.35, 1.05, 1.15, 0.05); inked(c, '#26453a', 0.04);
    text(c, 'HOY:', 2.52, 3.58, 0.2, '#fff'); text(c, 'RESACA', 2.52, 3.86, 0.2, '#ffe14d'); text(c, 'MAÑANA:', 2.52, 4.12, 0.14, '#fff'); text(c, 'TAMBIÉN', 2.52, 4.32, 0.16, '#ff9ed0');
  } else {
    for (let k = 0; k < 5; k++) { const x = 0.45 + k * 0.6; c.strokeStyle = INK; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x, 1.75); c.lineTo(x, 2.1); c.stroke(); ellipse(c, x, 2.42, 0.17, 0.36, 0.12); inked(c, '#a83a35', 0.032); ellipse(c, x + 0.05, 2.48, 0.05, 0.17, 0.12); c.fillStyle = '#e88a7a'; c.fill(); }
    rrect(c, 0.55, 3.15, 2.2, 1.3, 0.06); inked(c, '#241a33', 0.045);
    c.fillStyle = '#3aa655'; c.fillRect(0.62, 3.22, 2.06, 1.16);
    c.strokeStyle = '#fff'; c.lineWidth = 0.03; c.beginPath(); c.moveTo(1.65, 3.22); c.lineTo(1.65, 4.38); c.stroke(); ellipse(c, 1.65, 3.8, 0.24, 0.24); c.stroke();
    text(c, '0 - 0', 1.65, 3.35, 0.17, '#fff');
  }
  // Barra
  c.beginPath(); c.rect(-0.1, 4.72, 3.6, 0.16); inked(c, '#e9a23b', 0.035);
  c.beginPath(); c.rect(-0.1, 4.88, 3.6, 1.2); inked(c, '#7a4224', 0.035);
}

function speaker(c: Ctx, x: number, y: number, w: number, h: number) {
  rrect(c, x, y, w, h, 0.05); inked(c, '#2b2540', 0.04);
  ellipse(c, x + w / 2, y + h * 0.66, w * 0.34, w * 0.34); inked(c, '#4b4270', 0.03); ellipse(c, x + w / 2, y + h * 0.66, w * 0.13, w * 0.13); c.fillStyle = INK; c.fill();
  ellipse(c, x + w / 2, y + h * 0.24, w * 0.18, w * 0.18); inked(c, '#4b4270', 0.03);
}

function concert(c: Ctx, i: number) {
  const g = c.createLinearGradient(0, 0, 0, 5.9);
  g.addColorStop(0, '#1c1145'); g.addColorStop(0.6, '#6a2a9b'); g.addColorStop(1, '#d43d8f');
  c.fillStyle = g; c.fillRect(0, 0, 3.31, 5.9);
  // Estructura de focos
  c.strokeStyle = INK; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0, 1.6); c.lineTo(3.3, 1.6); c.moveTo(0, 1.95); c.lineTo(3.3, 1.95); for (let k = 0; k < 9; k++) { c.moveTo(k * 0.413, k % 2 ? 1.6 : 1.95); c.lineTo((k + 1) * 0.413, k % 2 ? 1.95 : 1.6); } c.stroke();
  for (let k = 0; k < 4; k++) { const x = 0.42 + k * 0.82; poly(c, [x - 0.1, 1.95, x + 0.1, 1.95, x + 0.16, 2.2, x - 0.16, 2.2]); inked(c, ['#ffe14d', '#00d5ff', '#ff5d8f', '#7ff0b8'][(k + i) % 4], 0.03); }
  c.beginPath(); c.rect(-0.1, 4.35, 3.6, 1.7); inked(c, '#2a1b52', 0.04);
  if (i === 0) { speaker(c, 0.25, 2.55, 0.95, 1.8); speaker(c, 1.25, 2.95, 0.8, 1.4); speaker(c, 2.12, 2.55, 0.95, 1.8); }
  else if (i === 1) {
    rrect(c, 0.25, 2.35, 2.8, 0.62, 0.08); inked(c, '#ffe14d', 0.045); text(c, 'LOS TIRITAS', 1.65, 2.67, 0.35, '#d62839');
    guitarist(c, 1.0, 4.35, '#ff2e93'); guitarist(c, 2.35, 4.35, '#00c8f0');
  } else {
    // Batería y batera
    ellipse(c, 1.65, 3.1, 0.24, 0.27); inked(c, '#f6b88f', 0.035);
    c.beginPath(); c.moveTo(1.38, 3.12); c.quadraticCurveTo(1.3, 2.68, 1.65, 2.72); c.quadraticCurveTo(2.02, 2.68, 1.92, 3.12); c.lineTo(1.82, 2.96); c.lineTo(1.47, 2.96); c.closePath(); inked(c, '#19b38a', 0.032);
    rrect(c, 1.36, 3.36, 0.58, 0.6, 0.1); inked(c, '#fff8e7', 0.035);
    limb(c, 1.4, 3.45, 1.12, 3.5, 1.0, 3.2, 0.1, '#f6b88f'); limb(c, 1.9, 3.45, 2.2, 3.5, 2.32, 3.2, 0.1, '#f6b88f');
    ellipse(c, 1.65, 4.0, 0.42, 0.4); inked(c, '#fff3dc', 0.045); text(c, 'PUM', 1.65, 4.0, 0.22, '#d62839');
    for (const x of [1.02, 2.28]) { rrect(c, x - 0.24, 3.68, 0.48, 0.32, 0.06); inked(c, '#d62839', 0.035); ellipse(c, x + (x < 1.6 ? -0.2 : 0.2), 3.3, 0.32, 0.06, x < 1.6 ? 0.2 : -0.2); inked(c, '#ffc42e', 0.03); }
  }
}

function guitarist(c: Ctx, x: number, y: number, col: string) {
  limb(c, x - 0.08, y - 0.65, x - 0.17, y - 0.33, x - 0.2, y, 0.16, INK); limb(c, x + 0.08, y - 0.65, x + 0.2, y - 0.33, x + 0.22, y, 0.16, INK);
  rrect(c, x - 0.2, y - 1.15, 0.4, 0.55, 0.1); inked(c, col, 0.035);
  ellipse(c, x, y - 1.36, 0.19, 0.21); inked(c, '#f6b88f', 0.032);
  c.beginPath(); c.moveTo(x - 0.24, y - 1.1); c.quadraticCurveTo(x - 0.32, y - 1.66, x, y - 1.64); c.quadraticCurveTo(x + 0.32, y - 1.66, x + 0.24, y - 1.1); c.lineTo(x + 0.13, y - 1.44); c.lineTo(x - 0.13, y - 1.44); c.closePath(); inked(c, '#5a3423', 0.032);
  c.save(); c.translate(x, y - 0.82); c.rotate(-0.4); c.scale(1.15, 1.15); drawGuitar(c); c.restore();
}

function clinic(c: Ctx, i: number) {
  c.fillStyle = '#8fd8d2'; c.fillRect(0, 0, 3.31, 5.9);
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 0.025; c.beginPath(); for (let k = 0; k < 8; k++) { c.moveTo(0, 3.4 + k * 0.33); c.lineTo(3.31, 3.4 + k * 0.33); } for (let k = 0; k < 9; k++) { c.moveTo(k * 0.413, 3.4); c.lineTo(k * 0.413, 5.9); } c.stroke();
  c.fillStyle = '#5fb8b2'; c.fillRect(0, 3.3, 3.31, 0.1);
  if (i === 0) {
    // Sillón con su foco
    c.strokeStyle = INK; c.lineWidth = 0.09; c.beginPath(); c.moveTo(2.75, 5.5); c.lineTo(2.75, 2.5); c.lineTo(1.75, 2.35); c.stroke(); c.strokeStyle = '#f4fffd'; c.lineWidth = 0.045; c.stroke();
    ellipse(c, 1.6, 2.45, 0.34, 0.17, 0.15); inked(c, '#fff0a8', 0.04);
    c.fillStyle = 'rgba(255,248,190,.35)'; poly(c, [1.3, 2.55, 1.9, 2.6, 2.1, 4.4, 0.9, 4.4]); c.fill();
    rrect(c, 1.1, 5.1, 0.7, 0.6, 0.06); inked(c, '#cfd8e6', 0.04);
    c.save(); c.translate(0.9, 4.3); c.rotate(-0.75); rrect(c, -0.5, -0.17, 1.05, 0.34, 0.14); inked(c, '#19b3a6', 0.04); rrect(c, -0.62, -0.15, 0.24, 0.28, 0.1); inked(c, '#fff', 0.03); c.restore();
    rrect(c, 0.85, 4.75, 1.35, 0.34, 0.14); inked(c, '#19b3a6', 0.04); c.save(); c.translate(2.15, 5.0); c.rotate(0.55); rrect(c, 0, -0.14, 0.7, 0.28, 0.12); inked(c, '#19b3a6', 0.04); c.restore();
  } else if (i === 1) {
    rrect(c, 0.35, 1.95, 1.5, 1.95, 0.05); inked(c, '#fff', 0.045);
    bigTooth(c, 1.1, 2.85, 0.42, true); text(c, 'SONRÍE', 1.1, 3.55, 0.25, '#d62839'); text(c, 'AUNQUE TE CAIGAS', 1.1, 3.76, 0.105, INK);
    rrect(c, 2.1, 2.1, 0.95, 0.68, 0.03); inked(c, '#ffe9c4', 0.05); text(c, 'TÍTULO DE', 2.57, 2.29, 0.12, INK); text(c, 'DENTISTA', 2.57, 2.45, 0.14, INK); text(c, '(casi oficial)', 2.57, 2.62, 0.085, '#8a4b2a');
    rrect(c, 2.05, 3.2, 1.0, 2.4, 0.05); inked(c, '#f4fffd', 0.045); for (let k = 0; k < 3; k++) { c.beginPath(); c.rect(2.13, 3.3 + k * 0.62, 0.84, 0.52); inked(c, '#c4ebe7', 0.028); ellipse(c, 2.55, 3.56 + k * 0.62, 0.05, 0.05); c.fillStyle = INK; c.fill(); }
  } else {
    // Radiografía
    rrect(c, 0.3, 2.0, 2.7, 1.15, 0.08); inked(c, '#1f2d4a', 0.05);
    for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { const x = 0.52 + k * 0.28; const y = (r ? 2.8 : 2.38) + Math.abs(k - 4) * (r ? -0.035 : 0.035) * -1; c.save(); c.translate(x, y); if (!r) c.rotate(Math.PI); tooth(c, 0.1); c.fillStyle = k === 6 && r ? '#ffc42e' : '#bfe3ff'; c.fill(); c.restore(); }
    rrect(c, 0.5, 4.05, 2.3, 0.62, 0.06); inked(c, '#fff', 0.045); text(c, 'ESTO CON UN INVISALIGN', 1.65, 4.24, 0.145, '#19936f'); text(c, 'SE ARREGLA', 1.65, 4.47, 0.2, '#d62839');
  }
}

/** Contorno de una muela centrada, de semiancho r. */
function tooth(c: Ctx, r: number) {
  c.beginPath(); c.moveTo(-r, -r * 0.75); c.quadraticCurveTo(-r * 0.5, -r * 1.3, 0, -r * 0.9); c.quadraticCurveTo(r * 0.5, -r * 1.3, r, -r * 0.75); c.quadraticCurveTo(r * 1.15, 0.1 * r, r * 0.62, r * 1.3); c.quadraticCurveTo(r * 0.25, r * 1.25, 0, r * 0.35); c.quadraticCurveTo(-r * 0.25, r * 1.25, -r * 0.62, r * 1.3); c.quadraticCurveTo(-r * 1.15, 0.1 * r, -r, -r * 0.75); c.closePath();
}
function bigTooth(c: Ctx, x: number, y: number, r: number, happy: boolean) {
  c.save(); c.translate(x, y); tooth(c, r); inked(c, '#fff', 0.045);
  c.fillStyle = INK; for (const k of [-0.32, 0.32]) { ellipse(c, k * r, -0.3 * r, 0.1 * r, 0.15 * r); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = 0.09 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.28 * r, happy ? 0.06 * r : 0.2 * r); c.quadraticCurveTo(0, happy ? 0.32 * r : -0.05 * r, 0.28 * r, happy ? 0.06 * r : 0.2 * r); c.stroke();
  c.restore();
}

/* ------------------------------------------------ Gente y ambiente, en movimiento */
export function lights(c: Ctx, W: number, H: number, t: number) {
  c.save();
  const cols = ['255,225,77', '0,213,255', '255,93,143', '127,240,184'];
  for (let i = 0; i < 4; i++) {
    const x = (W * (i + 0.5)) / 4;
    const a = Math.sin(t * (1.1 + i * 0.23) + i * 2) * 0.45;
    c.fillStyle = `rgba(${cols[i]},${0.16 + 0.1 * Math.max(0, Math.sin(t * 7.5 + i))})`;
    c.beginPath(); c.moveTo(x - 7, H * 0.02); c.lineTo(x + 7, H * 0.02); c.lineTo(x + Math.sin(a) * H * 0.7 + 60, H * 0.68); c.lineTo(x + Math.sin(a) * H * 0.7 - 60, H * 0.68); c.fill();
  }
  c.restore();
}

/** Lo que hay «de pie» detrás del camino. s identifica el hueco. */
export function prop(c: Ctx, scene: Exclude<Scene, 'street'>, s: number, t: number) {
  ({ bar: drunk, concert: fan, clinic: patient, xmas: xmasGuest, village: villager })[scene](c, s, t);
}

export function headOf(c: Ctx, s: number, x: number, y: number) {
  ellipse(c, x, y, 0.17, 0.19); inked(c, pickOf(SKINS, s), 0.03);
  const hair = pickOf(HAIRS, s + 31);
  if (h1(s + 77) > 0.45) { c.beginPath(); c.moveTo(x - 0.2, y + 0.16); c.quadraticCurveTo(x - 0.28, y - 0.27, x, y - 0.25); c.quadraticCurveTo(x + 0.28, y - 0.27, x + 0.2, y + 0.16); c.lineTo(x + 0.13, y - 0.07); c.lineTo(x - 0.13, y - 0.07); c.closePath(); } else { c.beginPath(); c.arc(x, y - 0.04, 0.185, Math.PI, 0); c.quadraticCurveTo(x, y - 0.12, x - 0.185, y - 0.04); c.closePath(); }
  inked(c, hair, 0.026);
}

/** Clientela con el puntillo: se balancea, brinda e hipa. */
function drunk(c: Ctx, s: number, t: number) {
  const ph = h1(s) * 6.28;
  const sway = Math.sin(t * 1.7 + ph) * 0.13;
  const skin = pickOf(SKINS, s);
  c.save();
  c.rotate(sway * 0.5);
  limb(c, -0.08, -0.6, -0.1, -0.3, -0.12, 0, 0.15, '#3b4668'); limb(c, 0.08, -0.6, 0.13, -0.3, 0.12, 0, 0.15, '#3b4668');
  c.translate(0, -0.6); c.rotate(sway);
  const cheers = Math.max(0, Math.sin(t * 2.3 + ph));
  const gx = 0.4; const gy = -0.42 - cheers * 0.42;
  limb(c, -0.17, -0.45, -0.34, -0.3, -0.3 + sway, -0.08, 0.1, skin);
  rrect(c, -0.21, -0.55, 0.42, 0.62, 0.12); inked(c, pickOf(TOPS, s + 9), 0.034);
  // Jarra
  c.save(); c.translate(gx, gy); c.rotate(-sway * 2); rrect(c, -0.07, -0.18, 0.15, 0.2, 0.02); inked(c, '#ffc42e', 0.024); rrect(c, -0.09, -0.24, 0.19, 0.09, 0.04); inked(c, '#fff', 0.022); c.restore();
  limb(c, 0.17, -0.45, 0.34, -0.36, gx, gy, 0.1, skin);
  c.translate(0, -0.55); c.rotate(sway * 1.4);
  headOf(c, s, 0, -0.17);
  // Ojos a media asta, mofletes y nariz colorada
  c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 0.022; c.beginPath(); c.moveTo(-0.1, -0.18); c.lineTo(-0.03, -0.17); c.moveTo(0.04, -0.17); c.lineTo(0.11, -0.19); c.stroke();
  c.fillStyle = 'rgba(255,60,60,.45)'; ellipse(c, -0.09, -0.1, 0.045, 0.03); c.fill(); ellipse(c, 0.1, -0.1, 0.045, 0.03); c.fill();
  ellipse(c, 0.01, -0.12, 0.036, 0.034); inked(c, '#ff5a4d', 0.016);
  ellipse(c, 0.01, -0.045, 0.03 + cheers * 0.02, 0.015 + cheers * 0.022); c.fillStyle = '#7a1626'; c.fill();
  if (Math.sin(t * 0.9 + ph) > 0.93) { c.rotate(-sway * 2.4); rrect(c, 0.12, -0.62, 0.46, 0.22, 0.08); inked(c, '#fff', 0.024); text(c, '¡HIP!', 0.35, -0.5, 0.14, INK); }
  c.restore();
}

/** Público saltando, manos arriba. */
function fan(c: Ctx, s: number, t: number) {
  const ph = h1(s) * 0.9;
  const jump = Math.abs(Math.sin(t * 7.2 + ph)) * 0.16;
  const k = 0.95 + h1(s + 5) * 0.3;
  const skin = pickOf(SKINS, s);
  c.save();
  c.translate(0, 0.12 - jump); c.scale(k, k);
  const wave = Math.sin(t * 7.2 + ph) * 0.09;
  if (h1(s + 3) > 0.25) { limb(c, -0.15, -0.85, -0.28, -1.02, -0.24 + wave, -1.38, 0.09, skin); limb(c, 0.15, -0.85, 0.28, -1.02, 0.25 + wave, -1.38, 0.09, skin); } else { limb(c, 0.15, -0.85, 0.3, -1.0, 0.2, -1.35, 0.09, skin); rrect(c, 0.13, -1.55, 0.14, 0.23, 0.02); inked(c, '#cfeeff', 0.026); }
  rrect(c, -0.2, -0.95, 0.4, 0.95, 0.12); inked(c, pickOf(TOPS, s + 9), 0.034);
  headOf(c, s, 0, -1.12);
  c.restore();
}

function patient(c: Ctx, s: number, t: number) {
  const k = ((s % 3) + 3) % 3;
  if (k === 0) { // planta
    c.strokeStyle = INK; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, -0.4); c.quadraticCurveTo(i * 0.12, -1.0, i * 0.24, -1.05 + Math.abs(i) * 0.14); c.lineWidth = 0.13; c.strokeStyle = INK; c.stroke(); c.lineWidth = 0.075; c.strokeStyle = '#39b54a'; c.stroke(); }
    poly(c, [-0.2, -0.45, 0.2, -0.45, 0.14, 0, -0.14, 0]); inked(c, '#ff8c1a', 0.032);
    return;
  }
  // Paciente en la sala de espera, con flemón
  for (const x of [-0.27, 0.23]) { c.beginPath(); c.rect(x, -0.42, 0.05, 0.42); inked(c, '#cfd8e6', 0.024); }
  rrect(c, -0.34, -1.0, 0.68, 0.55, 0.08); inked(c, '#ff9e94', 0.034); rrect(c, -0.36, -0.5, 0.72, 0.13, 0.05); inked(c, '#ff9e94', 0.034);
  const shake = Math.sin(t * 19 + s) * 0.008;
  limb(c, -0.09, -0.5, -0.08, -0.4, -0.12, 0, 0.14, '#3b4668'); limb(c, 0.09, -0.5, 0.12, -0.4, 0.13, 0, 0.14, '#3b4668');
  rrect(c, -0.19, -1.02, 0.38, 0.56, 0.12); inked(c, pickOf(TOPS, s + 9), 0.034);
  headOf(c, s, shake, -1.2);
  ellipse(c, 0.15 + shake, -1.13, 0.1, 0.1); inked(c, '#ff8a73', 0.026);
  c.strokeStyle = INK; c.lineWidth = 0.1; c.beginPath(); c.moveTo(shake - 0.13, -1.36); c.quadraticCurveTo(0.26, -1.25, 0.1, -1.0); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 0.055; c.stroke();
  c.fillStyle = INK; ellipse(c, -0.07 + shake, -1.2, 0.022, 0.03); c.fill(); ellipse(c, 0.05 + shake, -1.2, 0.022, 0.03); c.fill();
}

/* ------------------------------------------------ Puerta entre escenarios */
export function door(c: Ctx, scene: Scene, t: number) {
  const { title, col } = { street: { title: 'CALLE', col: '#45bee8' }, bar: { title: 'BAR PACO', col: '#d62839' }, concert: { title: 'CONCIERTO', col: '#8d2fd0' }, clinic: { title: 'DENTISTA', col: '#19b3a6' }, xmas: { title: 'NOCHEBUENA', col: '#19936f' }, village: { title: 'EL PUEBLO', col: '#b5521b' } }[scene];
  c.beginPath(); c.rect(-0.11, -6, 0.22, 6.05); inked(c, col, 0.045);
  c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-0.06, -6, 0.05, 6);
  const w = title.length * 0.185 + 0.35;
  c.save(); c.translate(0, -2.55); c.rotate(-0.04 + Math.sin(t * 2) * 0.015);
  rrect(c, -w / 2, -0.24, w, 0.48, 0.08); inked(c, '#ffe14d', 0.045);
  text(c, title, 0, 0.015, 0.26, col);
  c.restore();
}

/* ------------------------------------------------ Obstáculos del suelo */
/** Devuelve false si ese escenario usa el dibujo de la calle. since = segundos desde que se pisó. */
export function sceneObstacle(c: Ctx, scene: Scene, kind: ObstacleKind, dir: 1 | -1, t: number, since: number): boolean {
  if (scene === 'street') return false;
  const hit = since < 0.8;
  const shake = hit ? Math.sin(since * 32) * 0.12 * (1 - since / 0.8) : 0;
  if (scene === 'xmas') { xmasObstacle(c, kind, dir, t, since, shake); return true; }
  if (scene === 'village') { villageObstacle(c, kind, dir, t, since, shake); return true; }
  const id = `${scene}.${kind}`;
  switch (id) {
    case 'bar.pothole': case 'concert.bump': { // uno durmiéndola / fan desmayado
      const fanGirl = scene === 'concert';
      const breathe = Math.sin(t * 2.4) * 0.012 + (hit ? 0.05 : 0);
      limb(c, 0.05, -0.02, 0.22, -0.1 - breathe, 0.42, 0.05, 0.12, '#3b4668', 0.026); limb(c, 0.05, 0.02, 0.24, 0.05, 0.44, 0.13, 0.12, '#3b4668', 0.026);
      ellipse(c, -0.1, -0.05 - breathe, 0.24, 0.13 + breathe); inked(c, fanGirl ? '#ff5d8f' : '#3f9e6b', 0.03);
      if (fanGirl) text(c, '♥', -0.08, -0.06, 0.16, '#fff');
      ellipse(c, -0.4, -0.04, 0.125, 0.12); inked(c, '#f6b88f', 0.028);
      c.beginPath(); c.arc(-0.44, -0.05, 0.13, Math.PI * 0.6, Math.PI * 1.75); c.closePath(); inked(c, fanGirl ? '#c9862b' : '#5a3423', 0.024);
      ellipse(c, -0.31, -0.06, 0.035, 0.032); inked(c, '#ff5a4d', 0.014);
      c.strokeStyle = INK; c.lineWidth = 0.02; c.beginPath(); c.moveTo(-0.4, -0.08); c.lineTo(-0.35, -0.08); c.stroke();
      if (!fanGirl) for (let i = 0; i < 2; i++) { const k = (t * 0.6 + i * 0.5) % 1; c.globalAlpha = 1 - k; text(c, hit ? '¡EH!' : 'Z', -0.32 + k * 0.2, -0.25 - k * 0.32, 0.13 + k * 0.07, '#fff'); } c.globalAlpha = 1;
      break;
    }
    case 'bar.tile': case 'concert.tile': // copa volcada: el charco señala hacia dónde resbalas
      ellipse(c, dir * 0.08, 0.05, 0.36, 0.12); inked(c, scene === 'bar' ? '#ffd23f' : '#ff7ab8', 0.026);
      ellipse(c, dir * 0.16, 0.04, 0.12, 0.035); c.fillStyle = 'rgba(255,255,255,.65)'; c.fill();
      c.save(); c.translate(-dir * 0.22, -0.05); c.rotate(dir * 1.45 + shake * 2); rrect(c, -0.08, -0.13, 0.16, 0.24, 0.03); inked(c, scene === 'bar' ? '#fff3dc' : '#cfeeff', 0.026); c.restore();
      break;
    case 'bar.curb': // taburete tumbado
      c.save(); c.rotate(shake); c.strokeStyle = INK; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.14, -0.16); c.lineTo(0.3, -0.2); c.moveTo(-0.14, 0.1); c.lineTo(0.32, 0.12); c.moveTo(0.14, -0.19); c.lineTo(0.15, 0.11); c.stroke(); c.strokeStyle = '#e9a23b'; c.lineWidth = 0.045; c.stroke(); ellipse(c, -0.18, -0.03, 0.09, 0.22); inked(c, '#d62839', 0.034); c.restore();
      break;
    case 'bar.bump': // botellas rodando
      for (let i = 0; i < 3; i++) { c.save(); c.translate(-0.24 + i * 0.22, 0.02 + (i % 2) * 0.09); c.rotate(1.4 + i * 0.5 + shake * 3); bottle(c, 0, 0.18, ['#2f8f4e', '#8a4b2a', '#8fdcff'][i], 0.8); c.restore(); }
      break;
    case 'bar.banana': // gambas
      c.translate(hit ? -since * 1.6 : 0, hit ? -Math.sin(Math.min(1, since * 1.3) * Math.PI) * 0.5 : 0);
      prawns(c, hit ? since : 0);
      break;
    case 'concert.pothole': case 'clinic.bump': { // cables / manguera
      const cols = scene === 'concert' ? ['#241a33', '#ff2e93', '#00c8f0'] : ['#19b3a6'];
      cols.forEach((col, i) => { c.beginPath(); c.moveTo(-0.4, 0.1 - i * 0.08); c.bezierCurveTo(-0.15, -0.28 + i * 0.05 + shake, 0.05, 0.28 - i * 0.05, 0.12, -0.05 - i * 0.03); c.bezierCurveTo(0.2, -0.25, 0.3, 0.1, 0.42, 0.02 + i * 0.05); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = scene === 'clinic' ? 0.14 : 0.09; c.stroke(); c.strokeStyle = i ? col : scene === 'clinic' ? col : '#fff3dc'; c.lineWidth = scene === 'clinic' ? 0.08 : 0.04; c.stroke(); });
      break;
    }
    case 'concert.curb': c.save(); c.rotate(shake * 0.5); poly(c, [-0.28, 0.14, 0.28, 0.14, 0.24, -0.24, -0.12, -0.3]); inked(c, '#2b2540', 0.036); ellipse(c, 0.02, -0.06, 0.12, 0.12); inked(c, '#ff2e93', 0.028); ellipse(c, 0.02, -0.06, 0.045, 0.045); c.fillStyle = INK; c.fill(); c.restore(); break;
    case 'concert.banana': // púa gigante
      c.translate(hit ? since * 2.2 : 0, hit ? -Math.sin(Math.min(1, since * 1.4) * Math.PI) * 0.6 : 0); c.rotate(hit ? since * 12 : 0.15);
      c.beginPath(); c.moveTo(-0.2, -0.1); c.quadraticCurveTo(0, -0.2, 0.2, -0.1); c.quadraticCurveTo(0.17, 0.08, 0, 0.16); c.quadraticCurveTo(-0.17, 0.08, -0.2, -0.1); c.closePath(); inked(c, '#ffe14d', 0.034); text(c, '★', 0, -0.03, 0.14, '#d62839');
      break;
    case 'clinic.pothole': { // dentadura que muerde
      const open = hit ? 0.02 : 0.05 + Math.abs(Math.sin(t * 6)) * 0.13;
      for (const up of [1, 0]) { c.save(); c.translate(0, up ? -0.04 - open : 0.06); if (up) c.scale(1, -1); c.beginPath(); c.moveTo(-0.27, -0.02); c.quadraticCurveTo(-0.27, 0.13, 0, 0.13); c.quadraticCurveTo(0.27, 0.13, 0.27, -0.02); c.closePath(); inked(c, '#ff7d8f', 0.032); for (let i = 0; i < 6; i++) { rrect(c, -0.24 + i * 0.08, -0.08, 0.08, 0.1, 0.025); inked(c, '#fff', 0.016); } c.restore(); }
      break;
    }
    case 'clinic.tile': // pasta: el churro sale hacia el lado del empujón
      c.beginPath(); c.moveTo(-dir * 0.02, 0.05); c.bezierCurveTo(dir * 0.15, -0.09, dir * 0.2, 0.17, dir * 0.4, 0.05); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 0.16; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 0.1; c.stroke(); c.strokeStyle = '#00c8f0'; c.lineWidth = 0.03; c.stroke();
      c.save(); c.scale(dir, 1); poly(c, [-0.42, -0.12, -0.42, 0.13, -0.08, 0.08, -0.08, -0.03]); inked(c, '#d62839', 0.032); c.beginPath(); c.rect(-0.08, -0.015, 0.07, 0.08); inked(c, '#fff', 0.024); c.restore();
      break;
    case 'clinic.curb': c.save(); c.rotate(shake * 0.5); rrect(c, -0.28, -0.24, 0.56, 0.4, 0.05); inked(c, '#fff', 0.036); c.fillStyle = '#d62839'; c.fillRect(-0.04, -0.17, 0.08, 0.26); c.fillRect(-0.13, -0.08, 0.26, 0.08); c.beginPath(); c.arc(0, -0.25, 0.09, Math.PI, 0); c.strokeStyle = INK; c.lineWidth = 0.045; c.stroke(); c.restore(); break;
    case 'clinic.banana': // charco de enjuague
      ellipse(c, 0.02, 0.05, 0.36, 0.12); inked(c, '#4ddfc4', 0.028); ellipse(c, 0.1, 0.03, 0.12, 0.03); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
      for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i * 0.33) % 1; ellipse(c, -0.15 + i * 0.15, 0.02 - k * 0.22, 0.035 * (1 - k) + 0.01, 0.035 * (1 - k) + 0.01); inked(c, '#e8fffb', 0.012); }
      break;
  }
  return true;
}

/* ------------------------------------------------ Cosas que vuelan */
export function drawGuitar(c: Ctx) {
  c.strokeStyle = INK; c.lineWidth = 0.09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0.1, 0); c.lineTo(0.5, 0); c.stroke(); c.strokeStyle = '#e9a23b'; c.lineWidth = 0.045; c.stroke();
  poly(c, [0.47, -0.06, 0.6, -0.08, 0.6, 0.05, 0.47, 0.06]); inked(c, '#241a33', 0.02);
  poly(c, [-0.25, -0.2, 0, -0.07, 0.17, -0.13, 0.12, 0, 0.17, 0.14, 0, 0.08, -0.25, 0.19, -0.14, 0]); inked(c, '#d62839', 0.032);
}
export function drawBeer(c: Ctx) {
  c.beginPath(); c.arc(0.14, 0.02, 0.09, -1.4, 1.4); c.strokeStyle = INK; c.lineWidth = 0.09; c.stroke(); c.strokeStyle = '#fff3dc'; c.lineWidth = 0.04; c.stroke();
  rrect(c, -0.14, -0.16, 0.28, 0.36, 0.04); inked(c, '#ffc42e', 0.034);
  c.beginPath(); c.arc(-0.09, -0.18, 0.085, Math.PI * 0.6, Math.PI * 1.7); c.arc(0.01, -0.23, 0.08, Math.PI * 1.1, Math.PI * 1.9); c.arc(0.1, -0.18, 0.08, Math.PI * 1.3, Math.PI * 0.4); c.closePath(); inked(c, '#fff', 0.028);
}
export function drawTooth(c: Ctx) { bigTooth(c, 0, 0, 0.2, false); }
export function drawBrush(c: Ctx) {
  rrect(c, -0.32, -0.035, 0.64, 0.08, 0.04); inked(c, '#19b3a6', 0.03);
  for (let i = 0; i < 4; i++) { rrect(c, 0.08 + i * 0.055, -0.14, 0.055, 0.11, 0.012); inked(c, i % 2 ? '#8fdcff' : '#fff', 0.016); }
}
/** Lo que cruza volando a la altura del pecho. false = el balón de fútbol de la calle. */
export function sceneBall(c: Ctx, scene: Scene): boolean {
  if (scene === 'street') return false;
  if (scene === 'bar') { ellipse(c, 0, 0, 0.18, 0.15); inked(c, '#8bae3a', 0.034); ellipse(c, 0.11, 0, 0.055, 0.06); inked(c, '#e63946', 0.022); ellipse(c, -0.05, -0.06, 0.05, 0.025); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); }
  if (scene === 'concert') { const cols = ['#e63946', '#fff', '#ffc42e', '#fff', '#3f6fd8', '#fff']; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.23, i * 1.047, (i + 1) * 1.047); c.closePath(); inked(c, cols[i], 0.024); } }
  if (scene === 'xmas') { rrect(c, -0.1, -0.1, 0.2, 0.17, 0.04); inked(c, '#d9a566', 0.03); rrect(c, -0.075, 0.04, 0.15, 0.14, 0.02); inked(c, '#c48a4a', 0.03); }
  if (scene === 'village') { c.rotate(0); c.translate(0, 0.16); drawChicken(c, performance.now() / 1000, true); }
  if (scene === 'clinic') { poly(c, [-0.13, 0, -0.32, -0.12, -0.32, 0.12]); inked(c, '#ff9ed0', 0.026); poly(c, [0.13, 0, 0.32, -0.12, 0.32, 0.12]); inked(c, '#ff9ed0', 0.026); ellipse(c, 0, 0, 0.16, 0.15); inked(c, '#ff2e93', 0.034); c.strokeStyle = '#fff'; c.lineWidth = 0.035; c.beginPath(); c.arc(0, 0, 0.07, 0, 4.5); c.stroke(); }
  return true;
}
