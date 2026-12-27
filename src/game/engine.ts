import { drawSprite } from '../assets/loader';
import type { SpriteName } from '../assets/manifest';
import { buildLevel, PHYS, WORLD_W, type Level, type RoundNo } from './level';

export interface Input { left: boolean; right: boolean; jump: boolean }
export type Mode = 'play' | 'idle' | 'frozen';

interface Events {
  onJump(): void;
  /** The moment the item is touched (sound + flash) */
  onGrab(): void;
  /** After the sparkle burst */
  onCollected(): void;
  onReach(): void;
  onReached(): void;
}

interface Particle { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; sprite: SpriteName | null }

export interface Options {
  round: RoundNo;
  itemTaken: boolean;
  spawn: 'start' | 'item' | 'top';
  nameTag: string;
  heroTag: string;
  hint: string;
  reducedMotion: boolean;
  events: Events;
}

const STEP = 1 / 120;
const HALF = 6; // half of the heroine's foot width

export class Game {
  readonly input: Input = { left: false, right: false, jump: false };
  mode: Mode = 'play';
  level!: Level;
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  /** -2 airborne, -1 ground, otherwise platform index */
  support = -1;
  itemTaken: boolean;

  private dir: 1 | -1 = 1;
  private coyote = 0;
  private buffer = 0;
  private jumpQueued = false;
  private rising = false;
  private time = 0;
  private acc = 0;
  private last = 0;
  private raf = 0;
  private scene: { kind: 'grab' | 'reach'; t: number; swapped: boolean } | null = null;
  private look: number;
  private reached = false;
  private parts: Particle[] = [];
  private ctx: CanvasRenderingContext2D;
  private k = 1;
  private cssK = 1;
  private hintT = 0;
  private squash = 0;

  constructor(private canvas: HTMLCanvasElement, private o: Options) {
    this.ctx = canvas.getContext('2d')!;
    this.itemTaken = o.itemTaken;
    this.look = o.round - 1 + (o.itemTaken ? 1 : 0);
    this.reached = o.spawn === 'top';
  }

  /** width/height/ground are CSS pixels of the stage. */
  resize(width: number, height: number, ground: number) {
    if (width < 10 || height < 10) return;
    const first = !this.level;
    this.cssK = width / WORLD_W;
    this.k = Math.max(1, Math.min(4, Math.round(this.cssK * (window.devicePixelRatio || 1))));
    const h = Math.ceil(height / this.cssK);
    const groundY = Math.round(ground / this.cssK);
    const oldGround = this.level?.groundY ?? groundY;
    this.level = buildLevel(this.o.round, h, groundY);
    this.canvas.width = WORLD_W * this.k;
    this.canvas.height = h * this.k;
    this.canvas.style.height = `${h * this.cssK}px`;
    if (first) this.spawn();
    else if (this.support === -2) this.y = Math.min(groundY, this.y + groundY - oldGround);
    else this.y = this.floorY(this.support);
    this.draw();
  }

  private floorY = (s: number) => (s >= 0 ? this.level.platforms[s].y : this.level.groundY);

  private spawn() {
    const l = this.level;
    this.dir = l.startDir;
    this.support = this.o.spawn === 'start' ? -1 : this.o.spawn === 'item' ? l.item.on : 2;
    this.x = this.support < 0 ? l.startX : this.o.spawn === 'top' ? l.boyfriend!.x - 18 : l.item.x;
    this.y = this.floorY(this.support);
  }

  start() {
    this.last = performance.now();
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      if (this.mode === 'frozen' || !this.level) return;
      this.time += dt;
      this.acc += dt;
      while (this.acc >= STEP) {
        this.acc -= STEP;
        this.step(STEP);
      }
      this.draw();
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() { cancelAnimationFrame(this.raf); }
  /** Latched, so a tap shorter than one frame still jumps. */
  pressJump() { this.input.jump = this.jumpQueued = true; }
  releaseJump() { this.input.jump = false; }
  clearInput() { this.input.left = this.input.right = this.input.jump = false; }

  private step(dt: number) {
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
    if (this.parts.length && this.parts[0].life <= 0) this.parts = this.parts.filter((p) => p.life > 0);
    this.hintT = Math.max(0, this.hintT - dt);
    this.squash = Math.max(0, this.squash - dt);
    this.runScene(dt);

    const control = this.mode === 'play' && !this.scene;
    const { left, right, jump } = this.input;
    const want = control ? (right ? 1 : 0) - (left ? 1 : 0) : 0;
    const accel = (this.support === -2 ? PHYS.accelAir : PHYS.accelGround) * dt;
    const target = want * PHYS.speed;
    this.vx += Math.max(-accel, Math.min(accel, target - this.vx));
    if (want) this.dir = want as 1 | -1;

    this.buffer = control && this.jumpQueued ? PHYS.buffer : Math.max(0, this.buffer - dt);
    this.jumpQueued = false;
    this.coyote = this.support !== -2 ? PHYS.coyote : Math.max(0, this.coyote - dt);
    if (control && this.buffer > 0 && this.coyote > 0) {
      this.vy = -PHYS.jumpV;
      this.support = -2;
      this.buffer = this.coyote = 0;
      this.rising = true;
      this.dust();
      this.o.events.onJump();
    }

    if (this.rising && (!jump || this.vy >= 0)) this.rising = false;
    const g = PHYS.gravity * (this.vy < 0 && !this.rising ? PHYS.releaseGravity : 1);
    this.vy = Math.min(PHYS.maxFall, this.vy + g * dt);

    this.x += this.vx * dt;
    if (this.x < 13 || this.x > WORLD_W - 13) { this.x = Math.max(13, Math.min(WORLD_W - 13, this.x)); this.vx = 0; }

    // One-way platforms: only land when the feet cross the top edge while falling.
    const prev = this.y;
    const fall = this.vy;
    this.y += this.vy * dt;
    const was = this.support;
    this.support = -2;
    if (this.vy >= 0) {
      this.level.platforms.forEach((p, i) => {
        if (prev <= p.y + 0.01 && this.y >= p.y && this.x + HALF > p.x && this.x - HALF < p.x + p.w) this.support = i;
      });
      if (this.support === -2 && this.y >= this.level.groundY) this.support = -1;
      if (this.support !== -2) {
        this.y = this.floorY(this.support);
        this.vy = 0;
        if (was === -2 && fall > 120) { this.squash = 0.09; this.dust(); }
      }
    }
    if (control) this.touch();
  }

  private touch() {
    const { item, boyfriend } = this.level;
    if (!this.itemTaken && Math.abs(this.x - item.x) < 15 && item.y > this.y - 42 && item.y < this.y + 8) {
      this.itemTaken = true;
      this.scene = { kind: 'grab', t: 0, swapped: false };
      this.vx *= 0.3;
      this.burst(this.x, this.y - 20, 26);
      this.o.events.onGrab();
      return;
    }
    if (boyfriend && !this.reached && Math.abs(this.x - boyfriend.x) < 19 && Math.abs(this.y - boyfriend.y) < 14) {
      if (!this.itemTaken) { this.hintT = 1.6; return; }
      this.reached = true;
      this.scene = { kind: 'reach', t: 0, swapped: false };
      this.vx = 0;
      this.burst((this.x + boyfriend.x) / 2, this.y - 26, 22, true);
      this.o.events.onReach();
    }
  }

  private runScene(dt: number) {
    const s = this.scene;
    if (!s) return;
    s.t += dt;
    if (s.kind === 'grab') {
      if (!s.swapped && s.t > 0.22) { s.swapped = true; this.look++; }
      if (s.t > 1.25 && this.support !== -2) { this.scene = null; this.o.events.onCollected(); }
    } else {
      // Step to his side so the couple stands together instead of overlapping.
      const gap = this.level.boyfriend!.x - 18 - this.x;
      this.x += Math.max(-60 * dt, Math.min(60 * dt, gap));
      this.dir = 1;
    }
    if (s.kind === 'reach' && s.t > 1.4 && this.support !== -2) { this.scene = null; this.o.events.onReached(); }
  }

  private burst(x: number, y: number, n: number, hearts = false) {
    if (this.o.reducedMotion) n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + Math.random() * 0.3;
      const v = 26 + Math.random() * 62;
      const max = 0.6 + Math.random() * 0.7;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 12, g: 40, life: max, max, sprite: hearts && i % 2 ? 'heart' : i % 3 ? 'sparkle' : 'petal' });
    }
  }

  private dust() {
    for (let i = 0; i < 4; i++) this.parts.push({ x: this.x + (i - 1.5) * 4, y: this.y - 1, vx: (i - 1.5) * 13, vy: -10, g: 20, life: 0.28, max: 0.28, sprite: null });
  }

  /* ------------------------------------------------------------- drawing */

  private at(sprite: SpriteName, frame: number, x: number, y: number) {
    // Snap to device pixels so sprites stay crisp yet move smoothly.
    drawSprite(this.ctx, sprite, frame, Math.round(x * this.k) / this.k, Math.round(y * this.k) / this.k);
  }

  draw() {
    const { ctx: c, k, level: l, time: t } = this;
    if (!l) return;
    c.setTransform(k, 0, 0, k, 0, 0);
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, WORLD_W, l.height);

    for (let x = 0; x < WORLD_W; x += 16) drawSprite(c, 'ground', 0, x, l.groundY - 3);
    for (let y = l.groundY + 13; y < l.height; y += 16) for (let x = 0; x < WORLD_W; x += 16) drawSprite(c, 'ground', 1, x, y);

    l.platforms.forEach((p, i) => {
      for (let x = 0; x < p.w; x += 16) drawSprite(c, 'platform', x === 0 ? 0 : x === p.w - 16 ? 2 : 1, p.x + x, p.y);
      const cx = p.x + p.w / 2;
      c.fillStyle = '#8A3A64'; c.fillRect(cx - 6, p.y + 9, 12, 12);
      c.fillStyle = '#FDEAF3'; c.fillRect(cx - 5, p.y + 10, 10, 10);
      this.text(String(i + 1), cx + 0.5, p.y + 15.5, 8, '#D9558F');
    });

    const bob = this.o.reducedMotion ? 0 : Math.sin(t * 3) * 2;
    if (!this.itemTaken) {
      const { x, y, sprite } = l.item;
      c.globalCompositeOperation = 'lighter';
      for (const [r, a] of [[17, 0.12], [13, 0.16], [9, 0.22]]) {
        c.fillStyle = `rgba(255,190,220,${a})`;
        c.beginPath(); c.arc(x, y + bob, r + Math.sin(t * 4), 0, 7); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
      this.at(sprite, Math.floor(t * 6), x - 8, y - 8 + bob);
    }

    if (l.boyfriend) {
      const { x, y } = l.boyfriend;
      this.shadow(x, y);
      c.save();
      c.translate(x, y - 39);
      c.scale(-1, 1);
      drawSprite(c, 'boyfriend', t % 3 > 2.8 ? 1 : 0, -16, 0);
      c.restore();
      const names = this.together() ? `${this.o.heroTag} ♥ ${this.o.nameTag}` : this.o.nameTag;
      this.tag(this.hintT > 0 ? this.o.hint : names, x, y - 49);
      this.at('heart', Math.floor(t * 2), x - 8, y - 73 + bob);
    }

    this.hero(t);

    for (const p of this.parts) {
      if (p.sprite) { c.globalAlpha = Math.min(1, (p.life / p.max) * 2); this.at(p.sprite, Math.floor((p.max - p.life) * 9), p.x - 4, p.y - 4); }
      else { c.globalAlpha = p.life / p.max; c.fillStyle = '#FDEAF3'; c.fillRect(p.x, p.y, 2, 2); }
    }
    c.globalAlpha = 1;
  }

  private hero(t: number) {
    const c = this.ctx;
    const air = this.support === -2;
    const frame = air ? (this.vy < 0 ? 6 : 7) : Math.abs(this.vx) > 12 ? 2 + (Math.floor(t * 10) % 4) : Math.floor(t * 2) % 2;
    if (!air) this.shadow(this.x, this.y);
    c.save();
    c.translate(Math.round(this.x * this.k) / this.k, Math.round(this.y * this.k) / this.k + 1);
    const sq = this.squash > 0 ? 0.92 : 1;
    c.scale(this.dir / sq, sq);
    drawSprite(c, `heroine${Math.min(3, this.look)}` as SpriteName, frame, -16, -40);
    c.restore();
    if (!this.together()) this.tag(this.o.heroTag, this.x, this.y - 49);
  }

  /** Close enough that two name tags would overlap, so they share one. */
  private together() {
    const b = this.level?.boyfriend;
    return !!b && Math.abs(b.x - this.x) < 50 && Math.abs(b.y - this.y) < 14;
  }

  private shadow(x: number, y: number) {
    this.ctx.fillStyle = 'rgba(51,32,47,.28)';
    this.ctx.fillRect(x - 9, y, 18, 1);
  }

  private text(s: string, x: number, y: number, size: number, color: string) {
    const c = this.ctx;
    c.font = `${size}px 'Press Start 2P'`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(s, x, y);
  }

  private tag(s: string, x: number, y: number) {
    const img = this.tagImage(s);
    const w = img.width / this.k;
    const cx = Math.max(w / 2 + 2, Math.min(WORLD_W - w / 2 - 2, x));
    const px = (v: number) => Math.round(v * this.k) / this.k;
    this.ctx.drawImage(img, px(Math.round(cx - w / 2)), px(y - 5), w, img.height / this.k);
  }

  /** Text is slow to draw every frame, so each tag is painted once per screen scale. */
  private tags = new Map<string, HTMLCanvasElement>();
  private tagImage(s: string) {
    const key = `${this.k}|${s}`;
    let img = this.tags.get(key);
    if (!img) {
      img = document.createElement('canvas');
      const c = img.getContext('2d')!;
      const font = "5px 'Press Start 2P'";
      c.font = font;
      const w = Math.min(WORLD_W - 4, Math.ceil(c.measureText(s).width) + 8);
      img.width = Math.ceil(w * this.k);
      img.height = Math.ceil(11 * this.k);
      c.scale(this.k, this.k);
      c.fillStyle = '#8A3A64'; c.fillRect(0, 0, w, 11);
      c.fillStyle = '#FDEAF3'; c.fillRect(1, 1, w - 2, 9);
      c.font = font;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#8A3A64';
      c.fillText(s, w / 2, 5.8);
      this.tags.set(key, img);
    }
    return img;
  }
}
