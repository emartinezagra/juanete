import type { Entry, Outcome } from './ChallengeManager.ts';
import type { Dir } from './utils.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
export type Screen = 'start' | 'play' | 'over' | 'pause' | 'rank' | 'record' | 'who';

export interface ResultView {
  meters: number;
  comment: string;
  /** «calle 50», «bar 23»... */
  parts: string[];
  isRecord: boolean;
  best: number;
  outcome: Outcome;
  target: number | null;
}

/** Única clase que toca el DOM: pantallas, marcador, avisos y bocadillo. */
export class UIController {
  readonly canvas = $<HTMLCanvasElement>('game');
  readonly touch = $('touch');
  private app = $('app');
  private dist = $('dist');
  private bubble = $('bubble');
  private toast = $('toast');
  private left = $('btn-left');
  private right = $('btn-right');
  private goal = $('goal');
  private goalFill = $('goal-fill');
  private shownMeters = -1;
  private toastTimer = 0;
  toastOn = false;
  private bubbleUntil = 0;
  private count = 0;

  on(h: { start(): void; retry(): void; mute(): void; resume(): void; rank(): void; closeRank(): void; name(v: string | null): void; player(v: string): void; share(): void; needName(): boolean; who(v: string | null): void }) {
    $('btn-rank').addEventListener('click', h.rank);
    $('btn-rank-close').addEventListener('click', h.closeRank);
    // Sin nombre, antes de abrir WhatsApp se pregunta quién reta (una sola vez: después se recuerda).
    let asked = false;
    $('btn-share').addEventListener('click', (e) => {
      if (!asked && h.needName()) { e.preventDefault(); this.lock($('who-box')); this.screen('who'); return; }
      asked = false;
      h.share();
    });
    const send = (name: string | null) => {
      h.who(name);
      this.screen('over');
      asked = true;
      $('btn-share').click(); // dentro del mismo toque, para que el móvil deje abrir WhatsApp
    };
    $('who-box').addEventListener('submit', (e) => { e.preventDefault(); const n = $<HTMLInputElement>('who-name'); n.blur(); send(n.value); });
    $('btn-who-skip').addEventListener('click', () => send(null));
    $('record-box').addEventListener('submit', (e) => { e.preventDefault(); const n = $<HTMLInputElement>('name'); n.blur(); h.name(n.value); });
    $('rank-me').addEventListener('submit', (e) => { e.preventDefault(); const n = $<HTMLInputElement>('player'); n.blur(); if (n.value.trim()) h.player(n.value); });
    $('btn-name-skip').addEventListener('click', () => h.name(null));
    $('btn-start').addEventListener('click', h.start);
    $('btn-retry').addEventListener('click', h.retry);
    $('btn-resume').addEventListener('click', h.resume);
    $('btn-mute').addEventListener('click', (e) => { h.mute(); (e.currentTarget as HTMLElement).blur(); });
  }

  get current() { return this.app.dataset.screen as Screen; }
  setPlayer(name: string) { $<HTMLInputElement>('player').value = name; }
  /** Caja que sale solo al batir tu récord, antes de la pantalla final. */
  askName(current: string, meters: number) {
    $<HTMLInputElement>('name').value = current;
    $('record-m').textContent = `${meters} m`;
    this.lock($('record-box'));
    this.screen('record');
  }
  /** Quien venía aporreando los botones no debe pulsar nada sin querer. */
  private lock(el: HTMLElement) { el.classList.add('locked'); setTimeout(() => el.classList.remove('locked'), 450); }
  setShare(href: string) { $<HTMLAnchorElement>('btn-share').href = href; }

  /** Los nombres llegan de enlaces ajenos: siempre como texto, nunca como HTML. */
  ranking(list: Entry[], o: { me: string; empty: string; note: string }) {
    $('rank-note').textContent = o.note;
    const el = $('rank-list');
    el.textContent = '';
    const add = (tag: string, text: string, to: HTMLElement) => { const n = document.createElement(tag); n.textContent = text; to.append(n); };
    if (!list.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = o.empty; el.append(li); }
    list.forEach((e, i) => {
      const li = document.createElement('li');
      if (o.me && e.name.toLocaleLowerCase('es') === o.me.toLocaleLowerCase('es')) li.className = 'me';
      add('i', ['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`, li); add('span', e.name, li); add('b', `${e.meters} m`, li);
      el.append(li);
    });
    el.scrollTop = 0;
  }

  screen(s: Screen) {
    this.app.dataset.screen = s;
    if (s !== 'play') this.bubble.classList.remove('on');
  }

  setChallenge(target: number | null, from = '', holder = '') {
    if (from) {
      $('challenge-from').textContent = `¡${from} te reta a Juanete!`;
      $('challenge-who').textContent = 'Supera los';
      $('challenge-of').textContent = holder && holder !== from ? `de ${holder}` : '';
    }
    $('challenge').hidden = target === null;
    $('intro').hidden = target !== null;
    this.goal.hidden = target === null;
    if (target !== null) {
      $('challenge-m').textContent = `${target} ${target === 1 ? 'metro' : 'metros'}`;
      $('goal-label').textContent = `Reto: ${target} m`;
    }
  }

  /** Borde superior del panel de resultados, para que no tape a Juanete. */
  get panelTop() { return $('over-actions').offsetTop; }

  worldRank(n: number) { const b = $('over-badge'); b.textContent += ` · ${n}.º mundial`; }
  setPrivateLink(on: boolean) { $('over-local').hidden = !on; }

  setBest(best: number) { $('best').textContent = best ? `Récord ${best} m` : ''; }
  setMuted(muted: boolean) {
    const b = $('btn-mute');
    b.classList.toggle('off', muted);
    b.setAttribute('aria-pressed', String(!muted));
    b.setAttribute('aria-label', muted ? 'Activar sonido' : 'Quitar sonido');
  }

  meters(m: number, target: number | null) {
    if (m === this.shownMeters) return;
    this.shownMeters = m;
    this.dist.textContent = String(m);
    if (target) this.goalFill.style.transform = `scaleX(${Math.min(1, m / target)})`;
  }

  stage(i: number, name: string, length: number) { $('stage-end').textContent = `${length} m`; $('stage-label').textContent = `Nivel ${i + 1} · ${name}`; this.stageProgress(0); }
  /** 0..1 dentro del escenario actual. */
  stageProgress(k: number) {
    $('stage-fill').style.transform = `scaleX(${k.toFixed(3)})`;
    $('stage').classList.toggle('far', k > 0.45); // el nombre se aparta del pie
    $('stage-foot').style.left = `${(k * 100).toFixed(1)}%`;
  }

  pressed(d: Dir) {
    this.left.classList.toggle('down', d === -1);
    this.right.classList.toggle('down', d === 1);
  }
  /** Ilumina el botón que toca pulsar (solo mientras se aprende). */
  suggest(d: Dir) {
    this.left.classList.toggle('hint', d === -1);
    this.right.classList.toggle('hint', d === 1);
  }

  announce(title: string, sub: string, ms = 1900, kind = '') {
    $('toast-t').textContent = title;
    $('toast-s').textContent = sub;
    this.toast.className = '';
    void this.toast.offsetWidth; // reinicia la animación
    this.toast.className = `on ${kind}`;
    this.toastOn = true;
    this.bubble.classList.remove('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.hideToast(), ms);
  }
  hideToast() { clearTimeout(this.toastTimer); this.toast.className = ''; this.toastOn = false; }

  say(s: string, now: number, secs = 2.2) {
    this.bubble.textContent = s;
    this.bubble.classList.remove('on');
    void this.bubble.offsetWidth;
    this.bubble.classList.add('on');
    this.bubbleUntil = now + secs;
  }
  talking(now: number) { return now < this.bubbleUntil - 1; }
  moveBubble(x: number, y: number, now: number, W: number) {
    if (now > this.bubbleUntil) { this.bubble.classList.remove('on'); return; }
    const w = this.bubble.offsetWidth;
    const left = Math.max(8, Math.min(W - w - 8, x - w * 0.25));
    this.bubble.style.transform = `translate(${left.toFixed(1)}px, ${(y - this.bubble.offsetHeight).toFixed(1)}px)`;
    this.bubble.style.setProperty('--tail', `${Math.max(16, Math.min(w - 26, x - left)).toFixed(0)}px`);
  }

  result(r: ResultView) {
    const u = r.meters === 1 ? 'METRO' : 'METROS';
    $('over-unit').textContent = `¡${u}!`;
    $('over-comment').textContent = r.comment;
    const sum = $('over-sum');
    const extra = r.parts.length - 4;
    sum.hidden = r.parts.length < 2;
    sum.textContent = (extra > 0 ? `${extra} antes + ` : '') + r.parts.slice(-4).join(' + ') + ' m';
    const badge = $('over-badge');
    let b = r.isRecord ? '¡Nuevo récord personal!' : `Tu récord: ${r.best} m`;
    let cls = r.isRecord ? 'win' : '';
    if (r.target !== null) {
      const diff = Math.abs(r.target - r.meters);
      if (r.outcome === 'won') { b = `¡Reto superado! Le sacas ${diff} m`; cls = 'win'; }
      if (r.outcome === 'tied') { b = '¡Empate clavado! Hay que desempatar'; cls = 'win'; }
      if (r.outcome === 'lost') { b = `Te ${diff === 1 ? 'ha' : 'han'} faltado ${diff} m para el reto`; cls = 'lose'; }
    }
    badge.textContent = b;
    badge.className = cls;
    // Contador rápido: el número es el protagonista.
    const el = $('over-m');
    el.textContent = '0';
    el.classList.toggle('long', r.meters > 999);
    const id = ++this.count;
    const t0 = performance.now();
    const tick = (t: number) => {
      if (id !== this.count) return;
      const k = Math.min(1, Math.max(0, (t - t0) / 650));
      el.textContent = String(Math.round(r.meters * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    this.lock($('over-actions'));
    this.screen('over');
  }
}
