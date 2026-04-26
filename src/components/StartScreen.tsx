import { Coins, Trophy, Volume2, VolumeX, Languages, Store, Play } from "lucide-react";
import { useEffect, useState } from "react";
import rjab1 from "@/assets/rjab-run-1.png";
import rjab2 from "@/assets/rjab-run-2.png";
import rjab3 from "@/assets/rjab-run-3.png";
import rjab4 from "@/assets/rjab-run-4.png";
import rjab5 from "@/assets/rjab-run-5.png";
import rjab6 from "@/assets/rjab-run-6.png";
import rjab7 from "@/assets/rjab-run-7.png";
import rjab8 from "@/assets/rjab-run-8.png";
import rjab9 from "@/assets/rjab-run-9.png";
import rjab10 from "@/assets/rjab-run-10.png";
import rjab11 from "@/assets/rjab-run-11.png";
import rjab12 from "@/assets/rjab-run-12.png";
import bgCity from "@/assets/bg-city.jpg";
import { useGameStore, SKINS } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

const FRAMES = [rjab1, rjab2, rjab3, rjab4, rjab5, rjab6, rjab7, rjab8, rjab9, rjab10, rjab11, rjab12];

interface Props {
  onPlay: () => void;
  onShop: () => void;
  onSettings: () => void;
}

export function StartScreen({ onPlay, onShop, onSettings }: Props) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const high = useGameStore((s) => s.highScore);
  const muted = useGameStore((s) => s.muted);
  const equipped = useGameStore((s) => s.equippedSkin);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const [frame, setFrame] = useState(0);
  const skinFilter = SKINS.find((s) => s.id === equipped)?.tint || "";

  useEffect(() => {
    const id = setInterval(() => setFrame((f) => (f + 1) % 12), 70);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      {/* sunset background image */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${bgCity})` }}
      />
      {/* sunset overlay tint */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#2d1b4e]/70 via-[#7a1f5a]/30 to-[#ffd97a]/40" />

      {/* top bar */}
      <header className="relative z-10 flex items-center justify-between px-5 pt-5">
        <div className="flex gap-2">
          <span className="chip"><Coins className="h-4 w-4 text-accent" /> {coins}</span>
          <span className="chip"><Trophy className="h-4 w-4 text-primary" /> {high}{t.meters}</span>
        </div>
        <button
          onClick={() => { sfx.click(); toggleMuted(); }}
          className="chip h-10 w-10 justify-center !p-0"
          aria-label="toggle sound"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </header>

      {/* hero */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h1 className="title-pop text-6xl sm:text-7xl md:text-8xl leading-none animate-pop-in">
          {t.title}
        </h1>
        <p className="mt-4 max-w-md text-lg font-bold text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">
          {t.tagline}
        </p>

        <div className="relative mt-6 h-44 w-44 sm:h-56 sm:w-56">
          <img
            src={FRAMES[frame]}
            alt="Rjab"
            className="h-full w-full object-contain drop-shadow-[0_10px_0_rgba(0,0,0,0.4)] -scale-x-100"
            style={{ filter: skinFilter }}
          />
          {/* shadow under */}
          <div className="absolute -bottom-2 left-1/2 h-4 w-2/3 -translate-x-1/2 rounded-full bg-black/40 blur-md" />
        </div>

        <button
          onClick={() => { sfx.click(); onPlay(); }}
          className="btn-pop mt-6 bg-primary text-primary-foreground text-2xl"
        >
          <Play className="h-7 w-7 fill-current" />
          {t.play}
        </button>
      </main>

      {/* bottom actions */}
      <footer className="relative z-10 flex items-center justify-center gap-3 p-5">
        <button onClick={() => { sfx.click(); onShop(); }} className="btn-pop bg-accent text-accent-foreground">
          <Store className="h-5 w-5" /> {t.shop}
        </button>
        <button onClick={() => { sfx.click(); onSettings(); }} className="btn-pop bg-secondary text-secondary-foreground">
          <Languages className="h-5 w-5" /> {t.settings}
        </button>
      </footer>
    </div>
  );
}
