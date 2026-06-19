import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "./i18n";
import type { Difficulty, GameSettings } from "./engine";

export type SkinId = "classic" | "football" | "groom" | "tourist";

export const SKINS: { id: SkinId; price: number; tint: string }[] = [
  { id: "classic", price: 0, tint: "" },
  { id: "football", price: 200, tint: "hue-rotate(-20deg) saturate(1.4)" },
  { id: "groom", price: 600, tint: "saturate(0) brightness(1.4) contrast(1.1)" },
  { id: "tourist", price: 1200, tint: "hue-rotate(80deg) saturate(1.2)" },
];

interface GameStoreState {
  lang: Lang;
  coins: number;
  highScore: number;
  ownedSkins: SkinId[];
  equippedSkin: SkinId;
  muted: boolean;
  // gameplay settings
  difficulty: Difficulty;
  sensitivity: number; // 0.6 to 1.6 — lower = easier swipe
  reducedFx: boolean;
  vibrate: boolean;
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
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      lang: "en",
      coins: 0,
      highScore: 0,
      ownedSkins: ["classic"],
      equippedSkin: "classic",
      muted: false,
      difficulty: "normal",
      sensitivity: 1.0,
      reducedFx: false,
      vibrate: true,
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
    }),
    {
      name: "ejrii-rjab-store",
      version: 3,
      migrate: (state: unknown, _version) => {
        const s = (state ?? {}) as { lang?: string };
        if (!s.lang || !["en", "fr", "ar"].includes(s.lang)) s.lang = "en";
        return s as never;
      },
    }
  )
);

export function getEngineSettings(): GameSettings {
  const s = useGameStore.getState();
  return { difficulty: s.difficulty, sensitivity: s.sensitivity, reducedFx: s.reducedFx, vibrate: s.vibrate };
}
