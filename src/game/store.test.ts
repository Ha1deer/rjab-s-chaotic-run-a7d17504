import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "./store";

beforeEach(() => {
  localStorage.clear();
  useGameStore.setState({ totalDistance: 0, trackedRuns: 0, bestRunCoins: 0, recentRuns: [], achievements: [], lifetimeCoins: 0, totalRuns: 0, dailyDay: "", dailyMissions: [] });
});

describe("new achievements", () => {
  it.each([
    ["warm_up", 250],
    ["kilometer", 1000],
    ["road_runner", 2000],
    ["unstoppable", 5000],
  ])("unlocks %s at %i meters, not before", (id, target) => {
    expect(useGameStore.getState().recordRun(Number(target) - 1, 0).unlocked).not.toContain(id);
    expect(useGameStore.getState().recordRun(Number(target), 0).unlocked).toContain(id);
  });

  it.each([
    ["pocket_money", 50],
    ["treasure_hunter", 2500],
    ["gold_vault", 5000],
  ])("unlocks %s at %i lifetime coins, including coins already earned", (id, target) => {
    useGameStore.setState({ lifetimeCoins: Number(target) - 2 });
    expect(useGameStore.getState().recordRun(0, 1).unlocked).not.toContain(id);
    expect(useGameStore.getState().recordRun(0, 1).unlocked).toContain(id);
  });

  it.each([
    ["getting_started", 5],
    ["dedicated", 50],
    ["century", 100],
  ])("unlocks %s on run %i, not before", (id, target) => {
    useGameStore.setState({ totalRuns: Number(target) - 2 });
    expect(useGameStore.getState().recordRun(0, 0).unlocked).not.toContain(id);
    expect(useGameStore.getState().recordRun(0, 0).unlocked).toContain(id);
  });

  it.each([["coin_rush", 50], ["jackpot", 100]])("unlocks %s only with %i coins in a single run", (id, target) => {
    expect(useGameStore.getState().recordRun(0, Number(target) - 1).unlocked).not.toContain(id);
    expect(useGameStore.getState().recordRun(0, Number(target) - 1).unlocked).not.toContain(id);
    expect(useGameStore.getState().recordRun(0, Number(target)).unlocked).toContain(id);
  });

  it("saves new achievements and never announces the same unlock twice", () => {
    expect(useGameStore.getState().recordRun(250, 0).unlocked).toContain("warm_up");
    const saved = JSON.parse(localStorage.getItem("ejrii-rjab-store") ?? "{}");
    expect(saved.state.achievements).toContain("warm_up");
    expect(useGameStore.getState().recordRun(250, 0).unlocked).not.toContain("warm_up");
  });
});
describe('offline run statistics', () => {
  it('adds distance, keeps the best coin run, and lists newest runs first', () => {
    const store = useGameStore.getState;
    store().recordRun(250, 30);
    store().recordRun(100, 12);
    expect(store().totalDistance).toBe(350);
    expect(store().trackedRuns).toBe(2);
    expect(store().bestRunCoins).toBe(30);
    expect(store().recentRuns.map(r => r.distance)).toEqual([100, 250]);
  });
  it('keeps only the eight latest runs and saves totals after reopening', async () => {
    for (let i = 1; i <= 10; i++) useGameStore.getState().recordRun(i * 10, i);
    expect(useGameStore.getState().recentRuns.map(r => r.distance)).toEqual([100, 90, 80, 70, 60, 50, 40, 30]);
    const saved = localStorage.getItem('ejrii-rjab-store')!;
    useGameStore.setState({ totalDistance: 0, trackedRuns: 0, recentRuns: [] });
    localStorage.setItem('ejrii-rjab-store', saved);
    await useGameStore.persist.rehydrate();
    expect(useGameStore.getState().totalDistance).toBe(550);
    expect(useGameStore.getState().trackedRuns).toBe(10);
    expect(useGameStore.getState().recentRuns).toHaveLength(8);
  });
  it('preserves old records without inventing missing past distances', async () => {
    localStorage.setItem('ejrii-rjab-store', JSON.stringify({ version: 4, state: { highScore: 700, totalRuns: 12, lifetimeCoins: 340, coins: 100 } }));
    await useGameStore.persist.rehydrate();
    expect(useGameStore.getState().highScore).toBe(700);
    expect(useGameStore.getState().totalRuns).toBe(12);
    expect(useGameStore.getState().lifetimeCoins).toBe(340);
    expect(useGameStore.getState().totalDistance).toBe(0);
    expect(useGameStore.getState().trackedRuns).toBe(0);
    expect(useGameStore.getState().recentRuns).toEqual([]);
  });
});
