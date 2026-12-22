import type { Dir } from './utils.ts';

/** Pulgares y teclado. Si se pulsan los dos lados, manda el último. */
export class InputController {
  /** Orden de pulsación de las fuentes activas (dedos y teclas). */
  private held: { id: string; dir: 1 | -1 }[] = [];
  onChange: (dir: Dir) => void = () => {};
  onAction: () => void = () => {};

  constructor(area: HTMLElement) {
    const side = (e: PointerEvent): 1 | -1 => {
      const r = area.getBoundingClientRect();
      return e.clientX < r.left + r.width / 2 ? -1 : 1;
    };
    area.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      this.press(`p${e.pointerId}`, side(e));
    });
    const up = (e: PointerEvent) => this.release(`p${e.pointerId}`);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    // iOS: sin esto aparecen la lupa, la selección de texto o el rebote del scroll.
    for (const t of ['touchstart', 'touchmove']) area.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    area.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return; // escribiendo el nombre
      const d = keyDir(e.key);
      if (d) {
        e.preventDefault();
        if (!e.repeat) this.press(`k${e.code}`, d);
      } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !(e.target instanceof HTMLElement && e.target.closest('button,a'))) {
        e.preventDefault();
        this.onAction();
      }
    });
    window.addEventListener('keyup', (e) => this.release(`k${e.code}`));
    window.addEventListener('blur', () => this.reset());
  }

  get dir(): Dir { return this.held.length ? this.held[this.held.length - 1].dir : 0; }
  reset() { this.held = []; this.onChange(0); }

  private press(id: string, dir: 1 | -1) {
    this.held = this.held.filter((h) => h.id !== id);
    this.held.push({ id, dir });
    this.onChange(this.dir);
  }
  private release(id: string) {
    const n = this.held.length;
    this.held = this.held.filter((h) => h.id !== id);
    if (this.held.length !== n) this.onChange(this.dir);
  }
}

function keyDir(k: string): 1 | -1 | 0 {
  if (k === 'ArrowLeft' || k === 'a' || k === 'A') return -1;
  if (k === 'ArrowRight' || k === 'd' || k === 'D') return 1;
  return 0;
}
