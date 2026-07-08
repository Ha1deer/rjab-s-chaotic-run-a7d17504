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
const PLAYER_W = 108;
const PLAYER_H = 132;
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
  /** Randomized jump animation flavour picked when the jump begins (0-4). */
  private jumpVariant = 0;
  /** Seconds since current jump started — used for spin/tuck timing. */
  private jumpTimer = 0;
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

  // funny shouts
  private shoutText = "";
  private shoutLife = 0;
  private shoutCooldown = 4 + Math.random() * 4;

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
    // Wider zoom-out so the runner looks smaller and more obstacles are visible.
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
    this.shoutText = "";
    this.shoutLife = 0;
    this.shoutCooldown = 4 + Math.random() * 4;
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
        // Pick a random funny jump pose for THIS jump (8 variants).
        this.jumpVariant = Math.floor(Math.random() * 12);
        this.jumpTimer = 0;
        sfx.jump();
        // Native-feel haptic tick on supported devices.
        try {
          if (this.cb.getSettings().vibrate && "vibrate" in navigator) navigator.vibrate(12);
        } catch { /* noop */ }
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

    // background stays fixed; only ground scrolls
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
    if (this.isJumping) this.jumpTimer += dt;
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

    // run animation cycle (smoother, scales gently with speed) — 8 frames
    const cyclePerSec = 7 + (this.speed - 460) / 220;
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

    // funny shout bubbles
    if (this.shoutLife > 0) this.shoutLife -= dt;
    if (this.spawnEnabled) {
      this.shoutCooldown -= dt;
      if (this.shoutCooldown <= 0) {
        const SHOUTS = ["Yiii!", "Aman!", "Yallah!", "Sahha!", "Hoppa!", "Wiii!", "Hayya!", "Ay ay!", "Wooop!", "Yeeha!", "Oyoyoy!", "Bismillah!", "Zoom!", "Wheee!", "Ohla!", "Hop hop!", "Boing!", "Yipee!", "Whoosh!", "Skrrt!", "Toohemi!", "Vroom!", "Kaboom!", "Bazinga!", "Allez!", "Habibi!", "Ouch!", "Zbrrr!"];
        this.shoutText = SHOUTS[Math.floor(Math.random() * SHOUTS.length)];
        this.shoutLife = 1.4;
        this.shoutCooldown = 7 + Math.random() * 8;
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
    } else if (kind === "streetlamp") {
      // tall wrought-iron street lamp with glowing bulb
      x.fillStyle = "#2a2018"; x.fillRect(W/2 - 8, 40, 16, H - 60);
      x.strokeStyle = "#000"; x.lineWidth = 5; x.strokeRect(W/2 - 8, 40, 16, H - 60);
      x.fillStyle = "#2a2018"; x.fillRect(W/2 - 40, H - 25, 80, 12); x.strokeRect(W/2 - 40, H - 25, 80, 12);
      // lamp head
      x.fillStyle = "#3a2a18"; x.beginPath(); x.moveTo(W/2 - 34, 40); x.lineTo(W/2 + 34, 40); x.lineTo(W/2 + 22, 12); x.lineTo(W/2 - 22, 12); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = "#ffe89a"; x.fillRect(W/2 - 20, 20, 40, 24);
      x.strokeRect(W/2 - 20, 20, 40, 24);
    } else if (kind === "sign") {
      // Arabic shop sign on a pole
      x.fillStyle = "#3a2a18"; x.fillRect(W/2 - 6, 100, 12, H - 120); x.strokeStyle = "#000"; x.lineWidth = 5; x.strokeRect(W/2 - 6, 100, 12, H - 120);
      x.fillStyle = "#0d6b8a"; x.fillRect(30, 30, W - 60, 90);
      x.strokeStyle = "#000"; x.lineWidth = 6; x.strokeRect(30, 30, W - 60, 90);
      x.fillStyle = "#ffe89a"; x.font = "bold 44px serif"; x.textAlign = "center";
      x.fillText("سوق", W/2, 90);
    } else if (kind === "donkey") {
      // little donkey silhouette
      x.fillStyle = "#8a7060";
      x.fillRect(40, H - 110, W - 80, 60); // body
      x.beginPath(); x.arc(W - 55, H - 115, 30, 0, Math.PI * 2); x.fill(); // head
      x.strokeStyle = "#000"; x.lineWidth = 5; x.stroke();
      x.strokeRect(40, H - 110, W - 80, 60);
      // legs
      x.fillStyle = "#8a7060";
      x.fillRect(55, H - 50, 14, 40); x.fillRect(85, H - 50, 14, 40);
      x.fillRect(W - 100, H - 50, 14, 40); x.fillRect(W - 70, H - 50, 14, 40);
      // ears
      x.beginPath(); x.moveTo(W - 70, H - 140); x.lineTo(W - 60, H - 165); x.lineTo(W - 52, H - 140); x.closePath(); x.fill(); x.stroke();
      // saddle
      x.fillStyle = "#c41a1a"; x.fillRect(70, H - 120, 90, 14); x.strokeRect(70, H - 120, 90, 14);
    } else if (kind === "trashpile") {
      // pile of bags and boxes
      x.fillStyle = "#1a1a1a";
      x.beginPath(); x.ellipse(80, H - 50, 55, 40, 0, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(W - 90, H - 60, 60, 45, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#000"; x.lineWidth = 5; x.stroke();
      x.fillStyle = "#8a5a30"; x.fillRect(W/2 - 40, H - 130, 80, 60); x.strokeRect(W/2 - 40, H - 130, 80, 60);
      // little fly
      x.fillStyle = "#000"; x.beginPath(); x.arc(W/2 + 30, H - 150, 3, 0, Math.PI * 2); x.fill();
    }
    const img = new Image();
    img.src = c.toDataURL("image/png");
    this.shapeCache[kind] = img;
    return img;
  }

  private spawnObstacle() {
    const types: { img: HTMLImageElement; w: number; h: number; groundOffset: number }[] = [
      // Removed: small/flat obstacles (bread, pothole, rug, sleepingCat, pigeons,
      // banana, oil, puddle, sandpile, mintea/shoeshine/catpile, dates, chicken).
      // Kept: tall, readable silhouettes. groundOffset corrects transparent padding
      // so the visible bottom of every asset sits on the road, not floating in air.
      { img: this.imgs.bin,         w: 80,  h: 95,  groundOffset: 4 },
      { img: this.imgs.scooter,     w: 130, h: 90,  groundOffset: 9 },
      { img: this.imgs.watermelon,  w: 150, h: 105, groundOffset: 13 },
      { img: this.imgs.tagine,      w: 110, h: 115, groundOffset: 9 },
      { img: this.imgs.cart,        w: 140, h: 115, groundOffset: 6 },
      { img: this.imgs.scooterPile, w: 165, h: 115, groundOffset: 14 },
      { img: this.imgs.olives,      w: 120, h: 95,  groundOffset: 4 },
      { img: this.imgs.couscous,    w: 110, h: 90,  groundOffset: 11 },
      { img: this.imgs.spices,      w: 125, h: 105, groundOffset: 14 },
      // ---- canvas-drawn obstacles: only the BIG, clearly readable ones ----
      { img: this.makeShape("cone"),       w: 60,  h: 80,  groundOffset: 3 },
      { img: this.makeShape("crate"),      w: 90,  h: 95,  groundOffset: 11 },
      { img: this.makeShape("barrel"),     w: 85,  h: 100, groundOffset: 12 },
      { img: this.makeShape("boxstack"),   w: 115, h: 120, groundOffset: 23 },
      { img: this.makeShape("hydrant"),    w: 65,  h: 95,  groundOffset: 11 },
      { img: this.makeShape("palm"),       w: 110, h: 145, groundOffset: 11 },
      { img: this.makeShape("melonstack"), w: 130, h: 110, groundOffset: 6 },
      { img: this.makeShape("hookah"),     w: 80,  h: 125, groundOffset: 9 },
      { img: this.makeShape("streetlamp"), w: 70,  h: 165, groundOffset: 8 },
      { img: this.makeShape("sign"),       w: 105, h: 150, groundOffset: 6 },
      { img: this.makeShape("donkey"),     w: 145, h: 130, groundOffset: 4 },
      { img: this.makeShape("trashpile"),  w: 130, h: 105, groundOffset: 6 },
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
    this.obstacles.push({ x, y: this.groundY - t.h + t.groundOffset, w: t.w, h: t.h, img: t.img });
  }

  private spawnCoinArc() {
    // Coins always sit at chest height for flat lines, or arc up to a jump-reachable
    // peak. Spacing is tight and consistent so they read as a line, never a clump.
    const count = 5 + Math.floor(Math.random() * 3);
    const arc = Math.random() > 0.45;
    const baseY = this.groundY - 70;          // chest height, easy to grab while running
    const arcHeight = arc ? 150 : 0;          // peak ~220 above ground, reachable in jump
    const step = 56;
    // Push the row well past every existing obstacle AND coin so nothing overlaps.
    const rightObs = this.obstacles.reduce((m, o) => Math.max(m, o.x + o.w + 180), this.width);
    const rightCoin = this.coins.reduce((m, c) => Math.max(m, c.x + step), -Infinity);
    const startX = Math.max(this.width + 100, rightObs, rightCoin);
    for (let i = 0; i < count; i++) {
      const x = startX + i * step;
      const t = count > 1 ? i / (count - 1) : 0.5;
      const y = arc ? baseY - Math.sin(t * Math.PI) * arcHeight : baseY;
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
    const ctx = this.ctx;
    // Cover the full canvas width with the vertical painting, anchored so the
    // ground line of the painting sits at the play-area ground. Top may extend
    // above y=0 (clipped naturally) so we always see the street-side portion.
    const drawW = this.width;
    const drawH = (img.naturalHeight / img.naturalWidth) * drawW;
    const bottom = y + h;
    const top = bottom - drawH;
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, top, drawW, drawH);
    // Atmospheric depth haze — pushes the scene back, brings the road/player forward.
    const haze = ctx.createLinearGradient(0, y, 0, y + h);
    haze.addColorStop(0, "rgba(20,10,30,0.32)");
    haze.addColorStop(0.55, "rgba(30,15,10,0.18)");
    haze.addColorStop(1, "rgba(60,30,15,0.55)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, y, this.width, h);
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

    // Goofy hit reaction: tilt + wobble while hurt
    if (this.hurtTimer > 0) {
      const tilt = Math.sin(this.timeAlive * 28) * 0.18;
      ctx.translate(baseX, baseY - h * 0.35);
      ctx.rotate(tilt);
      ctx.translate(-baseX, -(baseY - h * 0.35));
    }
    this.drawToohemi(ctx, baseX, baseY, this.isJumping);

    ctx.restore();

    // Dizzy stars circling head while hurt
    if (this.hurtTimer > 0) {
      const headX = this.px + w / 2;
      const headY = this.py + 8;
      const t = this.timeAlive * 6;
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const a = t + (i * Math.PI * 2) / 3;
        const sx = headX + Math.cos(a) * 22;
        const sy = headY - 14 + Math.sin(a) * 6;
        this.drawStar(ctx, sx, sy, 7, "#ffd83a");
      }
      ctx.restore();
    }

    // Funny shout bubble
    if (this.shoutLife > 0 && this.shoutText) {
      const bx = this.px + w / 2 + 24;
      const by = this.py - 6;
      const alpha = Math.min(1, this.shoutLife / 0.5);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "white";
      ctx.strokeStyle = "#0a0502";
      ctx.lineWidth = 3;
      ctx.font = "bold 18px Bangers, Fredoka, system-ui";
      ctx.textAlign = "center";
      const tw = ctx.measureText(this.shoutText).width + 18;
      ctx.beginPath();
      ctx.ellipse(bx, by, tw / 2, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // bubble tail
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + 10);
      ctx.lineTo(bx - 22, by + 22);
      ctx.lineTo(bx - 4, by + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0a0502";
      ctx.fillText(this.shoutText, bx, by + 6);
      ctx.restore();
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
    ctx.fillStyle = color;
    ctx.strokeStyle = "#0a0502";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // ============================================================
  //  TOOHEMI v2 — Classic chubby runner (white skin, no chechia)
  //  Cream-white tunic, green vest, dark pants, bushy mustache.
  //  Side-profile run facing RIGHT, jump pose faces the camera.
  // ============================================================
  private drawToohemi(ctx: CanvasRenderingContext2D, cx: number, feetY: number, jumping: boolean) {
    // Smoother stride: lower frequency, larger amplitude, gentler bob.
    const cyc = (this.timeAlive * (4 + (this.speed - 460) / 200)) * Math.PI * 2;
    const breathe = Math.sin(this.timeAlive * 3) * 1.0;

    // White-skinned palette. Bright red tunic. No vest, no hair.
    const SKIN       = "#f8f8f8";
    const SKIN_MID   = "#d8d8d8";
    const SKIN_DARK  = "#a0a0a0";
    const SHIRT      = "#d32027"; // bright red tunic
    const SHIRT_SH   = "#8a1014"; // red shading
    const TRIM       = "#f5d04a"; // gold accent (trim only)
    const PANTS      = "#2b1a0c";
    const PANTS_SH   = "#150a02";
    const SHOE       = "#0d0604";
    const SHOE_SH    = "#ffffff";
    const MUSTACHE   = "#0d0604";
    const OUTLINE    = "#0a0502";

    ctx.save();
    ctx.translate(cx, feetY);
    ctx.lineJoin = "round";
    ctx.lineCap  = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;


    // ===================== JUMP / AIR POSE =====================
    if (jumping) {
      const t = Math.sin(this.timeAlive * 14) * 2.5;

      // ---- Per-jump flavour: transform the whole pose based on jumpVariant.
      // 0 = classic panicked wave, 1 = superman dive, 2 = tuck & roll,
      // 3 = startled cat leap (splayed + wobble), 4 = flailing spin.
      const jt = this.jumpTimer;
      let rot = 0;
      let sx = 1, sy = 1;
      let dx = 0, dy = 0;
      switch (this.jumpVariant) {
        case 1: // superman dive — lean forward, stretched horizontally
          rot = -0.42;
          sx = 1.12; sy = 0.92;
          dx = 4; dy = -2;
          break;
        case 2: // tuck & roll — continuous forward rotation
          rot = jt * 6.5;
          sx = 0.9; sy = 0.9;
          dy = 6;
          break;
        case 3: // startled cat leap — puffed up, jittery
          sx = 1.15 + Math.sin(jt * 40) * 0.03;
          sy = 1.15 - Math.sin(jt * 40) * 0.03;
          rot = Math.sin(jt * 22) * 0.08;
          break;
        case 4: // flailing spin — wobbly z-tilt back and forth
          rot = Math.sin(jt * 12) * 0.55;
          sx = 1.05; sy = 0.95;
          break;
        case 5: // helicopter — full continuous spin, squashed
          rot = jt * 11;
          sx = 0.85; sy = 1.05;
          break;
        case 6: // star jump — arms & legs out, big & wobbly
          sx = 1.22 + Math.sin(jt * 18) * 0.05;
          sy = 1.22 + Math.cos(jt * 18) * 0.05;
          rot = Math.sin(jt * 6) * 0.12;
          dy = -4;
          break;
        case 7: // bouncy noodle — vertical squash-stretch wobble
          sx = 0.8 + Math.sin(jt * 24) * 0.15;
          sy = 1.25 - Math.sin(jt * 24) * 0.18;
          rot = Math.sin(jt * 9) * 0.2;
          break;
        case 8: // backflip — full backward rotation, tucked
          rot = -jt * 8;
          sx = 0.9; sy = 0.9;
          dy = -3;
          break;
        case 9: // pancake wobble — wide flat squash, side-to-side
          sx = 1.35 + Math.sin(jt * 15) * 0.08;
          sy = 0.75;
          rot = Math.sin(jt * 8) * 0.18;
          dy = 4;
          break;
        case 10: // rocket launch — tall & thin, slight lean, tiny wobble
          sx = 0.72;
          sy = 1.32;
          rot = Math.sin(jt * 30) * 0.05 - 0.08;
          dy = -6;
          break;
        case 11: // drunk sailor — big lazy sway with jelly wobble
          rot = Math.sin(jt * 4) * 0.7;
          sx = 1.08 + Math.cos(jt * 10) * 0.06;
          sy = 1.02 + Math.sin(jt * 10) * 0.06;
          break;
        default: // 0 — original panicked pose, no extra transform
          break;
      }
      if (rot || sx !== 1 || sy !== 1 || dx || dy) {
        ctx.translate(dx, dy);
        ctx.scale(sx, sy);
        ctx.rotate(rot);
      }


      // shadow already drawn outside

      // legs (front view, kicked apart)
      ctx.fillStyle = PANTS;
      ctx.beginPath();
      ctx.moveTo(-18, -10);
      ctx.quadraticCurveTo(-30, 8, -24, 24);
      ctx.lineTo(-10, 22);
      ctx.quadraticCurveTo(-8, 8, -4, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(18, -10);
      ctx.quadraticCurveTo(30, 8, 24, 24);
      ctx.lineTo(10, 22);
      ctx.quadraticCurveTo(8, 8, 4, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // shoes
      ctx.fillStyle = SHOE;
      ctx.beginPath(); ctx.ellipse(-18, 26, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(18, 26, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // body — round tunic
      ctx.fillStyle = SHIRT;
      ctx.beginPath();
      ctx.ellipse(0, -40, 34, 36, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // gold trim down the tunic center
      ctx.strokeStyle = TRIM; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(0, -14); ctx.stroke();
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      // subtle shading on the side
      ctx.fillStyle = SHIRT_SH;
      ctx.beginPath();
      ctx.ellipse(-18, -36, 10, 22, 0.2, 0, Math.PI * 2); ctx.fill();


      // arms UP, panicked wave
      ctx.fillStyle = SHIRT;
      ctx.beginPath();
      ctx.moveTo(-28, -56); ctx.quadraticCurveTo(-50, -84 + t, -40, -100 + t);
      ctx.lineTo(-26, -94 + t); ctx.quadraticCurveTo(-22, -68, -18, -54);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(28, -56); ctx.quadraticCurveTo(50, -84 - t, 40, -100 - t);
      ctx.lineTo(26, -94 - t); ctx.quadraticCurveTo(22, -68, 18, -54);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(-40, -100 + t, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(40, -100 - t, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // head (front)
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.ellipse(0, -84, 22, 24, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // double-chin
      ctx.beginPath(); ctx.ellipse(0, -64, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // cheek blush
      ctx.fillStyle = "rgba(220,90,80,0.25)";
      ctx.beginPath(); ctx.ellipse(-12, -76, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, -76, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

      // bald — no hair


      // eyes (wide, looking at camera)
      ctx.fillStyle = "white";
      ctx.beginPath(); ctx.arc(-8, -86, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(8, -86, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#111";
      ctx.beginPath(); ctx.arc(-7, -85, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(9, -85, 2.5, 0, Math.PI * 2); ctx.fill();
      // eyebrows raised
      ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, -95); ctx.lineTo(-3, -97); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(3, -97); ctx.lineTo(14, -95); ctx.stroke();
      // big O mouth
      ctx.fillStyle = "#3a0a0a";
      ctx.beginPath(); ctx.ellipse(0, -70, 5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // huge bushy mustache (front)
      ctx.fillStyle = MUSTACHE;
      ctx.beginPath();
      ctx.moveTo(-18, -76);
      ctx.quadraticCurveTo(-12, -68, 0, -74);
      ctx.quadraticCurveTo(12, -68, 18, -76);
      ctx.quadraticCurveTo(12, -80, 0, -78);
      ctx.quadraticCurveTo(-12, -80, -18, -76);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.restore();
      return;
    }

    // ===================== RUN POSE (right-facing side view) =====================
    const swing  = Math.sin(cyc);
    const swing2 = Math.sin(cyc + Math.PI);
    const armSw  = Math.sin(cyc + Math.PI) * 0.9;
    const armSw2 = Math.sin(cyc) * 0.9;
    const bob    = Math.abs(Math.sin(cyc)) * -3 + breathe;
    const jiggle = Math.sin(cyc * 2) * 1.6;

    // ----- leg helper -----
    const drawLeg = (phase: number, behind: boolean) => {
      const hipX = behind ? -4 : 6;
      const hipY = -6 + bob;
      const lift = Math.max(0, phase) * 16;
      const fwd  = phase * 16;
      const kneeX = hipX + fwd * 0.5;
      const kneeY = hipY + 14 - lift * 0.5;
      const footX = hipX + fwd;
      const footY = hipY + 28 - lift;
      ctx.fillStyle = behind ? PANTS_SH : PANTS;
      ctx.beginPath();
      ctx.moveTo(hipX - 7, hipY);
      ctx.quadraticCurveTo(kneeX - 5, kneeY, footX - 4, footY);
      ctx.lineTo(footX + 7, footY);
      ctx.quadraticCurveTo(kneeX + 7, kneeY, hipX + 7, hipY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // shoe
      ctx.fillStyle = SHOE;
      ctx.beginPath(); ctx.ellipse(footX + 4, footY + 2, 12, 5, 0.1, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = SHOE_SH;
      ctx.fillRect(footX - 6, footY + 5, 20, 1.5);
    };
    drawLeg(swing2, true);

    // ----- torso: cream tunic + green vest -----
    const tY = -40 + bob;
    // tunic body (big belly)
    ctx.fillStyle = SHIRT;
    ctx.beginPath();
    ctx.ellipse(2 + jiggle * 0.4, tY + 6, 28, 28, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // tunic shading
    ctx.fillStyle = SHIRT_SH;
    ctx.beginPath();
    ctx.ellipse(-10, tY + 12, 12, 20, 0.2, 0, Math.PI * 2); ctx.fill();
    // gold trim down the tunic front
    ctx.strokeStyle = TRIM; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(6, tY - 8);
    ctx.lineTo(2, tY + 24);
    ctx.stroke();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;


    // belt
    ctx.fillStyle = "#3a2a18";
    ctx.fillRect(-22, tY + 22, 50, 5);
    ctx.strokeRect(-22, tY + 22, 50, 5);
    ctx.fillStyle = "#d4a04a";
    ctx.fillRect(-2, tY + 22, 6, 5);
    ctx.strokeRect(-2, tY + 22, 6, 5);

    // ----- back arm -----
    const drawArm = (phase: number, behind: boolean) => {
      const shX = behind ? -8 : 10;
      const shY = tY - 8;
      const eX = shX + Math.sin(phase) * 14;
      const eY = shY + 14;
      const hX = shX + Math.sin(phase) * 24;
      const hY = shY + 28 + Math.cos(phase) * 4;
      ctx.fillStyle = behind ? SHIRT_SH : SHIRT;
      ctx.beginPath();
      ctx.moveTo(shX - 6, shY);
      ctx.quadraticCurveTo(eX - 5, eY, hX - 4, hY);
      ctx.lineTo(hX + 6, hY);
      ctx.quadraticCurveTo(eX + 6, eY, shX + 6, shY);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // hand
      ctx.fillStyle = SKIN;
      ctx.beginPath(); ctx.arc(hX + 1, hY + 4, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    drawArm(armSw2, true);

    // ----- front leg overlaps body -----
    drawLeg(swing, false);

    // ----- head (right-facing side profile) -----
    const hx = 8;
    const hy = tY - 28;
    // neck
    ctx.fillStyle = SKIN_MID;
    ctx.fillRect(hx - 6, hy + 14, 14, 8);
    // head ball
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.ellipse(hx, hy, 19, 21, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // double chin
    ctx.beginPath();
    ctx.ellipse(hx + 3, hy + 16, 13, 7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // ear
    ctx.fillStyle = SKIN_MID;
    ctx.beginPath(); ctx.ellipse(hx - 12, hy + 2, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = SKIN_DARK;
    ctx.beginPath(); ctx.arc(hx - 12, hy + 2, 1.6, 0, Math.PI * 2); ctx.fill();
    // nose (big profile)
    ctx.fillStyle = SKIN;
    ctx.beginPath();
    ctx.moveTo(hx + 17, hy - 2);
    ctx.quadraticCurveTo(hx + 28, hy + 4, hx + 17, hy + 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // nostril shading
    ctx.fillStyle = SKIN_DARK;
    ctx.beginPath(); ctx.ellipse(hx + 22, hy + 6, 1.6, 1, 0, 0, Math.PI * 2); ctx.fill();
    // cheek blush
    ctx.fillStyle = "rgba(220,90,80,0.25)";
    ctx.beginPath(); ctx.ellipse(hx + 4, hy + 8, 5, 3, 0, 0, Math.PI * 2); ctx.fill();
    // eye (focused, intense — running for life)
    ctx.fillStyle = "white";
    ctx.beginPath(); ctx.arc(hx + 8, hy - 2, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#111";
    ctx.beginPath(); ctx.arc(hx + 10, hy - 1, 2.4, 0, Math.PI * 2); ctx.fill();
    // eyebrow (concerned)
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(hx + 3, hy - 9); ctx.lineTo(hx + 14, hy - 6); ctx.stroke();
    // bushy mustache (profile)
    ctx.fillStyle = MUSTACHE;
    ctx.beginPath();
    ctx.moveTo(hx + 4, hy + 6);
    ctx.quadraticCurveTo(hx + 14, hy + 2, hx + 22, hy + 8);
    ctx.quadraticCurveTo(hx + 14, hy + 12, hx + 4, hy + 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // panting mouth
    ctx.fillStyle = "#3a0a0a";
    ctx.beginPath();
    ctx.ellipse(hx + 12, hy + 13, 3, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    // tiny tongue
    ctx.fillStyle = "#e85a8a";
    ctx.beginPath(); ctx.ellipse(hx + 13, hy + 14, 2, 1, 0, 0, Math.PI * 2); ctx.fill();

    // bald — subtle scalp highlight
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.ellipse(hx + 2, hy - 14, 8, 3, -0.2, 0, Math.PI * 2); ctx.fill();


    // ----- front arm last (over body) -----
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
    drawArm(armSw, false);

    // sweat drop occasionally
    if (Math.sin(this.timeAlive * 3) > 0.85) {
      ctx.fillStyle = "#7ec8ff";
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy - 10);
      ctx.quadraticCurveTo(hx - 18, hy - 4, hx - 14, hy);
      ctx.quadraticCurveTo(hx - 10, hy - 4, hx - 14, hy - 10);
      ctx.fill(); ctx.stroke();
    }

    ctx.restore();
  }
}
