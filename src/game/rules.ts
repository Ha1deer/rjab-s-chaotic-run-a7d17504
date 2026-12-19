/** Local, offline game rules shared by the engine, rewards and tests. */
export const POWERUP_SECONDS = { magnet: 8, shield: 10, boost: 6 } as const;
export type PowerUpKind = keyof typeof POWERUP_SECONDS;
export const DAILY_REWARD_COINS = 50;
export function rewardDay(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}
export function canClaimDaily(lastDay: string, now = new Date()) {
  return lastDay !== rewardDay(now);
}
export function loseHeart(hearts: number) {
  return Math.max(0, hearts - 1);
}
export function shieldImpact(remaining: number) {
  return remaining > 0 ? { blocked: true, remaining: 0 } : { blocked: false, remaining: 0 };
}
export function pickupReach(kind: PowerUpKind, active: boolean) {
  return kind === 'magnet' && active ? 250 : 42;
}

export type CollisionRect = { x: number; y: number; w: number; h: number };
/** A narrow, collision-free clearance above an obstacle; never a side impact. */
export function isNearMissClearance(player: CollisionRect, obstacle: CollisionRect) {
  const gap = obstacle.y - (player.y + player.h);
  return player.x < obstacle.x + obstacle.w && player.x + player.w > obstacle.x && gap >= 0 && gap <= 24;
}
