import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "./i18n";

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
  setLang: (l: Lang) => void;
  addCoins: (n: number) => void;
  setHighScore: (n: number) => void;
  buySkin: (id: SkinId) => boolean;
  equipSkin: (id: SkinId) => void;
  toggleMuted: () => void;
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      lang: "derja",
      coins: 0,
      highScore: 0,
      ownedSkins: ["classic"],
      equippedSkin: "classic",
      muted: false,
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
    }),
    { name: "ejrii-rjab-store" }
  )
);
