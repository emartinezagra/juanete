import { AnimationController } from './AnimationController.ts';
import { AudioManager } from './AudioManager.ts';
import { ITEMS, type ItemKind } from './CarriedItems.ts';
import { ChallengeManager, cleanName, mergeRanking, type Entry } from './ChallengeManager.ts';
import { ellipse, type Ctx } from './draw.ts';
import { drawPigeon } from './hazardArt.ts';
import { InputController } from './InputController.ts';
import { JuaneteCharacter } from './JuaneteCharacter.ts';
import type { ObstacleKind } from './ObstacleManager.ts';
import { OnlineManager } from './OnlineManager.ts';
import { Particles } from './Particles.ts';
import * as say from './phrases.ts';
import { PHYS } from './PhysicsController.ts';
import { obstacleLabel, Scenery, type Marker } from './Scenery.ts';
import { safeStorage, ScoreManager } from './ScoreManager.ts';
import { SCENES, stageIndex, stageLength, stageStart } from './StageManager.ts';
import { UIController, type ResultView } from './UIController.ts';
import { clamp, damp, type Dir } from './utils.ts';
import { STEP, World, type WorldEvent } from './World.ts';

declare const __SITE_URL__: string;
type State = 'menu' | 'playing' | 'falling' | 'over' | 'paused';
const pick = <T>(a: readonly T[]) => a[(Math.random() * a.length) | 0];

/** Bucle principal: une simulación, dibujo, sonido e interfaz. */
export class GameEngine {
  state: State = 'menu';
  world: World;
  readonly score: ScoreManager;
  readonly challenge: ChallengeManager;
  private ui = new UIController();
  private audio: AudioManager;
  private input: InputController;
  private scenery = new Scenery();
  private hero = new JuaneteCharacter();
  private anim = new AnimationController();
  private fx = new Particles();
  private ctx: Ctx;
  private dpr = 1;
  private quality = 1;
  private acc = 0;
  private last = 0;
  private now = 0;
  private fellAt = 0;
  private overAt = 0;
  private slowFrames = 0;
  private nextTalk = 0;
  private wasDanger = 0;
  private stage = 0;
  private lastItem: ItemKind | null = null;
  private seenObstacles: Partial<Record<ObstacleKind, number>> = {};
  private markers: Marker[] = [];
  private passed = new Set<Marker>();
  private showResult: (publish: boolean) => void = () => {};
  private panelTop = 0;
  private online: OnlineManager;
  private lastMeters = 0;
  private back: 'start' | 'over' = 'start';
  private everyone: Promise<Entry[] | null> | null = null;
  /** Frase que espera a que se vaya el cartel, para no taparse. */
  private pendingTalk = '';
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Solo para pruebas: piloto automático. */
  autopilot: ((w: World) => Dir) | null = null;

  constructor() {
    const store = safeStorage();
    this.score = new ScoreManager(store);
    this.audio = new AudioManager(store);
    this.challenge = new ChallengeManager(location.href, __SITE_URL__);
    this.online = new OnlineManager(!this.challenge.privateLink && location.protocol === 'https:' && !new URLSearchParams(location.search).has('debug'));
    this.online.visit(this.challenge.target !== null);
    this.score.friends(this.challenge.group);
    void this.syncPlayer();
    this.ctx = this.ui.canvas.getContext('2d', { alpha: false })!;
    this.input = new InputController(this.ui.touch);
    this.input.onChange = (d) => { this.ui.pressed(d); if (d) void this.audio.unlock(); };
    // iOS solo da permiso de audio al levantar el dedo; se intenta en cada toque por si algo lo cortó.
    for (const t of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(t, () => { if (this.audio.used) void this.audio.unlock(); }, { capture: true, passive: true });
    this.input.onAction = () => this.action();
    this.world = this.newWorld();
    this.ui.setChallenge(this.challenge.target, this.challenge.from, this.challenge.holder);
    this.ui.setPrivateLink(this.challenge.privateLink);
    this.ui.setBest(this.score.best);
    this.ui.setMuted(!this.audio.enabled);
    this.ui.on({
      start: () => this.start(),
      retry: () => this.start(),
      resume: () => this.resume(),
      mute: () => this.ui.setMuted(!this.audio.toggle()),
      share: () => this.online.shared(),
      rank: () => { this.back = this.state === 'over' ? 'over' : 'start'; this.everyone = null; this.ui.worldTab(false); this.ui.screen('rank'); void this.showRanking(true); },
      player: (v) => {
        this.score.setName(v);
        this.ui.setBest(this.score.best);
        this.everyone = null;
        void this.showRanking(true);
      },
      closeRank: () => this.ui.screen(this.back),
      tab: (world) => void this.showRanking(world),
      name: (v) => {
        if (v !== null) this.score.setName(v, this.lastMeters);
        this.ui.setBest(this.score.best);
        this.showResult(v !== null);
      },
    });
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.pause(); this.audio.suspend(); } else if (this.state !== 'paused') this.audio.unlock();
    });
    window.addEventListener('blur', () => this.pause());
    this.resize();
    // Las fachadas llevan rótulos: se repintan cuando llega la tipografía.
    document.fonts?.load('40px "Bowlby One"').then(() => this.scenery.buildSprites(this.dpr, true)).catch(() => {});
    this.scenery.follow(this.world, 0.016, true);
    this.ui.screen('start');
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }

  start() {
    if (this.state === 'playing' || this.state === 'falling') return;
    this.online.start();
    void this.audio.unlock().then(() => this.audio.start());
    this.audio.setMusic(true);
    this.input.reset();
    this.world = this.newWorld();
    this.anim = new AnimationController();
    this.fx.clear();
    this.acc = 0;
    this.stage = 0;
    this.ui.stage(0, SCENES.street.short, stageLength(0));
    this.lastItem = null;
    this.wasDanger = 0;
    this.pendingTalk = '';
    this.seenObstacles = {};
    this.passed.clear();
    this.markers = [];
    const { target } = this.challenge;
    if (this.score.best >= 5 && this.score.best !== target) this.markers.push({ x: this.score.best, label: 'TU RÉCORD', color: '#3f6fd8' });
    if (target) this.markers.push({ x: target, label: this.challenge.holder ? `¡A POR ${this.challenge.holder.toUpperCase()}!` : 'EL RETO', color: '#d62839' });
    this.scenery.follow(this.world, 0.016, true);
    this.ui.hideToast();
    this.ui.meters(0, target);
    this.state = 'playing';
    this.ui.screen('play');
    this.nextTalk = this.now + 6;
    this.ui.say(pick(say.START), this.now, 2.6);
  }

  private action() {
    if (this.ui.current === 'record') return;
    if (this.ui.current === 'rank') { this.ui.screen(this.back); return; }
    if (this.state === 'menu') this.start();
    else if (this.state === 'paused') this.resume();
    else if (this.state === 'over' && this.now - this.overAt > 0.45) this.start();
  }

  private pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.input.reset();
    this.audio.wobble(0);
    this.audio.setMusic(false);
    this.ui.screen('pause');
  }
  private resume() {
    if (this.state !== 'paused') return;
    this.audio.unlock();
    this.audio.setMusic(true);
    this.state = 'playing';
    this.ui.screen('play');
  }

  /** Enlace de WhatsApp al día con la última marca y el nombre escrito. */
  private refreshShare() {
    const input = { meters: this.lastMeters, itemShare: this.lastItem ? ITEMS[this.lastItem].share : null, name: this.score.name };
    this.ui.setShare(this.challenge.whatsappLink(input));
  }

  private async sendScore() {
    const name = cleanName(this.score.name);
    if (this.state !== 'over' || !name) return; // sin nombre no se publica nada
    const run = this.world;
    const rank = await this.online.score(name, this.lastMeters);
    if (!rank) void this.syncPlayer(); // sin conexión al empezar: se reintenta por la otra vía
    if (rank && this.world === run && this.state === 'over') this.ui.worldRank(rank);
  }

  /** Pone al día la marca del jugador actual con la de sus otros móviles. */
  private async syncPlayer() {
    const { name, best } = this.score;
    const merged = await this.online.sync(name, best);
    if (this.score.name !== name) return;
    this.score.adopt(merged);
    this.ui.setBest(this.score.best);
  }

  /** all = todos los jugadores (servidor); si no, solo los de este móvil. */
  private async showRanking(all: boolean) {
    const me = this.score.name;
    const local = () => mergeRanking(this.score.friends(), !me && this.score.best ? [{ name: 'Tú', meters: this.score.best }] : []);
    const opts = { me: me || 'Tú', world: all };
    this.ui.setPlayer(me);
    if (!all) { this.ui.ranking(local(), { ...opts, empty: 'Todavía no hay marcas. ¡A caerse!', note: 'Quienes han jugado en este móvil y los que te han retado.' }); return; }
    this.ui.ranking([], { ...opts, empty: 'Preguntando al traumatólogo...', note: '' });
    this.everyone ??= this.syncPlayer().then(() => this.online.top());
    const asked = this.everyone;
    const list = await asked;
    if (this.ui.current !== 'rank' || this.everyone !== asked) return;
    this.ui.worldTab(list !== null);
    if (list) this.ui.ranking(list, { ...opts, empty: 'Nadie todavía. ¡Estrénalo tú!', note: me ? '' : 'Pon tu nombre para salir aquí.' });
    else this.ui.ranking(local(), { me: me || 'Tú', world: false, empty: 'Todavía no hay marcas. ¡A caerse!', note: 'El ranking de todos no está disponible ahora. Estas son las marcas de este móvil.' });
  }

  private newWorld() { return new World((Math.random() * 2 ** 32) >>> 0); }

  private resize() {
    const r = this.ui.canvas.parentElement!.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1) * this.quality);
    this.ui.canvas.width = Math.round(r.width * this.dpr);
    this.ui.canvas.height = Math.round(r.height * this.dpr);
    this.scenery.resize(r.width, r.height);
    this.scenery.buildSprites(this.dpr);
  }

  private frame = (t: number) => {
    requestAnimationFrame(this.frame);
    const raw = (t - this.last) / 1000;
    this.last = t;
    const dt = clamp(raw, 0, 0.05); // tras un tirón, mejor cámara lenta que caída injusta
    if (this.state === 'paused') { this.render(0); return; }
    this.now += dt;
    this.watchPerformance(raw);

    this.acc += dt;
    while (this.acc >= STEP) {
      this.acc -= STEP;
      for (const e of this.world.step(this.currentDir())) this.handle(e);
    }
    this.fx.update(dt);
    this.scenery.follow(this.world, dt);
    if (this.state === 'playing') this.updatePlay();
    if (this.state === 'menu' && this.world.physics.settled) { this.world = this.newWorld(); this.anim = new AnimationController(); this.scenery.follow(this.world, dt, true); }
    if (this.state === 'falling' && this.now - this.fellAt > 1.35) this.finish();
    this.render(dt);
  };

  private currentDir(): Dir {
    if (this.state === 'playing') return this.autopilot ? this.autopilot(this.world) : this.input.dir;
    if (this.state !== 'menu') return 0;
    // En la portada Juanete se apaña solo, a duras penas.
    const p = this.world.physics;
    const e = p.theta + p.omega * 0.45 + Math.sin(this.world.time * 1.3) * 0.2;
    return Math.abs(e) < 0.13 ? 0 : e > 0 ? -1 : 1;
  }

  private watchPerformance(raw: number) {
    this.slowFrames = raw > 0.024 && raw < 0.2 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > 60 && this.quality > 0.55) {
      this.slowFrames = 0;
      this.quality -= 0.2;
      this.resize();
    }
  }

  private handle(e: WorldEvent) {
    const p = this.world.physics;
    const gy = -this.world.terrain.height(p.x);
    const quiet = this.state === 'menu';
    switch (e.type) {
      case 'step':
        this.anim.footfall();
        if (!quiet) this.audio.step(e.foot);
        break;
      case 'hop':
        this.fx.dust(p.x, gy, 3);
        if (!quiet) this.audio.hop();
        break;
      case 'trip': {
        this.anim.hurt(this.world.time);
        this.fx.dust(e.obstacle.x, gy, 5);
        if (quiet) break;
        this.shake(5);
        if (e.obstacle.kind === 'banana') this.audio.slip(); else this.audio.trip();
        navigator.vibrate?.(25);
        const k = e.obstacle.kind;
        this.seenObstacles[k] = (this.seenObstacles[k] ?? 0) + 1;
        this.scare(e.obstacle.scene === 'street' ? say.TRIP[k] : say.SCENE_TRIP[e.obstacle.scene][k]);
        break;
      }
      case 'warn': {
        if (quiet) break;
        const k = e.hazard.kind;
        if (k === 'drop') this.audio.whistleDown(); else if (k === 'pigeon') this.audio.flap(); else if (k === 'gust') this.audio.wind();
        break;
      }
      case 'hit': {
        const h = e.hazard;
        const y = gy - (h.kind === 'ball' ? 1.05 : 1.85);
        const x = p.x + Math.sin(p.theta) * (h.kind === 'ball' ? 1 : 1.6);
        if (h.kind === 'drop' || h.kind === 'ball') { this.anim.hurt(this.world.time); this.fx.stars(x, y, 6); }
        if (quiet) break;
        if (h.kind === 'drop') { this.audio.bonk(); this.shake(8); } else if (h.kind === 'ball') { this.audio.boing(); this.shake(6); }
        if (h.kind !== 'gust') navigator.vibrate?.(35);
        this.scare(say.HIT[say.hazardKey(h)]);
        break;
      }
      case 'miss': {
        const y = -this.world.terrain.height(e.hazard.x);
        this.fx.dust(e.hazard.x, y, 9);
        this.fx.shards(e.hazard.x, y - 0.1, y + 0.1, e.hazard.skin);
        if (quiet) break;
        this.audio.smash();
        this.talk(pick(say.MISS), 1.6, true);
        break;
      }
      case 'pickup':
        if (quiet) break;
        this.lastItem = e.item.kind;
        this.audio.item();
        this.ui.announce(e.item.spec.title, e.item.spec.sub, 2100, 'item');
        this.talk(pick(say.ITEM[e.item.kind]), 2.3, true);
        break;
      case 'drop':
        this.fx.handOff(e.kind, p.x, gy - 1.1);
        if (!quiet) this.anim.cheer(this.world.time);
        break;
      case 'fall':
        if (quiet) break;
        this.state = 'falling';
        this.fellAt = this.now;
        this.ui.hideToast();
        this.ui.suggest(0);
        this.audio.setMusic(false);
        this.ui.say('¡¡AAAAAY!!', this.now, 1.1);
        this.audio.wobble(0);
        this.audio.fall();
        if (this.world.items.current) {
          this.fx.spill(this.world.items.current.kind, p.x + Math.sin(p.theta) * 0.8, gy - 0.9, e.dir, gy + 0.12);
          this.world.items.current = null;
        }
        break;
      case 'impact':
        this.fx.dust(p.x + Math.sin(p.theta) * 1.1, gy, Math.round(4 + e.force * 10));
        if (quiet) break;
        this.shake(14 * e.force);
        this.audio.impact(e.force);
        if (e.force > 0.5) { this.fx.stars(p.x + Math.sin(p.theta) * 1.3, gy - 0.4, 7); navigator.vibrate?.([60, 40, 30]); }
        break;
    }
  }

  private shake(n: number) { if (!this.calm) this.scenery.shake = Math.max(this.scenery.shake, n); }

  private talk(s: string, secs: number, force = false) {
    if (!force && this.now < this.nextTalk) return;
    if (this.ui.toastOn) { if (force) this.pendingTalk = s; return; }
    this.nextTalk = this.now + secs + 2.5;
    this.ui.say(s, this.now, secs);
  }

  /** Reacción a un golpe: a veces una frase y a menudo un grito tonto. */
  private scare(lines: string[]) {
    if (this.state !== 'playing') return;
    const s = pick(Math.random() < 0.5 ? say.SHOUTS : lines);
    this.nextTalk = this.now + 2.6;
    if (!this.ui.toastOn) this.ui.say(s, this.now, 1.2 + s.length * 0.03);
  }

  private updatePlay() {
    if (this.pendingTalk && !this.ui.toastOn) { const s = this.pendingTalk; this.pendingTalk = ''; this.talk(s, 2, true); }
    const p = this.world.physics;
    const lean = Math.abs(p.theta);
    this.ui.meters(ScoreManager.meters(this.world.distance), this.challenge.target);
    this.ui.stageProgress((this.world.distance - stageStart(stageIndex(this.world.distance))) / stageLength(stageIndex(this.world.distance)));
    this.audio.wobble(clamp((lean - 0.35) / 0.5, 0, 1));
    this.audio.tension(clamp(p.x / 200 + lean * 0.5, 0, 1));

    // Peligro y salvada
    if (lean > 0.5) {
      if (!this.wasDanger && this.now > this.nextTalk) this.scare(say.DANGER);
      this.wasDanger = this.now;
    } else if (this.wasDanger && lean < 0.15) {
      if (this.now - this.wasDanger < 2.5) { this.anim.cheer(this.world.time); this.talk(pick(say.SAVED), 1.7); }
      this.wasDanger = 0;
    } else if (this.now > this.nextTalk + 1.5) { const s = pick(say.SCENE_IDLE[this.world.stages.at(this.stage)]); this.talk(s, 1.6 + s.length * 0.035); }

    // Ayuda visual en las primeras partidas: qué botón toca
    const learning = this.score.plays < 3 && p.x < 22;
    this.ui.suggest(learning && lean > 0.1 ? (p.theta > 0 ? -1 : 1) : 0);

    const i = stageIndex(this.world.distance);
    if (i > this.stage) {
      this.stage = i;
      const sc = SCENES[this.world.stages.at(i)];
      this.seenObstacles = {}; // en cada sitio se vuelven a presentar los obstáculos con su nombre
      this.ui.stage(i, sc.short, stageLength(i));
      this.ui.announce(sc.title, sc.sub, 2300, 'stage');
      this.audio.phase();
      this.anim.cheer(this.world.time);
      this.fx.confetti(p.x + 0.3, -this.world.terrain.height(p.x) - 2.2);
    }
    for (const m of this.markers) {
      // El reto se supera pasando al metro siguiente, igual que en la puntuación.
      if (this.passed.has(m) || p.x < m.x + 1) continue;
      this.passed.add(m);
      this.fx.confetti(p.x + 0.3, -this.world.terrain.height(p.x) - 2.2);
      this.audio.record();
      this.anim.cheer(this.world.time);
      const reto = m.x === this.challenge.target;
      this.ui.announce(reto ? '¡RETO SUPERADO!' : '¡RÉCORD PERSONAL!', reto ? 'Ahora, a restregárselo por WhatsApp' : 'Cada paso cuenta. Literalmente', 1900, 'win');
    }
  }

  private finish() {
    this.state = 'over';
    this.overAt = this.now;
    const meters = ScoreManager.meters(this.world.distance);
    const { isRecord } = this.score.submit(meters);
    this.ui.setBest(this.score.best);
    const w = this.world;
    this.lastMeters = meters;

    const view: ResultView = {
      parts: w.stages.breakdown(meters).map((q) => `${SCENES[q.scene].short.replace(/^\S+ /, '')} ${q.meters}`),
      meters, isRecord, best: this.score.best,
      comment: say.fallComment({
        meters, item: this.lastItem, rnd: Math.random(),
        hazard: w.lastHitAt > w.lastTripAt && w.lastHitAt > w.time - 1.35 - 2.5 ? w.lastHit : null,
        scene: w.stages.sceneAt(w.physics.x),
        trip: w.lastTrip && w.lastTripAt > w.time - 1.35 - 2 ? w.lastTrip.kind : null,
      }),
      outcome: this.challenge.outcome(meters),
      target: this.challenge.target,
    };
    this.showResult = (publish) => {
      this.overAt = this.now;
      this.refreshShare();
      this.ui.result(view);
      this.panelTop = this.ui.panelTop;
      if (publish) void this.sendScore();
    };
    if (isRecord) this.ui.askName(this.score.name, meters); else this.showResult(true);
    if (isRecord && meters >= 5) {
      this.fx.confetti(w.physics.x + 0.3, -w.terrain.height(w.physics.x) - 2.6);
      this.audio.record();
    } else this.audio.sadTrombone();
  }

  private render(dt: number) {
    const { ctx: c, scenery: s, world: w } = this;
    const ground = this.state === 'over' && this.ui.current !== 'record' ? Math.min(s.baseY, this.panelTop - s.ppm * 0.28) : s.baseY;
    s.groundY = this.state === 'over' ? damp(s.groundY, ground, 9, dt) : ground;
    const p = w.physics;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (s.shake > 0.3) c.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
    s.draw(c, w, this.markers, this.now);

    // En pausa dt = 0 y se conserva la última pose.
    const pose = dt > 0 || !this.anim.pose ? this.anim.update(Math.max(dt, 1e-4), w, this.ui.talking(this.now)) : this.anim.pose;
    s.at(c, w, p.x, 0.02, () => {
      ellipse(c, pose.hip.x * 0.7, 0.02, 0.42 - p.hopY * 0.5, 0.075);
      c.fillStyle = 'rgba(60,30,60,.28)';
      c.fill();
      this.hero.draw(c, pose, w.items.current, this.now);
      this.drawPigeonOn(c, w, pose.head);
      if (this.state === 'playing') this.drawIncoming(c, w);
    });
    s.drawHazard(c, w, this.now);
    if (this.state === 'playing') {
      const o = w.obstacles.next(p.x);
      if (o && o.x - p.x < 3.6) s.at(c, w, o.x, 0, () => obstacleLabel(c, o, this.now, (this.seenObstacles[o.kind] ?? 0) < 1 && w.hazards.current?.state !== 'warn', (s.W - s.sx(o.x)) / s.ppm));
    }
    // Partículas en coordenadas de mundo
    c.save();
    c.translate(s.sx(0), s.sy(w, p.x) + w.terrain.height(p.x) * s.ppm);
    c.scale(s.ppm, s.ppm);
    this.fx.draw(c);
    c.restore();

    if (this.state === 'playing' || this.state === 'falling' || this.state === 'paused') {
      s.drawGauge(c, p.theta, PHYS.fallAngle, s.H * 0.155 + 12);
      const k = s.ppm * (1 + w.terrain.depth(p.x) * 0.1);
      this.ui.moveBubble(s.sx(p.x) + (pose.head.x + 0.1) * k, s.sy(w, p.x) + (pose.head.y - (w.items.current?.kind === 'bottle' ? 0.78 : 0.42) - (w.hazards.current?.kind === 'pigeon' && w.hazards.current.state === 'active' ? 0.44 : 0)) * k, this.now, s.W);
    }
  }

  private drawPigeonOn(c: Ctx, w: World, head: { x: number; y: number }) {
    const h = w.hazards.current;
    if (h?.kind !== 'pigeon') return;
    const after = h.t - h.warn;
    const leaving = after - h.hold;
    let x = head.x + h.dir * 0.1;
    let y = head.y - 0.4 - (w.items.current?.kind === 'bottle' ? 0.38 : 0);
    if (after < 0) { x += after * 2.6 * h.dir; y += after * 1.5; }
    if (leaving > 0) { x += leaving * 3 * h.dir; y -= leaving * 3; }
    c.save();
    c.translate(x, y);
    c.scale(1.2 * h.dir, 1.2);
    drawPigeon(c, this.now, after < 0 || leaving > 0);
    c.restore();
  }

  /** El encargo nuevo cae del cielo hasta su sitio. */
  private drawIncoming(c: Ctx, w: World) {
    const it = w.items.current;
    if (!it || it.age > 0.45) return;
    const k = 1 - it.age / 0.45;
    ellipse(c, 0.1, -1.2, 0.9 * k + 0.2, 0.9 * k + 0.2);
    c.strokeStyle = `rgba(255,225,77,${k})`;
    c.lineWidth = 0.09;
    c.stroke();
  }
}
