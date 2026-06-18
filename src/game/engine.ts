import { sfx } from "./audio";

import { RJAB_RUN_FRAMES, DOG_FRAMES, BG_SCENES, TOOHEMI_JUMP_SRC } from "./preload";

import binImg from "@/assets/obstacle-bin.webp";
import scooterImg from "@/assets/obstacle-scooter.webp";
import watermelonImg from "@/assets/obstacle-watermelon.webp";
import sleepingCatImg from "@/assets/obstacle-sleeping-cat.webp";
import tagineImg from "@/assets/obstacle-tagine.webp";
import breadImg from "@/assets/obstacle-bread.webp";
import potholeImg from "@/assets/obstacle-pothole.webp";
import cartImg from "@/assets/obstacle-cart.webp";
import chickenImg from "@/assets/obstacle-chicken.webp";
import rugImg from "@/assets/obstacle-rug.webp";
import scooterPileImg from "@/assets/obstacle-scooterpile.webp";
import pigeonsImg from "@/assets/obstacle-pigeons.webp";
import minteaImg from "@/assets/obstacle-mintea.webp";
import shoeshineImg from "@/assets/obstacle-shoeshine.webp";
import catpileImg from "@/assets/obstacle-catpile.webp";
import olivesImg from "@/assets/obstacle-olives.webp";
import couscousImg from "@/assets/obstacle-couscous.webp";
import datesImg from "@/assets/obstacle-dates.webp";
import spicesImg from "@/assets/obstacle-spices.webp";
import coinImg from "@/assets/coin.webp";
import catImg from "@/assets/cat.webp";
import policeImg from "@/assets/police.webp";

const RJAB_FRAME_COUNT = RJAB_RUN_FRAMES.length;

// ---------- types ----------
export type GameEventKey = "water" | "wedding" | "cat" | "police" | null;

export type Difficulty = "chill" | "normal" | "hard";

export interface GameSettings {
  difficulty: Difficulty;
  sensitivity: number; // 0.6..1.6 multiplier for swipe distance threshold
  reducedFx: boolean;
  vibrate: boolean;
}

export interface GameCallbacks {
  onScore: (score: number, coins: number, hearts: number) => void;
  onEvent: (e: Exclude<GameEventKey, null>) => void;
  onGameOver: (score: number, coins: number) => void;
  getSkinFilter: () => string;
  getSettings: () => GameSettings;
}

export const MAX_HEARTS = 2;

interface Obstacle {
  x: number; y: number; w: number; h: number;
  img: HTMLImageElement;
}
interface Coin { x: number; y: number; collected: boolean; pulse: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; }
interface FloatText { x: number; y: number; vy: number; life: number; text: string; color: string; }

// ---------- constants ----------
const GROUND_RATIO = 0.66; // road sits higher while keeping the mobile view zoomed out
const PLAYER_W = 88;
const PLAYER_H = 106;
const PLAYER_X = 130;
const GRAVITY = 2600;
const JUMP_VEL = -1320;        // taller jump
const JUMP_CUT = -460;         // variable jump cap when released
const COYOTE_TIME = 0.12;
const JUMP_BUFFER = 0.16;
// --- Dog (Subway-Surfers style cameo) ---
// Dog is off-screen by default. It only enters at run start and after every hit,
// dashes in for a short bark, then drifts back off the left edge.
const DOG_ENTER_X    = -20;    // peeks in from the left while visible
const DOG_OFFSCREEN_X = -160;  // resting X (hidden)
const DOG_VISIBLE_TIME = 2.2;  // seconds the dog stays close after appearing
// foot inset legacy
const PLAYER_FOOT_INSET = 14;
const DOG_FOOT_INSET = 10;

// difficulty tuning
const DIFFICULTY_TUNING: Record<Difficulty, { startSpeed: number; maxSpeed: number; spawnMul: number; gapDecay: number }> = {
  chill: { startSpeed: 460, maxSpeed: 900, spawnMul: 1.25, gapDecay: 50 },
  normal: { startSpeed: 540, maxSpeed: 1100, spawnMul: 1.0, gapDecay: 70 },
  hard: { startSpeed: 640, maxSpeed: 1300, spawnMul: 0.8, gapDecay: 95 },
};

function loadImage(src: string): HTMLImageElement {
  const img = new Image();
  img.src = src;
  return img;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: GameCallbacks;
  private raf = 0;
  private last = 0;
  private running = false;
  private paused = false;

  // world
  private width = 800;
  private height = 450;
  private cameraZoom = 1;
  private speed = 540;
  private maxSpeed = 1100;
  private bgX = 0;
  private groundX = 0;
  private timeAlive = 0;

  // player
  private px = PLAYER_X;
  private py = 0;
  private vy = 0;
  private isJumping = false;
  private hurtTimer = 0;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private runFrameTimer = 0;
  private runFrame = 0;
  private dogFrameTimer = 0;
  private dogFrame = 0;

  // shake
  private shakeAmt = 0;
  private shakeT = 0;

  // dog (subway-surfer cameo)
  private dogX = DOG_OFFSCREEN_X;
  private dogVisibleTimer = 0; // > 0 while close-up, then drifts back
  private dogBob = 0;
  private barkTimer = 0;
  private dogShowBark = 0;

  // lives
  private hearts = MAX_HEARTS;

  // entities
  private obstacles: Obstacle[] = [];
  private coins: Coin[] = [];
  private particles: Particle[] = [];
  private floats: FloatText[] = [];

  // spawning
  private spawnTimer = 0;
  private nextSpawn = 1.2;
  private coinTimer = 0;
  /** When false, world scrolls + Rjab runs but no obstacles/coins/events spawn.
   *  Used during the in-game countdown overlay so players see the scene first. */
  private spawnEnabled = true;

  // events
  private activeEvent: GameEventKey = null;
  private eventTimer = 0;
  private eventCooldown = 6;
  private weddingX = 0;
  private catX = 0;
  private waterAlpha = 0;

  // stats
  private distance = 0;
  private collected = 0;

  // cached gradients
  private skyGradient: CanvasGradient | null = null;
  private skyGradientH = 0;

  // assets — only the chosen scene image actually loads at run start
  private imgs = {
    runFrames: RJAB_RUN_FRAMES.map((src) => loadImage(src)),
    jump: loadImage(TOOHEMI_JUMP_SRC),
    dogFrames: DOG_FRAMES.map((src) => loadImage(src)),
    bin: loadImage(binImg),
    scooter: loadImage(scooterImg),
    watermelon: loadImage(watermelonImg),
    sleepingCat: loadImage(sleepingCatImg),
    tagine: loadImage(tagineImg),
    bread: loadImage(breadImg),
    pothole: loadImage(potholeImg),
    cart: loadImage(cartImg),
    chicken: loadImage(chickenImg),
    rug: loadImage(rugImg),
    scooterPile: loadImage(scooterPileImg),
    pigeons: loadImage(pigeonsImg),
    mintea: loadImage(minteaImg),
    shoeshine: loadImage(shoeshineImg),
    catpile: loadImage(catpileImg),
    olives: loadImage(olivesImg),
    couscous: loadImage(couscousImg),
    dates: loadImage(datesImg),
    spices: loadImage(spicesImg),
    coin: loadImage(coinImg),
    cat: loadImage(catImg),
    police: loadImage(policeImg),
    // Backgrounds are loaded LAZILY in start() — only the chosen scene
    scene: null as HTMLImageElement | null,
  };

  // Per-run scene: a single random background is chosen at start() and held for the whole run.
  private sceneIdx = 0;

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks) {
    this.canvas = canvas;
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) throw new Error("No 2D context");
    this.ctx = c;
    this.cb = cb;
    this.resize();
  }

  resize() {
    // Cap DPR at 1.5 for perf
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = this.canvas.getBoundingClientRect();
    // Wider zoom-out so TOOHEMI looks smaller and more obstacles are visible.
    this.cameraZoom = rect.width < 600 ? 1.78 : 1.28;
    this.width = rect.width * this.cameraZoom;
    this.height = rect.height * this.cameraZoom;
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr / this.cameraZoom, 0, 0, dpr / this.cameraZoom, 0, 0);
    this.skyGradient = null; // invalidate cached gradient
  }

  private get groundY() { return this.height * GROUND_RATIO; }

  start() {
    const tuning = DIFFICULTY_TUNING[this.cb.getSettings().difficulty];
    this.running = true;
    this.paused = false;
    this.last = performance.now();
    this.speed = tuning.startSpeed;
    this.maxSpeed = tuning.maxSpeed;
    this.distance = 0;
    this.timeAlive = 0;
    this.collected = 0;
    this.dogX = DOG_OFFSCREEN_X;
    this.dogVisibleTimer = 0; // no intro cameo — dog only appears on hit
    this.hearts = MAX_HEARTS;
    this.obstacles = [];
    this.coins = [];
    this.particles = [];
    this.floats = [];
    this.activeEvent = null;
    this.eventTimer = 0;
    this.eventCooldown = 5;
    this.spawnTimer = 0;
    this.nextSpawn = 1.2;
    this.coinTimer = 0;
    this.spawnEnabled = false; // PlayScreen unlocks after the in-game countdown
    this.py = this.groundY - PLAYER_H;
    this.vy = 0;
    this.isJumping = false;
    this.hurtTimer = 0;
    this.waterAlpha = 0;
    this.shakeAmt = 0;
    this.shakeT = 0;
    this.runFrame = 0;
    this.runFrameTimer = 0;
    this.dogFrame = 0;
    this.dogFrameTimer = 0;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    // pick ONE random scene for the entire run and lazy-load only that bg
    this.sceneIdx = Math.floor(Math.random() * BG_SCENES.length);
    this.imgs.scene = loadImage(BG_SCENES[this.sceneIdx]);
    cancelAnimationFrame(this.raf);
    this.loop(this.last);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  pause() { this.paused = true; }
  resume() {
    if (this.running) {
      this.paused = false;
      this.last = performance.now();
      this.loop(this.last);
    }
  }

  /** Toggle obstacle/coin/event spawning. World keeps scrolling either way. */
  setSpawnEnabled(v: boolean) {
    this.spawnEnabled = v;
    if (v) {
      // start the next spawn shortly after release so it doesn't dump immediately
      this.spawnTimer = 0;
      this.nextSpawn = 0.9 + Math.random() * 0.4;
      this.coinTimer = 0;
    }
  }

  jump() {
    if (!this.running || this.paused) return;
    // buffer the jump if airborne briefly
    this.jumpBuffer = JUMP_BUFFER;
  }

  /** Called when jump key/touch is released — for variable jump height */
  jumpRelease() {
    if (!this.running || this.paused) return;
    if (this.isJumping && this.vy < JUMP_CUT) {
      this.vy = JUMP_CUT;
    }
  }

  private loop = (t: number) => {
    if (!this.running) return;
    if (this.paused) return;
    const dt = Math.min(0.033, (t - this.last) / 1000);
    this.last = t;
    this.update(dt);
    this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  private tryJump() {
    if (this.jumpBuffer > 0 && (this.coyoteTimer > 0 || !this.isJumping)) {
      const onGround = this.coyoteTimer > 0 || (!this.isJumping && this.py >= this.groundY - PLAYER_H - 0.5);
      if (onGround) {
        this.vy = JUMP_VEL;
        this.isJumping = true;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        sfx.jump();
        // little dust burst
        for (let i = 0; i < 6; i++) {
          this.particles.push({
            x: this.px + 30, y: this.groundY - 4,
            vx: -120 - Math.random() * 80, vy: -20 - Math.random() * 80,
            life: 0.45, max: 0.45, color: "rgba(220,180,130,0.85)", size: 3 + Math.random() * 4,
          });
        }
      }
    }
  }

  private update(dt: number) {
    this.timeAlive += dt;
    const speedMul = this.activeEvent === "police" ? 0.55 : 1;
    this.speed = Math.min(this.maxSpeed, this.speed + dt * 8);
    const s = this.speed * speedMul;

    // distance (~1m per 40px)
    this.distance += (s * dt) / 40;

    // static painted scene; only the road/objects move
    this.bgX = 0;
    this.groundX = (this.groundX - s * dt) % 80;

    // single static scene per run — no transition logic needed

    // jump buffer/coyote
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    if (!this.isJumping) this.coyoteTimer = COYOTE_TIME;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.tryJump();

    // physics
    this.vy += GRAVITY * dt;
    this.py += this.vy * dt;
    const floorY = this.groundY - PLAYER_H;
    if (this.py >= floorY) {
      const wasJumping = this.isJumping;
      this.py = floorY;
      this.vy = 0;
      this.isJumping = false;
      if (wasJumping) {
        // landing dust
        for (let i = 0; i < 5; i++) {
          this.particles.push({
            x: this.px + 30 + (Math.random() - 0.5) * 30, y: this.groundY - 4,
            vx: (Math.random() - 0.5) * 200, vy: -30 - Math.random() * 40,
            life: 0.35, max: 0.35, color: "rgba(220,180,130,0.7)", size: 3 + Math.random() * 3,
          });
        }
      }
    }
    if (this.hurtTimer > 0) this.hurtTimer -= dt;

    // shake decay
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      this.shakeAmt = Math.max(0, this.shakeAmt - dt * 30);
    } else {
      this.shakeAmt = 0;
    }

    // run animation cycle (faster with speed) — 8 frames
    const cyclePerSec = 10 + (this.speed - 460) / 140;
    this.runFrameTimer += dt * cyclePerSec;
    if (this.runFrameTimer >= 1) {
      this.runFrameTimer -= 1;
      this.runFrame = (this.runFrame + 1) % RJAB_FRAME_COUNT;
    }
    // dog gallop (3 frames at slightly higher speed)
    this.dogFrameTimer += dt * (cyclePerSec * 1.1);
    if (this.dogFrameTimer >= 1) {
      this.dogFrameTimer -= 1;
      this.dogFrame = (this.dogFrame + 1) % 6;
    }

    // Dog cameo: visible briefly at start & after hits, then slides off-screen.
    this.dogBob += dt * 12;
    if (this.dogVisibleTimer > 0) {
      this.dogVisibleTimer -= dt;
      // ease toward close-up X
      this.dogX += (DOG_ENTER_X - this.dogX) * Math.min(1, dt * 6);
    } else {
      // drift back off the left side
      this.dogX += (DOG_OFFSCREEN_X - this.dogX) * Math.min(1, dt * 2.2);
    }
    this.barkTimer -= dt;
    this.dogShowBark = Math.max(0, this.dogShowBark - dt);
    if (this.barkTimer <= 0) {
      this.barkTimer = 3 + Math.random() * 3;
      if (this.dogVisibleTimer > 0) {
        this.dogShowBark = 0.7;
        sfx.bark();
      }
    }

    if (this.spawnEnabled) {
      // spawn obstacles
      this.spawnTimer += dt;
      const spawnMul = DIFFICULTY_TUNING[this.cb.getSettings().difficulty].spawnMul;
      if (this.spawnTimer >= this.nextSpawn && this.activeEvent !== "wedding") {
        this.spawnTimer = 0;
        const difficulty = Math.min(1, this.distance / 800);
        this.nextSpawn = (1.4 - 0.7 * difficulty + Math.random() * 0.5) * spawnMul;
        this.spawnObstacle();
      }

      // coins
      this.coinTimer += dt;
      if (this.coinTimer > 0.9 + Math.random() * 0.6) {
        this.coinTimer = 0;
        this.spawnCoinArc();
      }

      // events
      this.eventCooldown -= dt;
      if (this.activeEvent) {
        this.eventTimer -= dt;
        if (this.activeEvent === "water") this.waterAlpha = Math.max(0, this.eventTimer / 1.5);
        if (this.activeEvent === "cat") this.catX -= s * 1.2 * dt;
        if (this.activeEvent === "wedding") this.weddingX -= s * dt;
        if (this.eventTimer <= 0) {
          // cat event no longer affects dog distance (dog is cameo-only now)
          this.activeEvent = null;
          this.eventCooldown = 6 + Math.random() * 6;
        }
      } else if (this.eventCooldown <= 0 && this.distance > 80) {
        this.triggerRandomEvent();
      }
    }

    for (const o of this.obstacles) o.x -= s * dt;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -50);

    for (const c of this.coins) { c.x -= s * dt; c.pulse += dt * 6; }
    this.coins = this.coins.filter((c) => c.x > -40 && !c.collected);

    // particles (cap)
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 80) this.particles.length = 80;

    for (const f of this.floats) { f.y += f.vy * dt; f.life -= dt; }
    this.floats = this.floats.filter((f) => f.life > 0);

    this.handleCollisions();

    // running dust trail (lighter)
    if (!this.isJumping && !this.cb.getSettings().reducedFx && Math.random() < 0.25) {
      this.particles.push({
        x: this.px + 14, y: this.groundY - 2,
        vx: -60 - Math.random() * 80, vy: -20 - Math.random() * 30,
        life: 0.3, max: 0.3, color: "rgba(220,180,130,0.55)", size: 3 + Math.random() * 3,
      });
    }

    this.cb.onScore(Math.floor(this.distance), this.collected, this.hearts);
  }

  // Cache of canvas-drawn obstacle "images" (acts like HTMLImageElement at draw time)
  private shapeCache: Record<string, HTMLImageElement> = {};
  private makeShape(kind: string): HTMLImageElement {
    if (this.shapeCache[kind]) return this.shapeCache[kind];
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d")!;
    const W = 256, H = 256;
    if (kind === "cone") {
      // orange traffic cone
      x.fillStyle = "#1a1a1a";
      x.fillRect(40, H - 30, W - 80, 22);
      x.fillStyle = "#ff6a13";
      x.beginPath(); x.moveTo(W/2, 30); x.lineTo(W - 50, H - 30); x.lineTo(50, H - 30); x.closePath(); x.fill();
      x.fillStyle = "#fff"; x.fillRect(70, 110, W - 140, 22); x.fillRect(60, 170, W - 120, 22);
      x.strokeStyle = "#000"; x.lineWidth = 6; x.stroke();
    } else if (kind === "banana") {
      x.fillStyle = "#ffd83a";
      x.beginPath(); x.ellipse(W/2, H/2, 110, 35, 0.2, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#000"; x.lineWidth = 6; x.stroke();
      x.fillStyle = "#6b4423"; x.fillRect(40, H/2 - 20, 18, 12);
    } else if (kind === "oil") {
      x.fillStyle = "#1a1a1a";
      x.beginPath(); x.ellipse(W/2, H/2 + 20, 120, 32, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "rgba(120,120,255,0.5)";
      x.beginPath(); x.ellipse(W/2 - 30, H/2 + 10, 60, 14, 0, 0, Math.PI * 2); x.fill();
    } else if (kind === "crate") {
      x.fillStyle = "#a06b35"; x.fillRect(20, 30, W - 40, H - 60);
      x.strokeStyle = "#3a2415"; x.lineWidth = 8;
      x.strokeRect(20, 30, W - 40, H - 60);
      x.beginPath(); x.moveTo(20, 30); x.lineTo(W - 20, H - 30); x.moveTo(W - 20, 30); x.lineTo(20, H - 30); x.stroke();
    } else if (kind === "ball") {
      x.fillStyle = "#fff"; x.beginPath(); x.arc(W/2, H/2, 100, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#000"; x.lineWidth = 6; x.stroke();
      x.fillStyle = "#000";
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5;
        x.beginPath(); x.arc(W/2 + Math.cos(a) * 50, H/2 + Math.sin(a) * 50, 16, 0, Math.PI * 2); x.fill();
      }
    } else if (kind === "sandpile") {
      x.fillStyle = "#e8c074";
      x.beginPath(); x.moveTo(20, H - 20); x.quadraticCurveTo(W/2, 60, W - 20, H - 20); x.closePath(); x.fill();
      x.strokeStyle = "#8a6630"; x.lineWidth = 6; x.stroke();
      x.fillStyle = "#c89850"; x.beginPath(); x.arc(90, H - 60, 8, 0, Math.PI * 2); x.arc(160, H - 80, 6, 0, Math.PI * 2); x.fill();
    } else if (kind === "barrel") {
      x.fillStyle = "#7a4a22";
      x.fillRect(50, 40, W - 100, H - 70);
      x.strokeStyle = "#2a1408"; x.lineWidth = 6; x.strokeRect(50, 40, W - 100, H - 70);
      x.fillStyle = "#3a2415";
      x.fillRect(50, 70, W - 100, 8);
      x.fillRect(50, H - 100, W - 100, 8);
    } else if (kind === "tire") {
      x.fillStyle = "#1a1a1a"; x.beginPath(); x.arc(W/2, H/2 + 20, 70, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#3a3a3a"; x.beginPath(); x.arc(W/2, H/2 + 20, 38, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#000"; x.lineWidth = 5; x.stroke();
      x.fillStyle = "#888"; x.beginPath(); x.arc(W/2, H/2 + 20, 14, 0, Math.PI * 2); x.fill();
    } else if (kind === "puddle") {
      x.fillStyle = "rgba(80,140,200,0.85)";
      x.beginPath(); x.ellipse(W/2, H/2 + 30, 110, 22, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "rgba(255,255,255,0.55)";
      x.beginPath(); x.ellipse(W/2 - 30, H/2 + 24, 40, 6, 0, 0, Math.PI * 2); x.fill();
    } else if (kind === "boxstack") {
      x.fillStyle = "#c68a45"; x.fillRect(30, H/2 + 10, W - 60, 70);
      x.fillStyle = "#a86a30"; x.fillRect(60, 50, W - 120, 70);
      x.strokeStyle = "#2a1408"; x.lineWidth = 6;
      x.strokeRect(30, H/2 + 10, W - 60, 70);
      x.strokeRect(60, 50, W - 120, 70);
    } else if (kind === "hydrant") {
      x.fillStyle = "#c41a1a";
      x.fillRect(W/2 - 30, 60, 60, H - 90);
      x.beginPath(); x.arc(W/2, 60, 30, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#000"; x.lineWidth = 5; x.stroke();
      x.fillRect(W/2 - 50, 110, 100, 16);
      x.fillStyle = "#ffd83a"; x.beginPath(); x.arc(W/2, 50, 8, 0, Math.PI * 2); x.fill();
    } else if (kind === "palm") {
      // short palm trunk with fronds
      x.fillStyle = "#6b4423"; x.fillRect(W/2 - 14, 90, 28, H - 110);
      x.strokeStyle = "#2a1408"; x.lineWidth = 5; x.strokeRect(W/2 - 14, 90, 28, H - 110);
      x.fillStyle = "#2f7a2f";
      for (let i = -2; i <= 2; i++) {
        x.beginPath();
        x.ellipse(W/2 + i * 18, 70, 40, 14, i * 0.4, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = "#c47a1a";
      x.beginPath(); x.arc(W/2 - 6, 92, 6, 0, Math.PI * 2); x.arc(W/2 + 8, 92, 6, 0, Math.PI * 2); x.fill();
    } else if (kind === "melonstack") {
      // stacked watermelons
      x.fillStyle = "#1f6a1f";
      x.beginPath(); x.ellipse(W/2 - 30, H - 50, 42, 36, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(W/2 + 30, H - 50, 42, 36, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(W/2, H - 100, 42, 36, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#0d3a0d"; x.lineWidth = 5; x.stroke();
      x.strokeStyle = "#9be59b"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(W/2 - 60, H - 50); x.lineTo(W/2, H - 50); x.stroke();
    } else if (kind === "hookah") {
      // shisha base + stem
      x.fillStyle = "#caa040";
      x.beginPath(); x.ellipse(W/2, H - 40, 38, 22, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#3a2410"; x.lineWidth = 5; x.stroke();
      x.fillStyle = "#8a5a18"; x.fillRect(W/2 - 6, 50, 12, H - 80); x.strokeRect(W/2 - 6, 50, 12, H - 80);
      x.fillStyle = "#c41a1a"; x.beginPath(); x.arc(W/2, 50, 16, 0, Math.PI * 2); x.fill(); x.stroke();
      // smoke wisp
      x.fillStyle = "rgba(220,220,220,0.6)";
      x.beginPath(); x.arc(W/2 - 8, 30, 8, 0, Math.PI * 2); x.arc(W/2 + 6, 18, 6, 0, Math.PI * 2); x.fill();
    }
    const img = new Image();
    img.src = c.toDataURL("image/png");
    this.shapeCache[kind] = img;
    return img;
  }

  private spawnObstacle() {
    const types: { img: HTMLImageElement; w: number; h: number }[] = [
      { img: this.imgs.bin, w: 70, h: 80 },
      { img: this.imgs.scooter, w: 110, h: 75 },
      { img: this.imgs.watermelon, w: 140, h: 95 },
      { img: this.imgs.sleepingCat, w: 80, h: 55 },
      { img: this.imgs.tagine, w: 95, h: 100 },
      { img: this.imgs.bread, w: 78, h: 78 },
      { img: this.imgs.pothole, w: 110, h: 40 },
      { img: this.imgs.cart, w: 125, h: 100 },
      { img: this.imgs.chicken, w: 75, h: 70 },
      { img: this.imgs.rug, w: 120, h: 50 },
      // fruitStand removed (looked like a door/window)
      // ---- 6 NEW canvas-drawn obstacles (no AI assets, fast load) ----
      { img: this.makeShape("cone"),     w: 50,  h: 65 },
      { img: this.makeShape("banana"),   w: 70,  h: 28 },
      { img: this.makeShape("oil"),      w: 110, h: 22 },
      { img: this.makeShape("crate"),    w: 78,  h: 78 },
      { img: this.makeShape("ball"),     w: 55,  h: 55 },
      { img: this.makeShape("sandpile"), w: 110, h: 50 },
      { img: this.makeShape("barrel"),   w: 70,  h: 85 },
      { img: this.makeShape("tire"),     w: 70,  h: 70 },
      { img: this.makeShape("puddle"),   w: 120, h: 24 },
      { img: this.makeShape("boxstack"), w: 100, h: 100 },
      { img: this.makeShape("hydrant"),  w: 55,  h: 80 },
      { img: this.makeShape("palm"),     w: 95,  h: 130 },
      { img: this.makeShape("melonstack"),w: 110, h: 95 },
      { img: this.makeShape("hookah"),   w: 70,  h: 110 },
      { img: this.imgs.scooterPile, w: 150, h: 100 },
      { img: this.imgs.pigeons, w: 90, h: 55 },
      // street-life pack
      { img: this.imgs.mintea, w: 75, h: 80 },
      { img: this.imgs.shoeshine, w: 80, h: 70 },
      { img: this.imgs.catpile, w: 100, h: 60 },
      // market-chaos pack
      { img: this.imgs.olives, w: 110, h: 80 },
      { img: this.imgs.couscous, w: 95, h: 70 },
      { img: this.imgs.dates, w: 90, h: 80 },
      { img: this.imgs.spices, w: 110, h: 90 },
    ];
    const t = types[Math.floor(Math.random() * types.length)];
    // Enforce a minimum air-gap from the previous obstacle so the player can always
    // land and re-jump. Gap scales with speed (faster → more room).
    const minGap = 320 + (this.speed - 460) * 0.55 + Math.random() * 90;
    const rightMostObs = this.obstacles.reduce((m, o) => Math.max(m, o.x + o.w), -Infinity);
    // Also keep clear of any pending coin arc so coins don't sit inside an obstacle.
    const rightMostCoin = this.coins.reduce((m, c) => Math.max(m, c.x + 24), -Infinity);
    const rightMost = Math.max(rightMostObs, rightMostCoin);
    const x = Math.max(this.width + 60, rightMost + minGap);
    this.obstacles.push({ x, y: this.groundY - t.h, w: t.w, h: t.h, img: t.img });
  }

  private spawnCoinArc() {
    // Coins must always be reachable and never overlap an obstacle.
    const count = 4 + Math.floor(Math.random() * 4);
    const arc = Math.random() > 0.4;
    const baseY = this.groundY - (arc ? 80 : 60) - Math.random() * 40;
    const arcHeight = arc ? 130 : 0;
    // Place comfortably ahead of every existing obstacle AND existing coin so
    // nothing overlaps. Leave a 140px buffer past the last obstacle's right edge.
    const rightObs = this.obstacles.reduce((m, o) => Math.max(m, o.x + o.w + 140), this.width);
    const rightCoin = this.coins.reduce((m, c) => Math.max(m, c.x + 56), -Infinity);
    const startX = Math.max(this.width + 80, rightObs, rightCoin);
    for (let i = 0; i < count; i++) {
      const x = startX + i * 52;
      const y = arc ? baseY - Math.sin((i / (count - 1)) * Math.PI) * arcHeight : baseY;
      this.coins.push({ x, y, collected: false, pulse: i * 0.3 });
    }
  }

  private triggerRandomEvent() {
    // 'wedding' removed — the big flowery archway prop didn't read as gameplay.
    const events: Exclude<GameEventKey, null>[] = ["water", "cat", "police"];
    const e = events[Math.floor(Math.random() * events.length)];
    this.activeEvent = e;
    this.cb.onEvent(e);
    if (e === "water") { this.eventTimer = 1.5; this.waterAlpha = 1; sfx.splash(); }
    if (e === "cat") { this.eventTimer = 3; this.catX = this.width + 100; sfx.meow(); }
    if (e === "police") { this.eventTimer = 2.2; sfx.whistle(); }
  }

  private playerBox() {
    return { x: this.px + 22, y: this.py + 10, w: PLAYER_W - 44, h: PLAYER_H - 18 };
  }

  private handleCollisions() {
    const pb = this.playerBox();
    for (const c of this.coins) {
      if (c.collected) continue;
      const dx = c.x - (pb.x + pb.w / 2);
      const dy = c.y - (pb.y + pb.h / 2);
      if (dx * dx + dy * dy < 42 * 42) {
        c.collected = true;
        this.collected++;
        sfx.coin();
        this.floats.push({ x: c.x, y: c.y, vy: -80, life: 0.8, text: "+1", color: "hsl(45 100% 65%)" });
        if (!this.cb.getSettings().reducedFx) {
          for (let i = 0; i < 6; i++) {
            this.particles.push({
              x: c.x, y: c.y,
              vx: (Math.random() - 0.5) * 220, vy: (Math.random() - 0.5) * 220,
              life: 0.5, max: 0.5, color: "hsl(45 100% 65%)", size: 3,
            });
          }
        }
      }
    }
    if (this.hurtTimer > 0) return;
    for (const o of this.obstacles) {
      if (this.boxesOverlap(pb, o)) {
        this.hit();
        break;
      }
    }
  }

  private boxesOverlap(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  private hit() {
    this.hurtTimer = 1.2;
    // Each hit costs one heart and the dog dashes back in for a cameo.
    this.hearts -= 1;
    this.dogVisibleTimer = DOG_VISIBLE_TIME;
    this.dogX = DOG_ENTER_X; // pop in immediately
    this.speed = Math.max(380, this.speed * 0.78);
    sfx.hit();
    this.shakeAmt = 14;
    this.shakeT = 0.35;
    this.floats.push({ x: this.px + 40, y: this.py + 10, vy: -100, life: 0.9, text: "-1 ♥", color: "hsl(0 90% 60%)" });
    if (this.cb.getSettings().vibrate && "vibrate" in navigator) navigator.vibrate(80);
    if (this.hearts < 0) {
      this.gameOver();
    }
  }

  private gameOver() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    sfx.gameover();
    if (this.cb.getSettings().vibrate && "vibrate" in navigator) navigator.vibrate([40, 60, 80]);
    this.cb.onGameOver(Math.floor(this.distance), this.collected);
  }

  // ---------- render ----------
  private render() {
    const ctx = this.ctx;

    // shake offset
    let sx = 0, sy = 0;
    if (this.shakeAmt > 0) {
      sx = (Math.random() - 0.5) * this.shakeAmt;
      sy = (Math.random() - 0.5) * this.shakeAmt;
    }
    ctx.save();
    ctx.translate(sx, sy);

    // sunset sky (cached)
    if (!this.skyGradient || this.skyGradientH !== this.height) {
      const g = ctx.createLinearGradient(0, 0, 0, this.height);
      g.addColorStop(0, "#2d1b4e");      // deep purple top
      g.addColorStop(0.25, "#7a1f5a");   // magenta
      g.addColorStop(0.55, "#e0421f");   // red-orange
      g.addColorStop(0.78, "#ffa524");   // amber
      g.addColorStop(1, "#ffd97a");      // gold near horizon
      this.skyGradient = g;
      this.skyGradientH = this.height;
    }
    ctx.fillStyle = this.skyGradient;
    ctx.fillRect(-20, -20, this.width + 40, this.height + 40);

    // sun glow
    const sunY = this.height * 0.55;
    const sunR = Math.min(this.width, this.height) * 0.18;
    const glow = ctx.createRadialGradient(this.width * 0.35, sunY, sunR * 0.3, this.width * 0.35, sunY, sunR * 2.5);
    glow.addColorStop(0, "rgba(255,220,130,0.55)");
    glow.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.width, this.height);

    // single chosen scene for the entire run (lazy-loaded at start()).
    // Always paint a warm gradient fallback so the sky never appears empty
    // while the chosen scene is still decoding.
    const bgH = this.groundY + 18;
    const skyFallback = ctx.createLinearGradient(0, 0, 0, bgH);
    skyFallback.addColorStop(0, "#f3a85a");
    skyFallback.addColorStop(1, "#e07a3a");
    ctx.fillStyle = skyFallback;
    ctx.fillRect(0, 0, this.width, bgH);
    if (this.imgs.scene && this.imgs.scene.complete && this.imgs.scene.naturalWidth > 0) {
      this.drawScene(this.imgs.scene, 0, bgH);
    }

    // road
    ctx.fillStyle = "#3a2415"; // warm dark earth
    ctx.fillRect(-20, this.groundY, this.width + 40, this.height - this.groundY + 20);
    // road glow at horizon
    const roadGlow = ctx.createLinearGradient(0, this.groundY, 0, this.groundY + 80);
    roadGlow.addColorStop(0, "rgba(255,150,60,0.35)");
    roadGlow.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = roadGlow;
    ctx.fillRect(0, this.groundY, this.width, 80);
    // stripes
    ctx.fillStyle = "#ffcc4a";
    for (let x = this.groundX; x < this.width; x += 80) {
      ctx.fillRect(x, this.groundY + 30, 40, 6);
    }
    // edge highlight
    ctx.fillStyle = "#5a3520";
    ctx.fillRect(-20, this.groundY, this.width + 40, 5);

    // (wedding arch removed)


    // coins
    for (const c of this.coins) {
      if (c.collected || !this.imgs.coin.complete) continue;
      const sz = 36 + Math.sin(c.pulse) * 4;
      ctx.drawImage(this.imgs.coin, c.x - sz / 2, c.y - sz / 2, sz, sz);
    }

    // obstacles
    for (const o of this.obstacles) {
      if (!o.img.complete) continue;
      ctx.drawImage(o.img, o.x, o.y, o.w, o.h);
    }

    // dog (behind player)
    this.drawDog();

    // cat
    if (this.activeEvent === "cat" && this.imgs.cat.complete) {
      ctx.drawImage(this.imgs.cat, this.catX, this.groundY - 60, 70, 60);
    }

    // player
    this.drawPlayer();

    // police above
    if (this.activeEvent === "police" && this.imgs.police.complete) {
      const px = this.width - 130;
      ctx.drawImage(this.imgs.police, px, this.groundY - 130, 110, 130);
    }

    // particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floats
    ctx.font = "bold 22px Fredoka, system-ui";
    ctx.textAlign = "center";
    for (const f of this.floats) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.strokeStyle = "rgba(0,0,0,0.7)";
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // water overlay
    if (this.waterAlpha > 0) {
      ctx.fillStyle = `rgba(120, 180, 230, ${this.waterAlpha * 0.55})`;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.fillStyle = `rgba(255,255,255,${this.waterAlpha * 0.8})`;
      for (let i = 0; i < 25; i++) {
        const x = ((i * 73) % this.width);
        const y = ((i * 131 + Date.now() * 0.4) % this.height);
        ctx.fillRect(x, y, 3, 18);
      }
    }

    ctx.restore();
  }

  private drawScene(img: HTMLImageElement, y: number, h: number) {
    if (!img.complete || !img.naturalWidth) return;
    const scale = Math.max(this.width / img.naturalWidth, h / img.naturalHeight);
    const sw = this.width / scale;
    const sh = h / scale;
    const sx = (img.naturalWidth - sw) / 2;
    const sy = Math.max(0, img.naturalHeight - sh);
    this.ctx.drawImage(img, sx, sy, sw, sh, 0, y, this.width, h);
  }

  private drawDog() {
    const ctx = this.ctx;
    const distracted = this.activeEvent === "cat";
    // Dog sits at a steady chase distance; it only steps forward on a hit.
    const dogX = this.dogX;
    const w = 96, h = 78;
    if (dogX + w < -20) return;
    const bob = Math.sin(this.dogBob) * 4;
    const cx = dogX + w / 2;
    const feetY = this.groundY + 2;
    ctx.save();
    if (distracted) { ctx.translate(cx * 2, 0); ctx.scale(-1, 1); }
    this.drawProceduralDog(ctx, cx, feetY + bob);
    ctx.restore();

    // bark bubble
    if (this.dogShowBark > 0 && dogX > -50 && !distracted) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, this.dogShowBark / 0.7);
      ctx.font = "bold 18px Bangers, Fredoka";
      ctx.fillStyle = "white";
      ctx.strokeStyle = "black";
      ctx.lineWidth = 3;
      ctx.textAlign = "left";
      const bx = dogX + 60, by = this.groundY - h - 4 + bob;
      ctx.beginPath();
      ctx.ellipse(bx + 30, by - 8, 38, 18, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "black";
      ctx.fillText("WOOF!", bx + 4, by - 2);
      ctx.restore();
    }
  }

  // Procedural cartoon dog, side profile facing RIGHT, drawn in TOOHEMI's bold-outline style.
  private drawProceduralDog(ctx: CanvasRenderingContext2D, cx: number, feetY: number) {
    const cyc = (this.timeAlive * (8 + (this.speed - 460) / 110)) * Math.PI * 2;
    const swing = Math.sin(cyc);
    const swing2 = Math.sin(cyc + Math.PI);
    const bodyBob = Math.abs(Math.sin(cyc * 2)) * -2;

    const FUR = "#c98a4b";
    const FUR_SHADE = "#8a5a2a";
    const BELLY = "#f0d3a6";
    const NOSE = "#1a0f0a";
    const OUTLINE = "#1a0f0a";

    ctx.save();
    ctx.translate(cx, feetY);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = OUTLINE;

    // back legs (gallop)
    const drawLeg = (phase: number, hipX: number, behind: boolean) => {
      const hipY = -22 + bodyBob;
      const fwd = phase * 12;
      const lift = Math.max(0, phase) * 10;
      const footX = hipX + fwd;
      const footY = -2 - lift;
      ctx.fillStyle = behind ? FUR_SHADE : FUR;
      ctx.beginPath();
      ctx.moveTo(hipX - 5, hipY);
      ctx.quadraticCurveTo(hipX + fwd * 0.4, hipY + 10, footX - 4, footY);
      ctx.lineTo(footX + 6, footY);
      ctx.quadraticCurveTo(hipX + fwd * 0.4 + 6, hipY + 10, hipX + 5, hipY);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // paw
      ctx.fillStyle = NOSE;
      ctx.beginPath(); ctx.ellipse(footX + 2, footY, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    };
    // back pair
    drawLeg(swing2, -18, true);
    drawLeg(swing, 16, true);

    // body — chunky oval
    const bodyY = -32 + bodyBob;
    ctx.fillStyle = FUR;
    ctx.beginPath();
    ctx.ellipse(0, bodyY, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // belly underside
    ctx.fillStyle = BELLY;
    ctx.beginPath();
    ctx.ellipse(2, bodyY + 8, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // tail wagging
    const wag = Math.sin(this.timeAlive * 14) * 8;
    ctx.fillStyle = FUR;
    ctx.beginPath();
    ctx.moveTo(-30, bodyY - 4);
    ctx.quadraticCurveTo(-46, bodyY - 16 + wag, -42, bodyY - 24 + wag);
    ctx.quadraticCurveTo(-36, bodyY - 14 + wag * 0.5, -28, bodyY + 2);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // front legs (over body)
    drawLeg(swing, -8, false);
    drawLeg(swing2, 20, false);

    // head — pushed forward right, big snout
    const hx = 28, hy = bodyY - 12;
    ctx.fillStyle = FUR;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // snout
    ctx.beginPath();
    ctx.ellipse(hx + 14, hy + 6, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // floppy ear
    ctx.fillStyle = FUR_SHADE;
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy - 10);
    ctx.quadraticCurveTo(hx - 22, hy + 4, hx - 14, hy + 14);
    ctx.quadraticCurveTo(hx - 8, hy + 2, hx - 4, hy - 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // nose
    ctx.fillStyle = NOSE;
    ctx.beginPath();
    ctx.ellipse(hx + 26, hy + 2, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // eye (angry/intense)
    ctx.fillStyle = "white";
    ctx.beginPath(); ctx.arc(hx + 6, hy - 2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.beginPath(); ctx.arc(hx + 8, hy - 1, 2.4, 0, Math.PI * 2); ctx.fill();
    // angry brow
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx, hy - 10); ctx.lineTo(hx + 12, hy - 6); ctx.stroke();
    // open mouth with teeth
    ctx.fillStyle = "#3a0a0a";
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy + 10);
    ctx.lineTo(hx + 26, hy + 8);
    ctx.lineTo(hx + 24, hy + 14);
    ctx.lineTo(hx + 12, hy + 14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "white";
    ctx.beginPath();
    ctx.moveTo(hx + 14, hy + 10); ctx.lineTo(hx + 16, hy + 14); ctx.lineTo(hx + 18, hy + 10);
    ctx.moveTo(hx + 20, hy + 10); ctx.lineTo(hx + 22, hy + 14); ctx.lineTo(hx + 24, hy + 10);
    ctx.fill();
    // tongue lick
    ctx.fillStyle = "#e85a8a";
    ctx.beginPath();
    ctx.ellipse(hx + 20, hy + 13, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawPlayer() {
    const ctx = this.ctx;
    const w = PLAYER_W, h = PLAYER_H;

    // shadow
    if (!this.cb.getSettings().reducedFx) {
      const groundDist = Math.max(0, (this.groundY - PLAYER_H - this.py) / 200);
      const shadowAlpha = 0.35 * (1 - Math.min(1, groundDist));
      const shadowScale = 1 - Math.min(0.5, groundDist * 0.5);
      ctx.fillStyle = `rgba(20,10,5,${shadowAlpha})`;
      ctx.beginPath();
      ctx.ellipse(this.px + w / 2, this.groundY - 2, (w * 0.4) * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    if (this.hurtTimer > 0 && Math.floor(this.hurtTimer * 12) % 2 === 0) ctx.globalAlpha = 0.4;

    const baseX = this.px + w / 2;
    const baseY = this.py + h; // feet line at bottom of bbox
    this.drawToohemi(ctx, baseX, baseY, this.isJumping);

    ctx.restore();
  }

  // Procedural TOOHEMI v2 — chubby Tunisian uncle, bald with red chechia, bushy mustache.
  // Side-profile run facing RIGHT, jump pose faces the camera for comedy.
  private drawToohemi(ctx: CanvasRenderingContext2D, cx: number, feetY: number, jumping: boolean) {
    const cyc = (this.timeAlive * (6 + (this.speed - 460) / 110)) * Math.PI * 2;
    const breathe = Math.sin(this.timeAlive * 4) * 1.2;

    // Refined palette — crisper Tunisian "jebba" look, higher contrast.
    // Fresh skin tone — warmer terracotta/olive (kept hat + accessories untouched).
    const SKIN       = "#b8794a";
    const SKIN_MID   = "#7a4a25";
    const SKIN_DARK  = "#3d2310";
    const SHIRT      = "#ffffff"; // bright white jebba tunic
    const SHIRT_SH   = "#cfc9b4";
    const VEST       = "#0e5a3a"; // richer Tunisian green
    const VEST_SH    = "#063b24";
    const TRIM       = "#e9c053"; // gold embroidery accent
    const PANTS      = "#2b1a0c";
    const PANTS_SH   = "#150a02";
    const SHOE       = "#0d0604";
    const SHOE_SH    = "#ffffff";
    const CHECHIA    = "#c9201a"; // vivid red chechia
    const CHECHIA_SH = "#7a0b08";
    const TASSEL     = "#0d0604";
    const MUSTACHE   = "#0d0604";
    const OUTLINE    = "#0a0502";

    ctx.save();
    ctx.translate(cx, feetY);
    ctx.lineJoin = "round";
    ctx.lineCap  = "round";
  // ============================================================
  //  TOOHEMI v3 — "Street-Runner"
  //  Tall, athletic, modern Tunisian hero. Tracksuit in flag-red
  //  with white side stripe + crescent-star chest emblem. Slick
  //  shades, chechia, trimmed beard. Hard-line cel-shaded look
  //  with a dynamic running/jumping silhouette.
  // ============================================================
  private drawToohemi(ctx: CanvasRenderingContext2D, cx: number, feetY: number, jumping: boolean) {
    const cyc = (this.timeAlive * (7 + (this.speed - 460) / 90)) * Math.PI * 2;
    const breathe = Math.sin(this.timeAlive * 4) * 1.4;

    // ---------- palette ----------
    const SKIN      = "#c98a55";
    const SKIN_SH   = "#7a4a25";
    const BEARD     = "#1a1108";
    const JKT       = "#e23227";          // Tunisian red
    const JKT_SH    = "#8a120e";
    const STRIPE    = "#f5f1e6";          // off-white side stripe
    const PANTS     = "#f5f1e6";
    const PANTS_SH  = "#bdb7a3";
    const SHOE      = "#1a1108";
    const SHOE_SOLE = "#e23227";
    const CHECHIA   = "#c41a1a";
    const CHECHIA_SH= "#7a0b08";
    const TASSEL    = "#1a1108";
    const SHADES    = "#0a0a0a";
    const SHADES_HL = "rgba(255,255,255,0.55)";
    const GOLD      = "#e9c053";
    const OUTLINE   = "#0a0502";

    ctx.save();
    ctx.translate(cx, feetY);
    ctx.lineJoin   = "round";
    ctx.lineCap    = "round";
    ctx.lineWidth  = 3;
    ctx.strokeStyle = OUTLINE;

    // small helper for the chechia + tassel (used by both poses)
    const drawChechiaSide = (hx: number, hy: number) => {
      ctx.fillStyle = CHECHIA;
      ctx.beginPath();
      ctx.moveTo(hx - 16, hy - 16);
      ctx.lineTo(hx + 18, hy - 18);
      ctx.quadraticCurveTo(hx + 24, hy - 34, hx + 6, hy - 40);
      ctx.quadraticCurveTo(hx - 14, hy - 38, hx - 16, hy - 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CHECHIA_SH;
      ctx.beginPath();
      ctx.moveTo(hx - 16, hy - 16); ctx.lineTo(hx + 18, hy - 18);
      ctx.lineTo(hx + 18, hy - 13); ctx.lineTo(hx - 16, hy - 11);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,180,160,0.35)";
      ctx.beginPath(); ctx.ellipse(hx - 2, hy - 34, 7, 3, -0.4, 0, Math.PI * 2); ctx.fill();
      // tassel
      ctx.strokeStyle = TASSEL; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 38);
      ctx.quadraticCurveTo(hx - 18, hy - 44, hx - 16, hy - 50);
      ctx.stroke();
      ctx.fillStyle = TASSEL;
      ctx.beginPath(); ctx.arc(hx - 16, hy - 50, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    };

    // ============================================================
    //  JUMP POSE — three-quarter, tucked knees, arms thrown back
    // ============================================================
    if (jumping) {
      const t = Math.sin(this.timeAlive * 14) * 2.2;

      // back leg (tucked)
      ctx.fillStyle = PANTS_SH;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.quadraticCurveTo(-26, 4, -22, 18);
      ctx.lineTo(-6, 16);
      ctx.quadraticCurveTo(-4, 4, -2, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // stripe
      ctx.strokeStyle = SHOE_SOLE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-24, 14); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      // back shoe
      ctx.fillStyle = SHOE;
      ctx.beginPath(); ctx.ellipse(-14, 20, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SHOE_SOLE; ctx.fillRect(-24, 22, 22, 2.5);

      // front leg (kicked forward)
      ctx.fillStyle = PANTS;
      ctx.beginPath();
      ctx.moveTo(8, -8);
      ctx.quadraticCurveTo(22, 6, 24, 22);
      ctx.lineTo(38, 20);
      ctx.quadraticCurveTo(34, 4, 22, -8);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = SHOE_SOLE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(28, 18); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.fillStyle = SHOE;
      ctx.beginPath(); ctx.ellipse(32, 24, 13, 5, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SHOE_SOLE; ctx.fillRect(20, 26, 24, 2.5);

      // torso (red track jacket)
      ctx.fillStyle = JKT;
      ctx.beginPath();
      ctx.moveTo(-22, -56);
      ctx.quadraticCurveTo(-30, -30, -22, -8);
      ctx.lineTo(22, -8);
      ctx.quadraticCurveTo(30, -30, 22, -56);
      ctx.quadraticCurveTo(0, -64, -22, -56);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // side stripe
      ctx.fillStyle = STRIPE;
      ctx.beginPath();
      ctx.moveTo(-26, -52); ctx.lineTo(-22, -52);
      ctx.lineTo(-18, -10); ctx.lineTo(-24, -10);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(22, -52); ctx.lineTo(26, -52);
      ctx.lineTo(24, -10); ctx.lineTo(18, -10);
      ctx.closePath(); ctx.fill();
      // crescent + star emblem
      ctx.fillStyle = STRIPE;
      ctx.beginPath(); ctx.arc(0, -34, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = JKT;
      ctx.beginPath(); ctx.arc(3, -34, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = STRIPE;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
        const r = i % 2 ? 1.6 : 3.6;
        const px = 9 + Math.cos(a) * r;
        const py = -34 + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      // zipper
      ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(-3, -10); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;

      // arms thrown back
      ctx.fillStyle = JKT;
      ctx.beginPath();
      ctx.moveTo(-22, -52); ctx.quadraticCurveTo(-44, -36 + t, -50, -18 + t);
      ctx.lineTo(-38, -10 + t); ctx.quadraticCurveTo(-30, -34, -18, -50);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(22, -52); ctx.quadraticCurveTo(44, -36 - t, 50, -18 - t);
      ctx.lineTo(38, -10 - t); ctx.quadraticCurveTo(30, -34, 18, -50);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // gloves/hands
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(-44, -14 + t, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(44, -14 - t, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // head
      const hx = 2, hy = -76;
      // neck
      ctx.fillStyle = SKIN_SH;
      ctx.fillRect(hx - 7, hy + 16, 14, 8);
      // face
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.ellipse(hx, hy, 20, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // jaw beard
      ctx.fillStyle = BEARD;
      ctx.beginPath();
      ctx.moveTo(hx - 16, hy + 4);
      ctx.quadraticCurveTo(hx, hy + 22, hx + 16, hy + 4);
      ctx.quadraticCurveTo(hx + 14, hy + 16, hx, hy + 18);
      ctx.quadraticCurveTo(hx - 14, hy + 16, hx - 16, hy + 4);
      ctx.closePath(); ctx.fill();
      // shades
      ctx.fillStyle = SHADES;
      ctx.fillRect(hx - 17, hy - 6, 14, 8);
      ctx.fillRect(hx + 3, hy - 6, 14, 8);
      ctx.fillRect(hx - 4, hy - 4, 7, 2);
      ctx.strokeRect(hx - 17, hy - 6, 14, 8);
      ctx.strokeRect(hx + 3, hy - 6, 14, 8);
      ctx.fillStyle = SHADES_HL;
      ctx.fillRect(hx - 15, hy - 5, 4, 2);
      ctx.fillRect(hx + 5, hy - 5, 4, 2);
      // open mouth (focused yell)
      ctx.fillStyle = "#3a0a0a";
      ctx.beginPath(); ctx.ellipse(hx, hy + 10, 4, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // chechia (front view)
      ctx.fillStyle = CHECHIA;
      ctx.beginPath();
      ctx.moveTo(hx - 20, hy - 16);
      ctx.quadraticCurveTo(hx - 22, hy - 36, hx, hy - 40);
      ctx.quadraticCurveTo(hx + 22, hy - 36, hx + 20, hy - 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = CHECHIA_SH;
      ctx.fillRect(hx - 20, hy - 18, 40, 4);
      ctx.fillStyle = TASSEL;
      ctx.beginPath(); ctx.arc(hx + 12, hy - 36, 2.4, 0, Math.PI * 2); ctx.fill();

      // speed lines under feet
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-44 - i * 8, 30 + i * 3);
        ctx.lineTo(-20 - i * 6, 30 + i * 3);
        ctx.stroke();
      }

      ctx.restore();
      return;
    }

    // ============================================================
    //  RUN POSE — right-facing side view, athletic stride
    // ============================================================
    const swing  = Math.sin(cyc);
    const swing2 = Math.sin(cyc + Math.PI);
    const armSw  = Math.sin(cyc + Math.PI) * 1.0;
    const armSw2 = Math.sin(cyc) * 1.0;
    const bob    = Math.abs(Math.sin(cyc)) * -3 + breathe;

    // ---- leg helper ----
    const drawLeg = (phase: number, behind: boolean) => {
      const hipX = behind ? -4 : 6;
      const hipY = -4 + bob;
      const lift = Math.max(0, phase) * 18;
      const fwd  = phase * 18;
      const kneeX = hipX + fwd * 0.55;
      const kneeY = hipY + 16 - lift * 0.5;
      const footX = hipX + fwd;
      const footY = hipY + 30 - lift;
      ctx.fillStyle = behind ? PANTS_SH : PANTS;
      ctx.beginPath();
      ctx.moveTo(hipX - 6, hipY);
      ctx.quadraticCurveTo(kneeX - 5, kneeY, footX - 4, footY);
      ctx.lineTo(footX + 7, footY);
      ctx.quadraticCurveTo(kneeX + 6, kneeY, hipX + 7, hipY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // red side stripe down leg
      ctx.strokeStyle = SHOE_SOLE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(hipX - 5, hipY + 4); ctx.lineTo(footX - 3, footY - 2); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      // shoe
      ctx.fillStyle = SHOE;
      ctx.beginPath(); ctx.ellipse(footX + 4, footY + 2, 12, 5, 0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = SHOE_SOLE; ctx.fillRect(footX - 6, footY + 5, 20, 2);
    };
    drawLeg(swing2, true);

    // ---- back arm first (behind body) ----
    const drawArm = (phase: number, behind: boolean) => {
      const shX = behind ? -6 : 8;
      const shY = -36 + bob;
      const eX = shX + Math.sin(phase) * 16;
      const eY = shY + 14;
      const hX = shX + Math.sin(phase) * 26;
      const hY = shY + 28 + Math.cos(phase) * 4;
      ctx.fillStyle = behind ? JKT_SH : JKT;
      ctx.beginPath();
      ctx.moveTo(shX - 7, shY);
      ctx.quadraticCurveTo(eX - 5, eY, hX - 4, hY);
      ctx.lineTo(hX + 6, hY);
      ctx.quadraticCurveTo(eX + 6, eY, shX + 7, shY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // white sleeve cuff
      ctx.fillStyle = STRIPE;
      ctx.beginPath();
      ctx.ellipse(hX + 1, hY - 1, 7, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(hX + 1, hY + 5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    drawArm(armSw2, true);

    // ---- torso: red jacket with white side stripe ----
    const tY = -36 + bob;
    ctx.fillStyle = JKT;
    ctx.beginPath();
    ctx.moveTo(-18, tY - 12);
    ctx.quadraticCurveTo(-26, tY + 10, -18, tY + 26);
    ctx.lineTo(20, tY + 26);
    ctx.quadraticCurveTo(28, tY + 10, 20, tY - 12);
    ctx.quadraticCurveTo(0, tY - 18, -18, tY - 12);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // side stripe
    ctx.fillStyle = STRIPE;
    ctx.beginPath();
    ctx.moveTo(-22, tY - 8); ctx.lineTo(-18, tY - 8);
    ctx.lineTo(-14, tY + 24); ctx.lineTo(-20, tY + 24);
    ctx.closePath(); ctx.fill();
    // emblem
    ctx.fillStyle = STRIPE;
    ctx.beginPath(); ctx.arc(4, tY + 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = JKT;
    ctx.beginPath(); ctx.arc(6, tY + 4, 5.5, 0, Math.PI * 2); ctx.fill();
    // zipper
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, tY - 14); ctx.lineTo(-2, tY + 24); ctx.stroke();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;

    // ---- front leg over body ----
    drawLeg(swing, false);

    // ---- head (right-facing) ----
    const hx = 8;
    const hy = tY - 28;
    // neck
    ctx.fillStyle = SKIN_SH;
    ctx.fillRect(hx - 6, hy + 14, 14, 8);
    // face
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 18, 21, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // beard (sharp trim)
    ctx.fillStyle = BEARD;
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy + 2);
    ctx.quadraticCurveTo(hx + 4, hy + 22, hx + 18, hy + 6);
    ctx.quadraticCurveTo(hx + 14, hy + 16, hx + 4, hy + 18);
    ctx.quadraticCurveTo(hx - 12, hy + 14, hx - 14, hy + 2);
    ctx.closePath(); ctx.fill();
    // ear
    ctx.fillStyle = SKIN_SH;
    ctx.beginPath(); ctx.ellipse(hx - 12, hy + 2, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // nose
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.moveTo(hx + 16, hy - 2);
    ctx.quadraticCurveTo(hx + 24, hy + 3, hx + 16, hy + 7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // single shade lens (side profile)
    ctx.fillStyle = SHADES;
    ctx.beginPath();
    ctx.moveTo(hx + 2, hy - 6);
    ctx.lineTo(hx + 17, hy - 6);
    ctx.lineTo(hx + 17, hy + 2);
    ctx.lineTo(hx + 2, hy + 2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // shade strap line back to ear
    ctx.beginPath(); ctx.moveTo(hx + 2, hy - 3); ctx.lineTo(hx - 10, hy - 1); ctx.stroke();
    // lens highlight
    ctx.fillStyle = SHADES_HL;
    ctx.fillRect(hx + 5, hy - 4, 5, 2);
    // mouth (focused, slight open)
    ctx.fillStyle = "#3a0a0a";
    ctx.beginPath();
    ctx.ellipse(hx + 10, hy + 12, 3.2, 2, 0, 0, Math.PI * 2); ctx.fill();
    // chechia (side)
    drawChechiaSide(hx, hy);

    // ---- front arm last (over body) ----
    drawArm(armSw, false);

    // motion smear under back foot
    if (!this.cb.getSettings().reducedFx && Math.sin(cyc) > 0.5) {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-32 - i * 6, 22 + i * 2);
        ctx.lineTo(-14 - i * 4, 22 + i * 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
