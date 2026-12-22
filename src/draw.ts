/** Utilidades de dibujo: todo es vectorial, con contorno de tinta grueso estilo tebeo. */
export type Ctx = CanvasRenderingContext2D;
export const INK = '#241a33';

export function limb(c: Ctx, ax: number, ay: number, mx: number, my: number, bx: number, by: number, w: number, color: string, ink = 0.034) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // El codo/rodilla es un punto por el que pasa la curva: extremidades de goma, sin costuras.
  const qx = 2 * mx - (ax + bx) / 2;
  const qy = 2 * my - (ay + by) / 2;
  c.beginPath();
  c.moveTo(ax, ay);
  c.quadraticCurveTo(qx, qy, bx, by);
  c.strokeStyle = INK;
  c.lineWidth = w + ink * 2;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

export function inked(c: Ctx, fill: string, w = 0.034) {
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = w;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.001, rx), Math.max(0.001, ry), rot, 0, Math.PI * 2);
}

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const k = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + k, y);
  c.arcTo(x + w, y, x + w, y + h, k);
  c.arcTo(x + w, y + h, x, y + h, k);
  c.arcTo(x, y + h, x, y, k);
  c.arcTo(x, y, x + w, y, k);
  c.closePath();
}

export function poly(c: Ctx, pts: number[]) {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
}

/** Texto en unidades de mundo (los navegadores no aceptan fuentes de menos de 1px). */
export function text(c: Ctx, s: string, x: number, y: number, size: number, color: string, font = 'Bowlby One', align: CanvasTextAlign = 'center') {
  c.save();
  c.translate(x, y);
  c.scale(size / 40, size / 40);
  c.font = `40px "${font}", Impact, sans-serif`;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(s, 0, 0);
  c.restore();
}
