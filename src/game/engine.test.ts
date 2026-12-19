import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GameEngine } from './engine';

vi.mock('./audio', () => ({ sfx: new Proxy({}, { get: () => vi.fn() }) }));
type EngineProbe = {
  hearts: number; hurtTimer: number; running: boolean; activeEvent: string | null;
  dogX: number; powerTimers: { shield: number; magnet: number; boost: number };
  powerups: { x: number; y: number; kind: string }[];
  peels: { x: number; touched: boolean }[]; coins: { x: number; y: number; collected: boolean }[];
  obstacles: { x: number; y: number; w: number; h: number; img: HTMLImageElement; nearClearance?: boolean; reacted?: boolean; hit?: boolean }[];
  nearMissTimer: number;
  slipTimer: number; py: number; px: number; groundY: number;
  hit(): void; drawDog(): void; handleCollisions(): void;
};
function setup() {
  const gradient = { addColorStop: vi.fn() };
  const scale = vi.fn();
  const ctx = new Proxy({ scale }, { get: (target, key) => key === 'scale' ? target.scale : String(key).startsWith('create') ? () => gradient : vi.fn() });
  const canvas = document.createElement('canvas');
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({ width: 394, height: 732 } as DOMRect);
  const over = vi.fn();
  const engine = new GameEngine(canvas, { onScore: vi.fn(), onEvent: vi.fn(), onGameOver: over, getSkinFilter: () => '', getSettings: () => ({ difficulty: 'normal', sensitivity: 1, reducedFx: true, vibrate: false }) });
  return { engine, probe: engine as unknown as EngineProbe, over, scale };
}
beforeEach(() => { vi.restoreAllMocks(); });
describe('engine regression rules', () => {
  it('ends the run on the second hit', () => {
    const { probe, over } = setup();
    probe.hearts = 2;
    probe.hit();
    expect(probe.hearts).toBe(1);
    expect(over).not.toHaveBeenCalled();
    probe.hit();
    expect(probe.hearts).toBe(0);
    expect(over).toHaveBeenCalledOnce();
  });
  it('blocks one hit with the shield without losing a heart', () => {
    const { probe, over } = setup();
    probe.powerTimers.shield = 10;
    probe.hit();
    expect(probe.hearts).toBe(2);
    expect(probe.powerTimers.shield).toBe(0);
    expect(over).not.toHaveBeenCalled();
  });
  it('keeps the dog facing right during the cat event', () => {
    const { probe, scale } = setup();
    probe.activeEvent = 'cat';
    probe.dogX = -20;
    probe.drawDog();
    expect(scale.mock.calls.some(([x]) => x < 0)).toBe(false);
  });
  it('does not create a second animation loop on a redundant resume', () => {
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    const { engine, probe } = setup();
    probe.running = true;
    engine.resume();
    expect(raf).not.toHaveBeenCalled();
    engine.stop();
  });
  it('collects a coin 150px away only when the magnet is active', () => {
    const { probe } = setup();
    probe.py = probe.groundY - 132;
    const coin = { x: probe.px + 54 + 150, y: probe.py + 67, collected: false };
    probe.coins = [coin];
    probe.handleCollisions();
    expect(coin.collected).toBe(false);
    probe.powerTimers.magnet = 8;
    probe.handleCollisions();
    expect(coin.collected).toBe(true);
  });
  it('makes a grounded banana slip funny without taking a heart', () => {
    const { probe } = setup();
    probe.py = probe.groundY - 132;
    const peel = { x: probe.px + 54, touched: false };
    probe.peels = [peel];
    probe.handleCollisions();
    expect(peel.touched).toBe(true);
    expect(probe.slipTimer).toBe(0.8);
    expect(probe.hearts).toBe(2);
  });
});
describe('near-miss reactions', () => {
  it('reacts once after a narrow clean clearance without changing hearts', () => {
    const { probe } = setup();
    probe.py = 100;
    const o = { x: probe.px + 60, y: 229, w: 100, h: 100, img: new Image() };
    probe.obstacles = [o];
    probe.handleCollisions();
    expect(probe.nearMissTimer).toBe(0);
    o.x = probe.px - 100;
    probe.handleCollisions();
    expect(probe.nearMissTimer).toBe(1.1);
    expect(probe.hearts).toBe(2);
    probe.nearMissTimer = 0;
    probe.handleCollisions();
    expect(probe.nearMissTimer).toBe(0);
  });
  it('never celebrates an obstacle that hit the runner', () => {
    const { probe } = setup();
    probe.py = 100;
    const o = { x: probe.px + 60, y: 200, w: 100, h: 100, img: new Image(), nearClearance: true };
    probe.obstacles = [o];
    probe.handleCollisions();
    expect(probe.hearts).toBe(1);
    probe.hurtTimer = 0;
    o.x = probe.px - 100;
    probe.handleCollisions();
    expect(probe.nearMissTimer).toBe(0);
  });
});
