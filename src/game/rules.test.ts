import { describe, expect, it } from 'vitest';
import { POWERUP_SECONDS, DAILY_REWARD_COINS, canClaimDaily, loseHeart, pickupReach, shieldImpact, isNearMissClearance } from './rules';
import { useGameStore } from './store';

describe('game rewards and power-ups', () => {
  it('gives a magnet 8 seconds and a 250px collection reach', () => {
    expect(POWERUP_SECONDS.magnet).toBe(8);
    expect(pickupReach('magnet', true)).toBe(250);
    expect(pickupReach('magnet', false)).toBe(42);
  });
  it('gives a shield 10 seconds and consumes it on one impact', () => {
    expect(POWERUP_SECONDS.shield).toBe(10);
    expect(shieldImpact(6)).toEqual({ blocked: true, remaining: 0 });
    expect(shieldImpact(0).blocked).toBe(false);
  });
  it('gives a speed boost 6 seconds', () => {
    expect(POWERUP_SECONDS.boost).toBe(6);
  });
  it('ends two-heart health after exactly two unprotected hits, never below zero', () => {
    expect(loseHeart(2)).toBe(1);
    expect(loseHeart(loseHeart(2))).toBe(0);
    expect(loseHeart(0)).toBe(0);
  });
  it('makes the daily chest available on a new local calendar day', () => {
    expect(canClaimDaily('2026-12-11', new Date(2026, 11, 11, 23, 59))).toBe(false);
    expect(canClaimDaily('2026-12-11', new Date(2026, 11, 12, 0, 1))).toBe(true);
  });
  it('pays the daily chest exactly 50 coins, only once', () => {
    useGameStore.setState({ coins: 100, rewardDay: '' });
    expect(DAILY_REWARD_COINS).toBe(50);
    expect(useGameStore.getState().claimDailyReward()).toBe(true);
    expect(useGameStore.getState().coins).toBe(150);
    expect(useGameStore.getState().claimDailyReward()).toBe(false);
    expect(useGameStore.getState().coins).toBe(150);
  });
  it('buys and equips each new outfit without changing other ownership', () => {
    for (const [id, price] of [['chef', 300], ['astronaut', 800], ['hero', 1000], ['jebba', 450]] as const) {
      useGameStore.setState({ coins: price, equippedSkin: 'classic', ownedSkins: ['classic'] });
      expect(useGameStore.getState().buySkin(id)).toBe(true);
      expect(useGameStore.getState().coins).toBe(0);
      expect(useGameStore.getState().equippedSkin).toBe(id);
      expect(useGameStore.getState().ownedSkins).toEqual(['classic', id]);
    }
  });
  it('rejects an unaffordable skin and equipping an unowned skin', () => {
    useGameStore.setState({ coins: 299, equippedSkin: 'classic', ownedSkins: ['classic'] });
    expect(useGameStore.getState().buySkin('chef')).toBe(false);
    useGameStore.getState().equipSkin('chef');
    expect(useGameStore.getState().equippedSkin).toBe('classic');
    expect(useGameStore.getState().coins).toBe(299);
  });
});
describe('near-miss clearance', () => {
  const player = { x: 100, y: 100, w: 64, h: 114 };
  it('recognises a narrow clearance above an overlapping obstacle', () => {
    expect(isNearMissClearance(player, { x: 150, y: 214, w: 100, h: 100 })).toBe(true);
    expect(isNearMissClearance(player, { x: 150, y: 238, w: 100, h: 100 })).toBe(true);
  });
  it('does not celebrate a collision', () => {
    expect(isNearMissClearance(player, { x: 150, y: 213, w: 100, h: 100 })).toBe(false);
  });
  it('ignores a high jump or an obstacle that has not reached the runner', () => {
    expect(isNearMissClearance(player, { x: 150, y: 239, w: 100, h: 100 })).toBe(false);
    expect(isNearMissClearance(player, { x: 165, y: 220, w: 100, h: 100 })).toBe(false);
  });
});
