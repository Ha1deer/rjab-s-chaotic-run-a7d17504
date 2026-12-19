import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "./i18n";
import type { Difficulty, GameSettings } from "./engine";
import { DAILY_REWARD_COINS, canClaimDaily, rewardDay } from "./rules";

export type SkinId = "classic" | "football" | "groom" | "tourist" | "chef" | "astronaut" | "hero" | "jebba";

export const SKINS: { id: SkinId; price: number; tint: string }[] = [
  { id: "classic", price: 0, tint: "" },
  { id: "football", price: 200, tint: "hue-rotate(-20deg) saturate(1.4)" },
  { id: "groom", price: 600, tint: "saturate(0) brightness(1.4) contrast(1.1)" },
  { id: "tourist", price: 1200, tint: "" },
  { id: "chef", price: 300, tint: "" },
  { id: "astronaut", price: 800, tint: "" },
  { id: "hero", price: 1000, tint: "" },
  { id: "jebba", price: 450, tint: "" },
];

// ---------------- Missions ----------------
export type MissionKind = "distance" | "coins" | "runs";
export interface MissionTemplate {
  id: string;
  kind: MissionKind;
  target: number;
  reward: number;
}
export const MISSION_POOL: MissionTemplate[] = [
  { id: "d250", kind: "distance", target: 250, reward: 30 },
  { id: "d600", kind: "distance", target: 600, reward: 80 },
  { id: "d1200", kind: "distance", target: 1200, reward: 200 },
  { id: "c25", kind: "coins", target: 25, reward: 40 },
  { id: "c75", kind: "coins", target: 75, reward: 120 },
  { id: "r3", kind: "runs", target: 3, reward: 50 },
  { id: "r6", kind: "runs", target: 6, reward: 140 },
];

export interface Mission {
  id: string;
  kind: MissionKind;
  target: number;
  reward: number;
  progress: number;
  claimed: boolean;
}

// ---------------- Achievements ----------------
export interface Achievement {
  id: string;
  label: string;
  desc: string;
}
export const ACHIEVEMENTS: Achievement[] = [
  { id: "first_steps", label: "First Steps",  desc: "Finish your first run" },
  { id: "sprinter",    label: "Sprinter",     desc: "Reach 500m in one run" },
  { id: "marathon",    label: "Marathon",     desc: "Reach 1500m in one run" },
  { id: "legend",      label: "Legend",       desc: "Reach 3000m in one run" },
  { id: "coin_hoarder",label: "Coin Hoarder", desc: "Earn 200 coins total" },
  { id: "tycoon",      label: "Tycoon",       desc: "Earn 1000 coins total" },
  { id: "regular",     label: "Regular",      desc: "Play 10 runs" },
  { id: "addict",      label: "Addicted",     desc: "Play 30 runs" },
  { id: "warm_up", label: "Warming Up", desc: "Reach 250m in one run" },
  { id: "kilometer", label: "Kilometer Club", desc: "Reach 1000m in one run" },
  { id: "road_runner", label: "Road Runner", desc: "Reach 2000m in one run" },
  { id: "unstoppable", label: "Unstoppable", desc: "Reach 5000m in one run" },
  { id: "pocket_money", label: "Pocket Money", desc: "Earn 50 coins total" },
  { id: "treasure_hunter", label: "Treasure Hunter", desc: "Earn 2500 coins total" },
  { id: "gold_vault", label: "Gold Vault", desc: "Earn 5000 coins total" },
  { id: "getting_started", label: "Getting Into It", desc: "Play 5 runs" },
  { id: "dedicated", label: "Dedicated Runner", desc: "Play 50 runs" },
  { id: "century", label: "Century Runner", desc: "Play 100 runs" },
  { id: "coin_rush", label: "Coin Rush", desc: "Collect 50 coins in one run" },
  { id: "jackpot", label: "Jackpot", desc: "Collect 100 coins in one run" },
];

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function rollDailyMissions(): Mission[] {
  // pick 3 distinct templates pseudo-randomly per day
  const day = todayStr();
  let seed = 0;
  for (let i = 0; i < day.length; i++) seed = (seed * 31 + day.charCodeAt(i)) >>> 0;
  const pool = [...MISSION_POOL];
  const picks: MissionTemplate[] = [];
  while (picks.length < 3 && pool.length) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const idx = seed % pool.length;
    picks.push(pool.splice(idx, 1)[0]);
  }
  return picks.map((p) => ({ ...p, progress: 0, claimed: false }));
}

export interface RunSummary { distance: number; coins: number; at: string }

interface GameStoreState {
  totalDistance: number;
  trackedRuns: number;
  bestRunCoins: number;
  recentRuns: RunSummary[];
  lang: Lang;
  rewardDay: string;
  claimDailyReward: () => boolean;
  coins: number;
  highScore: number;
  ownedSkins: SkinId[];
  equippedSkin: SkinId;
  muted: boolean;
  // gameplay settings
  difficulty: Difficulty;
  sensitivity: number;
  reducedFx: boolean;
  vibrate: boolean;
  // progression
  lifetimeCoins: number;
  totalRuns: number;
  achievements: string[];
  dailyDay: string;
  dailyMissions: Mission[];
  // actions
  setLang: (l: Lang) => void;
  addCoins: (n: number) => void;
  setHighScore: (n: number) => void;
  buySkin: (id: SkinId) => boolean;
  equipSkin: (id: SkinId) => void;
  toggleMuted: () => void;
  setDifficulty: (d: Difficulty) => void;
  setSensitivity: (n: number) => void;
  setReducedFx: (v: boolean) => void;
  setVibrate: (v: boolean) => void;
  ensureDaily: () => void;
  recordRun: (distance: number, coins: number) => { unlocked: string[] };
  claimMission: (id: string) => boolean;
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      totalDistance: 0,
      trackedRuns: 0,
      bestRunCoins: 0,
      recentRuns: [],
      lang: "en",
      rewardDay: "",
      claimDailyReward: () => {
        if (!canClaimDaily(get().rewardDay)) return false;
        set({ coins: get().coins + DAILY_REWARD_COINS, rewardDay: rewardDay() });
        return true;
      },
      coins: 0,
      highScore: 0,
      ownedSkins: ["classic"],
      equippedSkin: "classic",
      muted: false,
      difficulty: "normal",
      sensitivity: 1.0,
      reducedFx: false,
      vibrate: true,
      lifetimeCoins: 0,
      totalRuns: 0,
      achievements: [],
      dailyDay: "",
      dailyMissions: [],
      setLang: (lang) => set({ lang }),
      addCoins: (n) => set((s) => ({ coins: s.coins + n })),
      setHighScore: (n) => set((s) => ({ highScore: Math.max(s.highScore, n) })),
      buySkin: (id) => {
        const skin = SKINS.find((s) => s.id === id);
        if (!skin) return false;
        const { coins, ownedSkins } = get();
        if (ownedSkins.includes(id)) return true;
        if (coins < skin.price) return false;
        set({ coins: coins - skin.price, ownedSkins: [...ownedSkins, id], equippedSkin: id });
        return true;
      },
      equipSkin: (id) => {
        if (get().ownedSkins.includes(id)) set({ equippedSkin: id });
      },
      toggleMuted: () => set((s) => ({ muted: !s.muted })),
      setDifficulty: (difficulty) => set({ difficulty }),
      setSensitivity: (sensitivity) => set({ sensitivity }),
      setReducedFx: (reducedFx) => set({ reducedFx }),
      setVibrate: (vibrate) => set({ vibrate }),
      ensureDaily: () => {
        const today = todayStr();
        if (get().dailyDay !== today || get().dailyMissions.length === 0) {
          set({ dailyDay: today, dailyMissions: rollDailyMissions() });
        }
      },
      recordRun: (distance, coins) => {
        const s = get();
        const today = todayStr();
        const missions =
          s.dailyDay === today && s.dailyMissions.length
            ? s.dailyMissions.map((m) => ({ ...m }))
            : rollDailyMissions();
        for (const m of missions) {
          if (m.claimed) continue;
          if (m.kind === "distance") m.progress = Math.max(m.progress, distance);
          else if (m.kind === "coins") m.progress = Math.min(m.target, s.lifetimeCoins + coins);
          else if (m.kind === "runs") m.progress = Math.min(m.target, s.totalRuns + 1);
        }
        const lifetimeCoins = s.lifetimeCoins + coins;
        const totalRuns = s.totalRuns + 1;
        // achievements
        const owned = new Set(s.achievements);
        const ctx = { distance, lifetimeCoins, totalRuns };
        const checks: Record<string, boolean> = {
          first_steps: ctx.totalRuns >= 1,
          sprinter: ctx.distance >= 500,
          marathon: ctx.distance >= 1500,
          legend: ctx.distance >= 3000,
          coin_hoarder: ctx.lifetimeCoins >= 200,
          tycoon: ctx.lifetimeCoins >= 1000,
          regular: ctx.totalRuns >= 10,
          addict: ctx.totalRuns >= 30,
          warm_up: ctx.distance >= 250,
          kilometer: ctx.distance >= 1000,
          road_runner: ctx.distance >= 2000,
          unstoppable: ctx.distance >= 5000,
          pocket_money: ctx.lifetimeCoins >= 50,
          treasure_hunter: ctx.lifetimeCoins >= 2500,
          gold_vault: ctx.lifetimeCoins >= 5000,
          getting_started: ctx.totalRuns >= 5,
          dedicated: ctx.totalRuns >= 50,
          century: ctx.totalRuns >= 100,
          coin_rush: coins >= 50,
          jackpot: coins >= 100,
        };
        const unlocked: string[] = [];
        for (const a of ACHIEVEMENTS) {
          if (!owned.has(a.id) && checks[a.id]) {
            unlocked.push(a.id);
            owned.add(a.id);
          }
        }
        set({
          lifetimeCoins,
          totalRuns,
          totalDistance: (s.totalDistance ?? 0) + distance,
          trackedRuns: (s.trackedRuns ?? 0) + 1,
          bestRunCoins: Math.max(s.bestRunCoins ?? 0, coins),
          recentRuns: [{ distance, coins, at: new Date().toISOString() }, ...(s.recentRuns ?? [])].slice(0, 8),
          dailyDay: today,
          dailyMissions: missions,
          achievements: Array.from(owned),
        });
        return { unlocked };
      },
      claimMission: (id) => {
        const s = get();
        const m = s.dailyMissions.find((x) => x.id === id);
        if (!m || m.claimed || m.progress < m.target) return false;
        set({
          coins: s.coins + m.reward,
          dailyMissions: s.dailyMissions.map((x) =>
            x.id === id ? { ...x, claimed: true } : x
          ),
        });
        return true;
      },
    }),
    {
      name: "ejrii-rjab-store",
      version: 5,
      migrate: (state: unknown, _version) => {
        const s = (state ?? {}) as Partial<GameStoreState> & { lang?: string };
        if (!s.lang || !["en", "fr", "ar"].includes(s.lang)) s.lang = "en";
        s.totalDistance ??= 0;
        s.trackedRuns ??= 0;
        s.bestRunCoins ??= 0;
        s.recentRuns ??= [];
        s.lifetimeCoins ??= s.coins ?? 0;
        s.totalRuns ??= 0;
        s.achievements ??= [];
        s.dailyDay ??= "";
        s.dailyMissions ??= [];
        return s as never;
      },
    }
  )
);

export function getEngineSettings(): GameSettings {
  const s = useGameStore.getState();
  return { difficulty: s.difficulty, sensitivity: s.sensitivity, reducedFx: s.reducedFx, vibrate: s.vibrate };
}
