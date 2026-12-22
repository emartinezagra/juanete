import type { ItemKind } from './CarriedItems.ts';
import { ellipse, INK, inked, type Ctx } from './draw.ts';
import { drawItemIcon } from './itemArt.ts';

type Kind = 'dust' | 'star' | 'confetti' | 'egg' | 'orange' | 'splat' | 'shard' | 'item';
interface P { kind: Kind; x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; life: number; max: number; color: string; item?: ItemKind; floor: number }

const CONFETTI = ['#ffc42e', '#d62839', '#19b38a', '#3f6fd8', '#ff8c1a', '#fff'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** Partículas decorativas en metros de mundo (y hacia abajo). No afectan a la simulación. */
export class Particles {
  private list: P[] = [];

  clear() { this.list = []; }

  private add(kind: Kind, x: number, y: number, vx: number, vy: number, r: number, life: number, floor: number, color = '#fff', item?: ItemKind) {
    if (this.list.length < 140) this.list.push({ kind, x, y, vx, vy, r, rot: rnd(0, 6), vr: rnd(-7, 7), life, max: life, color, item, floor });
  }

  dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) this.add('dust', x + rnd(-0.2, 0.2), y, rnd(-1, 1), rnd(-0.9, -0.1), rnd(0.05, 0.13), rnd(0.35, 0.7), 1e9);
  }
  stars(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) this.add('star', x, y, rnd(-2, 2), rnd(-3, -1), rnd(0.06, 0.12), rnd(0.6, 1.1), 1e9, i % 2 ? '#ffc42e' : '#fff');
  }
  /** Lo que ha fallado se hace añicos contra el suelo. */
  shards(x: number, y: number, floor: number, skin: string) {
    const col = ({ pot: '#d1662f', ham: '#b5423c', beer: '#ffc42e', guitar: '#d62839', tooth: '#fff', brush: '#19b3a6', turkey: '#c9762b', turron: '#e8c98a', cheese: '#ffd23f', melon: '#7cc243' } as Record<string, string>)[skin] ?? '#8d2a8b';
    for (let i = 0; i < 8; i++) this.add('shard', x, y, rnd(-1.8, 1.8), rnd(-2.6, -0.8), rnd(0.04, 0.08), 2.5, floor, i === 0 && skin === 'pot' ? '#ff5d8f' : col);
  }
  confetti(x: number, y: number) {
    for (let i = 0; i < 60; i++) this.add('confetti', x + rnd(-1.4, 1.4), y - rnd(0, 0.8), rnd(-1, 1), rnd(-2.5, 0), rnd(0.035, 0.065), rnd(1.4, 2.4), 1e9, CONFETTI[i % 6]);
  }
  /** La compra sale volando. */
  spill(kind: ItemKind, x: number, y: number, dir: number, floor: number) {
    if (kind === 'eggs') for (let i = 0; i < 7; i++) this.add('egg', x, y, dir * rnd(0.3, 2.4), rnd(-3.6, -1.6), 0.06, 6, floor, i % 2 ? '#ffe3c2' : '#fff6ea');
    if (kind === 'oranges') for (let i = 0; i < 7; i++) this.add('orange', x, y, dir * rnd(0.2, 2.2), rnd(-3, -1), 0.085, 8, floor);
    if (kind !== 'oranges') {
      this.add('item', x, y, dir * rnd(1, 1.6), -3.4, 0.2, 8, floor, '', kind === 'twobags' ? 'bag' : kind);
      if (kind === 'twobags') this.add('item', x, y, -dir * 0.7, -2.8, 0.2, 8, floor, '', 'twobags');
    }
  }
  /** El encargo cumplido se despide con un saltito. */
  handOff(kind: ItemKind, x: number, y: number) {
    this.add('item', x, y, -2.2, -3.2, 0.2, 1.1, 1e9, '', kind);
  }

  update(dt: number) {
    for (const p of this.list) {
      p.life -= dt;
      const g = p.kind === 'dust' ? 0 : p.kind === 'confetti' ? 2.2 : 8.5;
      p.vy += g * dt;
      if (p.kind === 'dust' || p.kind === 'confetti') { p.vx *= 0.97; p.vy *= 0.975; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      if (p.y > p.floor - p.r && p.vy > 0) {
        p.y = p.floor - p.r;
        if (p.kind === 'egg') { p.kind = 'splat'; p.vx = p.vy = p.vr = 0; p.rot = 0; p.y = p.floor; } else {
          p.vy *= -0.38;
          p.vx *= 0.7;
          p.vr = p.kind === 'orange' ? p.vx / p.r : p.vr * 0.4;
          if (Math.abs(p.vy) < 0.4) { p.vy = 0; if (p.kind === 'item') p.vr = 0; }
        }
      }
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(c: Ctx) {
    for (const p of this.list) {
      const k = Math.min(1, p.life / p.max / 0.4);
      c.save();
      c.translate(p.x, p.y);
      if (p.kind === 'dust') {
        c.globalAlpha = k * 0.8;
        ellipse(c, 0, 0, p.r * (2 - p.life / p.max), p.r * (2 - p.life / p.max));
        c.fillStyle = '#fff3dc';
        c.fill();
      } else if (p.kind === 'splat') {
        ellipse(c, 0, 0, 0.13, 0.045); inked(c, '#fff', 0.018);
        ellipse(c, 0.01, -0.012, 0.055, 0.03); c.fillStyle = '#ffb703'; c.fill();
      } else {
        c.rotate(p.rot);
        if (p.kind === 'item') drawItemIcon(c, p.item!);
        else if (p.kind === 'orange') { ellipse(c, 0, 0, p.r, p.r); inked(c, '#ff8c1a', 0.024); c.fillStyle = '#2f8f4e'; c.fillRect(-0.02, -p.r, 0.04, 0.03); }
        else if (p.kind === 'egg') { ellipse(c, 0, 0, p.r * 0.8, p.r); inked(c, p.color, 0.02); }
        else if (p.kind === 'shard') { c.beginPath(); c.moveTo(-p.r, p.r * 0.7); c.lineTo(p.r, p.r * 0.4); c.lineTo(0, -p.r); c.closePath(); inked(c, p.color, 0.02); }
        else if (p.kind === 'confetti') { c.globalAlpha = k; c.fillStyle = p.color; c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r * Math.abs(Math.cos(p.rot * 2)) + 0.01); }
        else {
          c.beginPath();
          for (let i = 0; i < 10; i++) { const r = p.r * (i % 2 ? 0.45 : 1) * k; const a = (i * Math.PI) / 5; c.lineTo(Math.sin(a) * r, Math.cos(a) * r); }
          c.closePath();
          c.strokeStyle = INK;
          inked(c, p.color, 0.02);
        }
      }
      c.restore();
    }
  }
}
