import { sfx } from "./audio";

import rjabRunImg from "@/assets/rjab-run.png";
import rjabJumpImg from "@/assets/rjab-jump.png";
import rjabSlideImg from "@/assets/rjab-slide.png";
import dogImg from "@/assets/dog.png";
import binImg from "@/assets/obstacle-bin.png";
import scooterImg from "@/assets/obstacle-scooter.png";
import barrierImg from "@/assets/obstacle-barrier.png";
import laundryImg from "@/assets/obstacle-laundry.png";
import coinImg from "@/assets/coin.png";
import catImg from "@/assets/cat.png";
import policeImg from "@/assets/police.png";
import weddingImg from "@/assets/wedding.png";
import bgImg from "@/assets/bg-city.jpg";
import midImg from "@/assets/bg-midground.png";

// ---------- types ----------
export type GameEventKey = "water" | "wedding" | "cat" | "police" | null;

export interface GameCallbacks {
  onScore: (score: number, coins: number) => void;
  onEvent: (e: Exclude<GameEventKey, null>) => void;
  onGameOver: (score: number, coins: number) => void;
  getSkinFilter: () => string;
}

interface Obstacle {
  x: number; y: number; w: number; h: number;
  img: HTMLImageElement;
  type: "ground" | "overhead";
}
interface Coin { x: number; y: number; collected: boolean; pulse: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; }
interface FloatText { x: number; y: number; vy: number; life: number; text: string; color: string; }

const GROUND_RATIO = 0.82; // fraction of canvas height where ground sits
const PLAYER_W = 90;
const PLAYER_H = 110;
const PLAYER_X = 120;
const GRAVITY = 2400;
const JUMP_VEL = -1050;
const DOG_BASE_X = 20;
const MAX_DOG_GAP = 240;
const MIN_DOG_GAP = 30; // closer = caught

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
  private speed = 540; // px/s
  private maxSpeed = 1100;
  private bgX = 0;
  private midX = 0;
  private groundX = 0;

  // player
  private px = PLAYER_X;
  private py = 0;
  private vy = 0;
  private isJumping = false;
  private isSliding = false;
  private slideTimer = 0;
  private hurtTimer = 0;

  // dog
  private dogGap = MAX_DOG_GAP;
  private dogBob = 0;
  private barkTimer = 0;

  // entities
  private obstacles: Obstacle[] = [];
  private coins: Coin[] = [];
  private particles: Particle[] = [];
  private floats: FloatText[] = [];

  // spawning
  private spawnTimer = 0;
  private nextSpawn = 1.2;
  private coinTimer = 0;

  // events
  private activeEvent: GameEventKey = null;
  private eventTimer = 0;
  private eventCooldown = 6;
  private weddingX = 0;
  private catX = 0;
  private waterAlpha = 0;

  // stats
  private distance = 0; // meters
  private collected = 0;

  // assets
  private imgs = {
    run: loadImage(rjabRunImg),
    jump: loadImage(rjabJumpImg),
    slide: loadImage(rjabSlideImg),
    dog: loadImage(dogImg),
    bin: loadImage(binImg),
    scooter: loadImage(scooterImg),
    barrier: loadImage(barrierImg),
    laundry: loadImage(laundryImg),
    coin: loadImage(coinImg),
    cat: loadImage(catImg),
    police: loadImage(policeImg),
    wedding: loadImage(weddingImg),
    bg: loadImage(bgImg),
    mid: loadImage(midImg),
  };

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks) {
    this.canvas = canvas;
    const c = canvas.getContext("2d");
    if (!c) throw new Error("No 2D context");
    this.ctx = c;
    this.cb = cb;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private get groundY() { return this.height * GROUND_RATIO; }

  start() {
    this.running = true;
    this.paused = false;
    this.last = performance.now();
    this.speed = 540;
    this.distance = 0;
    this.collected = 0;
    this.dogGap = MAX_DOG_GAP;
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
    this.py = this.groundY - PLAYER_H;
    this.vy = 0;
    this.isJumping = false;
    this.isSliding = false;
    this.hurtTimer = 0;
    this.waterAlpha = 0;
    cancelAnimationFrame(this.raf);
    this.loop(this.last);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  pause() { this.paused = true; }
  resume() { if (this.running) { this.paused = false; this.last = performance.now(); this.loop(this.last); } }

  jump() {
    if (!this.running || this.paused) return;
    if (!this.isJumping && !this.isSliding) {
      this.vy = JUMP_VEL;
      this.isJumping = true;
      sfx.jump();
    }
  }

  slide() {
    if (!this.running || this.paused) return;
    if (!this.isJumping && !this.isSliding) {
      this.isSliding = true;
      this.slideTimer = 0.7;
      sfx.slide();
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

  private update(dt: number) {
    // speed scales over time, reduced by police event
    const speedMul = this.activeEvent === "police" ? 0.55 : 1;
    this.speed = Math.min(this.maxSpeed, this.speed + dt * 8);
    const s = this.speed * speedMul;

    // distance (1 meter per 40 px)
    this.distance += (s * dt) / 40;

    // parallax
    this.bgX = (this.bgX - s * dt * 0.15) % this.width;
    this.midX = (this.midX - s * dt * 0.45) % this.width;
    this.groundX = (this.groundX - s * dt) % 80;

    // player physics
    this.vy += GRAVITY * dt;
    this.py += this.vy * dt;
    const floorY = this.groundY - (this.isSliding ? PLAYER_H * 0.45 : PLAYER_H);
    if (this.py >= floorY) {
      this.py = floorY;
      this.vy = 0;
      this.isJumping = false;
    }
    if (this.isSliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.isSliding = false;
    }
    if (this.hurtTimer > 0) this.hurtTimer -= dt;

    // dog gap recovers slowly with survival
    this.dogGap = Math.min(MAX_DOG_GAP, this.dogGap + dt * 6);
    this.dogBob += dt * 12;
    this.barkTimer -= dt;
    if (this.barkTimer <= 0) {
      this.barkTimer = 3 + Math.random() * 3;
      sfx.bark();
    }

    // dog catches player
    if (this.dogGap <= MIN_DOG_GAP) {
      this.gameOver();
      return;
    }

    // spawn obstacles
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.nextSpawn && this.activeEvent !== "wedding") {
      this.spawnTimer = 0;
      const difficulty = Math.min(1, this.distance / 800);
      this.nextSpawn = 1.4 - 0.7 * difficulty + Math.random() * 0.5;
      this.spawnObstacle();
    }

    // spawn coins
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
        if (this.activeEvent === "cat") this.dogGap = Math.min(MAX_DOG_GAP, this.dogGap + 60);
        this.activeEvent = null;
        this.eventCooldown = 6 + Math.random() * 6;
      }
    } else if (this.eventCooldown <= 0 && this.distance > 80) {
      this.triggerRandomEvent();
    }

    // move/clean obstacles
    for (const o of this.obstacles) o.x -= s * dt;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > -50);

    // move/clean coins
    for (const c of this.coins) { c.x -= s * dt; c.pulse += dt * 6; }
    this.coins = this.coins.filter((c) => c.x > -40 && !c.collected);

    // particles
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    // floats
    for (const f of this.floats) { f.y += f.vy * dt; f.life -= dt; }
    this.floats = this.floats.filter((f) => f.life > 0);

    // collisions
    this.handleCollisions();

    // dust
    if (!this.isJumping && Math.random() < 0.3) {
      this.particles.push({
        x: this.px + 10, y: this.groundY - 4, vx: -100 - Math.random() * 80, vy: -40 - Math.random() * 60,
        life: 0.4, max: 0.4, color: "rgba(180,140,90,0.7)", size: 4 + Math.random() * 4,
      });
    }

    // emit score
    this.cb.onScore(Math.floor(this.distance), this.collected);
  }

  private spawnObstacle() {
    const types: { img: HTMLImageElement; w: number; h: number; type: "ground" | "overhead" }[] = [
      { img: this.imgs.bin, w: 70, h: 80, type: "ground" },
      { img: this.imgs.scooter, w: 110, h: 75, type: "ground" },
      { img: this.imgs.barrier, w: 130, h: 65, type: "ground" },
    ];
    // overhead (slide-under) appears more often as difficulty rises
    if (this.distance > 150 && Math.random() < 0.35) {
      types.push({ img: this.imgs.laundry, w: 180, h: 90, type: "overhead" });
    }
    const t = types[Math.floor(Math.random() * types.length)];
    const y = t.type === "overhead"
      ? this.groundY - PLAYER_H - 30
      : this.groundY - t.h;
    this.obstacles.push({ x: this.width + 50, y, w: t.w, h: t.h, img: t.img, type: t.type });
  }

  private spawnCoinArc() {
    const count = 4 + Math.floor(Math.random() * 4);
    const baseY = this.groundY - 80 - Math.random() * 100;
    const arc = Math.random() > 0.5;
    for (let i = 0; i < count; i++) {
      const x = this.width + 40 + i * 50;
      const y = arc ? baseY - Math.sin((i / (count - 1)) * Math.PI) * 80 : baseY;
      this.coins.push({ x, y, collected: false, pulse: i * 0.3 });
    }
  }

  private triggerRandomEvent() {
    const events: Exclude<GameEventKey, null>[] = ["water", "cat", "police", "wedding"];
    const e = events[Math.floor(Math.random() * events.length)];
    this.activeEvent = e;
    this.cb.onEvent(e);
    if (e === "water") { this.eventTimer = 1.5; this.waterAlpha = 1; sfx.splash(); }
    if (e === "cat") { this.eventTimer = 3; this.catX = this.width + 100; sfx.meow(); }
    if (e === "police") { this.eventTimer = 2.2; sfx.whistle(); }
    if (e === "wedding") {
      this.eventTimer = 4;
      this.weddingX = this.width + 100;
      // wedding cluster: 3 ground obstacles spaced
      for (let i = 0; i < 3; i++) {
        const t = i % 2 === 0 ? this.imgs.bin : this.imgs.barrier;
        const w = i % 2 === 0 ? 70 : 130;
        const h = i % 2 === 0 ? 80 : 65;
        this.obstacles.push({ x: this.width + 200 + i * 200, y: this.groundY - h, w, h, img: t, type: "ground" });
      }
    }
  }

  private playerBox() {
    if (this.isSliding) return { x: this.px + 5, y: this.py + 30, w: PLAYER_W + 10, h: PLAYER_H * 0.45 - 5 };
    return { x: this.px + 18, y: this.py + 8, w: PLAYER_W - 36, h: PLAYER_H - 16 };
  }

  private handleCollisions() {
    const pb = this.playerBox();
    // coins
    for (const c of this.coins) {
      if (c.collected) continue;
      const dx = c.x - (pb.x + pb.w / 2);
      const dy = c.y - (pb.y + pb.h / 2);
      if (dx * dx + dy * dy < 40 * 40) {
        c.collected = true;
        this.collected++;
        sfx.coin();
        this.floats.push({ x: c.x, y: c.y, vy: -80, life: 0.8, text: "+1", color: "hsl(45 100% 55%)" });
        // sparkle
        for (let i = 0; i < 6; i++) {
          this.particles.push({
            x: c.x, y: c.y,
            vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200,
            life: 0.5, max: 0.5, color: "hsl(45 100% 60%)", size: 3,
          });
        }
      }
    }
    // obstacles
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
    this.hurtTimer = 1;
    this.dogGap = Math.max(MIN_DOG_GAP - 1, this.dogGap - 70);
    this.speed = Math.max(380, this.speed * 0.75);
    sfx.hit();
    if ("vibrate" in navigator) navigator.vibrate(80);
    if (this.dogGap <= MIN_DOG_GAP) this.gameOver();
  }

  private gameOver() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    sfx.gameover();
    if ("vibrate" in navigator) navigator.vibrate([40, 60, 80]);
    this.cb.onGameOver(Math.floor(this.distance), this.collected);
  }

  // ---------- render ----------
  private render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    // sky gradient
    const g = ctx.createLinearGradient(0, 0, 0, this.height);
    g.addColorStop(0, "hsl(200, 90%, 75%)");
    g.addColorStop(1, "hsl(35, 100%, 80%)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.width, this.height);

    // background (parallax slow)
    this.drawTiled(this.imgs.bg, this.bgX, 0, this.height * 0.95);
    // midground (parallax mid)
    this.drawTiled(this.imgs.mid, this.midX, this.groundY - 220, 240);

    // ground
    ctx.fillStyle = "hsl(25, 30%, 35%)";
    ctx.fillRect(0, this.groundY, this.width, this.height - this.groundY);
    // road stripes
    ctx.fillStyle = "hsl(45, 95%, 60%)";
    for (let x = this.groundX; x < this.width; x += 80) {
      ctx.fillRect(x, this.groundY + 28, 40, 6);
    }
    // ground edge highlight
    ctx.fillStyle = "hsl(28, 45%, 45%)";
    ctx.fillRect(0, this.groundY, this.width, 6);

    // wedding decoration in front of cluster
    if (this.activeEvent === "wedding" && this.imgs.wedding.complete) {
      const w = 220, h = 220;
      ctx.drawImage(this.imgs.wedding, this.weddingX, this.groundY - h, w, h);
    }

    // coins
    for (const c of this.coins) {
      if (c.collected || !this.imgs.coin.complete) continue;
      const s = 36 + Math.sin(c.pulse) * 4;
      ctx.drawImage(this.imgs.coin, c.x - s / 2, c.y - s / 2, s, s);
    }

    // obstacles
    for (const o of this.obstacles) {
      if (!o.img.complete) continue;
      ctx.drawImage(o.img, o.x, o.y, o.w, o.h);
    }

    // dog (behind player)
    this.drawDog();

    // cat (event)
    if (this.activeEvent === "cat" && this.imgs.cat.complete) {
      ctx.drawImage(this.imgs.cat, this.catX, this.groundY - 60, 70, 60);
    }

    // player
    this.drawPlayer();

    // police above (event indicator)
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

    // water splash overlay
    if (this.waterAlpha > 0) {
      ctx.fillStyle = `rgba(120, 180, 230, ${this.waterAlpha * 0.55})`;
      ctx.fillRect(0, 0, this.width, this.height);
      // droplets
      ctx.fillStyle = `rgba(255,255,255,${this.waterAlpha * 0.8})`;
      for (let i = 0; i < 25; i++) {
        const x = ((i * 73) % this.width);
        const y = ((i * 131 + Date.now() * 0.4) % this.height);
        ctx.fillRect(x, y, 3, 18);
      }
    }
  }

  private drawTiled(img: HTMLImageElement, offset: number, y: number, h: number) {
    if (!img.complete) return;
    const aspect = img.width / img.height;
    const w = h * aspect;
    let x = offset;
    while (x < this.width) {
      this.ctx.drawImage(img, x, y, w, h);
      x += w - 1;
    }
    if (offset > 0) {
      let xb = offset - w + 1;
      while (xb > -w) {
        this.ctx.drawImage(img, xb, y, w, h);
        xb -= w - 1;
      }
    }
  }

  private drawDog() {
    if (!this.imgs.dog.complete) return;
    const ctx = this.ctx;
    const distracted = this.activeEvent === "cat";
    const dogX = DOG_BASE_X + (MAX_DOG_GAP - this.dogGap) * 0.6;
    const bob = Math.sin(this.dogBob) * 6;
    const w = 95, h = 80;
    ctx.save();
    if (distracted) {
      // dog turning to chase cat — flip
      ctx.translate(dogX + w, this.groundY - h + bob);
      ctx.scale(-1, 1);
      ctx.drawImage(this.imgs.dog, 0, 0, w, h);
    } else {
      ctx.drawImage(this.imgs.dog, dogX, this.groundY - h + bob, w, h);
    }
    ctx.restore();

    // bark text bubble occasionally
    if (this.barkTimer > 2.7) {
      ctx.font = "bold 18px Bangers, Fredoka";
      ctx.fillStyle = "white";
      ctx.strokeStyle = "black";
      ctx.lineWidth = 3;
      ctx.textAlign = "left";
      const bx = dogX + 50, by = this.groundY - h - 10 + bob;
      ctx.beginPath();
      ctx.ellipse(bx + 25, by - 8, 32, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "black";
      ctx.fillText("WOOF!", bx, by - 4);
    }
  }

  private drawPlayer() {
    const ctx = this.ctx;
    let img = this.imgs.run;
    let w = PLAYER_W, h = PLAYER_H;
    if (this.isSliding) { img = this.imgs.slide; w = PLAYER_W + 30; h = PLAYER_H * 0.55; }
    else if (this.isJumping) { img = this.imgs.jump; }
    if (!img.complete) return;
    ctx.save();
    if (this.hurtTimer > 0 && Math.floor(this.hurtTimer * 10) % 2 === 0) ctx.globalAlpha = 0.4;
    const filter = this.cb.getSkinFilter();
    if (filter) ctx.filter = filter;
    // running bob
    const bob = !this.isJumping && !this.isSliding ? Math.sin(performance.now() / 80) * 3 : 0;
    ctx.drawImage(img, this.px, this.py + bob, w, h);
    ctx.restore();
  }
}
