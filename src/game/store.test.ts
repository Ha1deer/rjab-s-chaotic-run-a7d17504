import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "./store";

beforeEach(() => {
  localStorage.clear();
  useGameStore.setState({ achievements: [], lifetimeCoins: 0, totalRuns: 0, dailyDay: "", dailyMissions: [] });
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