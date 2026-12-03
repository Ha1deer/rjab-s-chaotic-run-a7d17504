/** Continuous, foot-planted animation. Visual poses never change collision physics. */
export interface RunnerPose {
  phase: number;
  time: number;
  airborne: number;
  variant: number;
  landing: number;
}

export type RunnerPalette = Record<"skin" | "shade" | "shirt" | "shirtShade" | "pants" | "rear" | "ink" | "sole" | "mouth" | "sweat", string>;
type Point = { x: number; y: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function strideFoot(phase: number): Point {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.5) return { x: 26 - p * 104, y: -5 };
  const swing = (p - 0.5) * 2;
  return { x: -26 + swing * 52, y: -5 - Math.sin(swing * Math.PI) * 28 };
}

export function drawRunner(ctx: CanvasRenderingContext2D, cx: number, feetY: number, pose: RunnerPose, c: RunnerPalette) {
  const air = Math.min(1, Math.max(0, pose.airborne));
  const cycle = pose.phase * Math.PI * 2;
  const bob = -Math.sin(cycle * 2) * 1.8 * (1 - air);
  const squash = Math.sin(Math.min(1, pose.landing / 0.18) * Math.PI) * 0.07;
  const panic = air > 0 && pose.variant === 0;
  ctx.save();
  ctx.translate(cx, feetY);
  ctx.scale(1 + squash * 0.5, 1 - squash);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = c.ink;
  ctx.lineWidth = 2.5;
  const ellipse = (x: number, y: number, rx: number, ry: number, fill: string, angle = 0) => {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };
  const limb = (a: Point, b: Point, d: Point, fill: string, width: number) => {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(d.x, d.y);
    ctx.lineWidth = width + 4; ctx.strokeStyle = c.ink; ctx.stroke();
    ctx.lineWidth = width; ctx.strokeStyle = fill; ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = c.ink;
  };
  const leg = (rear: boolean) => {
    const foot = strideFoot(pose.phase + (rear ? 0.5 : 0));
    let target = { x: rear ? -19 : 20, y: -27 };
    if (pose.variant === 1) target = { x: rear ? -16 : 18, y: -47 }; // knees tucked, shoes wiggle
    if (pose.variant === 2) target = { x: rear ? -32 : 36, y: rear ? -22 : -44 }; // hurdle kick
    if (pose.variant === 3) target = { x: rear ? -24 : 24, y: -20 + Math.sin(pose.time * 12 + (rear ? Math.PI : 0)) * 10 };
    const f = { x: lerp(foot.x, target.x, air), y: lerp(foot.y, target.y, air) };
    const hip = { x: rear ? -8 : 7, y: -37 + bob };
    const dx = f.x - hip.x, dy = f.y - hip.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const bend = Math.sqrt(Math.max(0, 24 * 24 - Math.min(24, dist / 2) ** 2));
    const knee = { x: (hip.x + f.x) / 2 + dy / dist * bend, y: (hip.y + f.y) / 2 - dx / dist * bend };
    limb(hip, knee, f, rear ? c.rear : c.pants, 11);
    const toe = air ? Math.sin(pose.time * 13) * 0.1 : Math.max(0, -foot.x / 26) * -0.16;
    ellipse(f.x + 5, f.y, 12, 4.5, c.ink, toe);
    ctx.strokeStyle = c.sole; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(f.x - 5, f.y + 3); ctx.lineTo(f.x + 14, f.y + 3); ctx.stroke();
    ctx.strokeStyle = c.ink; ctx.lineWidth = 2.5;
  };
  const arm = (rear: boolean) => {
    const swing = Math.sin(cycle + (rear ? 0 : Math.PI));
    const shoulder = { x: rear ? -11 : 12, y: -81 + bob };
    const elbow = { x: shoulder.x + swing * 16, y: -65 + bob };
    const hand = { x: shoulder.x + swing * 25 + 12, y: -70 + bob };
    const raised = panic || pose.variant === 2;
    const targetElbow = { x: rear ? -33 : 34, y: raised ? -97 : -68 };
    const targetHand = { x: rear ? -30 : 38, y: raised ? -118 : -88 };
    const e = { x: lerp(elbow.x, targetElbow.x, air), y: lerp(elbow.y, targetElbow.y, air) };
    const h = { x: lerp(hand.x, targetHand.x, air), y: lerp(hand.y, targetHand.y, air) };
    limb(shoulder, e, h, rear ? c.shirtShade : c.shirt, 10);
    ellipse(h.x, h.y, 5.5, 6, rear ? c.shade : c.skin);
  };
  leg(true); arm(true);
  // Belly follows the stride; head stays steady instead of wobbling with every limb.
  ellipse(2 + Math.sin(cycle - 0.4) * 0.8, -64 + bob, 29, 29, c.shirt, -0.07);
  ctx.fillStyle = c.shirtShade;
  ctx.beginPath(); ctx.ellipse(-14, -62 + bob, 9, 21, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-20, -39 + bob); ctx.quadraticCurveTo(5, -34 + bob, 26, -41 + bob); ctx.stroke();
  leg(false);
  const hx = lerp(7, 1, air), hy = -104 + bob * 0.4;
  ellipse(hx, hy, 20, 22, c.skin);
  ellipse(hx - 14, hy + 3, 4.5, 6, c.shade);
  ellipse(hx + 4, hy + 18, 13, 5, c.skin);
  if (air < 0.5) ellipse(hx + 20, hy + 5, 8, 5, c.skin);
  const blink = !air && pose.time % 4.6 > 4.46;
  const eye = (x: number) => {
    if (blink) { ctx.beginPath(); ctx.moveTo(x - 4, hy - 1); ctx.lineTo(x + 4, hy - 1); ctx.stroke(); return; }
    ellipse(x, hy - 2, 4.5, panic ? 5.5 : 4, c.sole);
    ctx.fillStyle = c.ink; ctx.beginPath(); ctx.arc(x + (air > 0.5 ? 0 : 2), hy - 1, 2, 0, Math.PI * 2); ctx.fill();
  };
  if (air > 0.5) eye(hx - 8);
  eye(hx + 8);
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(hx + 3, hy - (panic ? 13 : 10)); ctx.lineTo(hx + 14, hy - 9); ctx.stroke();
  ellipse(hx + (air > 0.5 ? 0 : 10), hy + 14, panic ? 4 : 5, panic ? 6 : 2.5, c.mouth);
  ctx.fillStyle = c.ink;
  ctx.beginPath(); ctx.moveTo(hx - (air > 0.5 ? 15 : 1), hy + 7);
  ctx.quadraticCurveTo(hx + 3, hy + 2, hx + 9, hy + 7);
  ctx.quadraticCurveTo(hx + 18, hy + 2, hx + 22, hy + 9);
  ctx.quadraticCurveTo(hx + 8, hy + 15, hx - (air > 0.5 ? 15 : 1), hy + 7); ctx.fill();
  arm(false);
  // Comedic exertion, not distorted whole-body spinning.
  if (panic || pose.time % 3.5 > 3.15) {
    ctx.fillStyle = c.sweat;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath(); ctx.ellipse(hx - 29 - i * 7, hy + i * 8, 2, 4, -0.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}