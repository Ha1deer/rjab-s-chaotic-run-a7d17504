import { Coins, Trophy, Volume2, VolumeX, Languages, Store, Play } from "lucide-react";
import rjabRun from "@/assets/rjab-run.png";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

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
  const toggleMuted = useGameStore((s) => s.toggleMuted);

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-gradient-sky">
      {/* sun */}
      <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-accent/80 blur-2xl" />
      <div className="absolute top-10 right-10 h-32 w-32 rounded-full bg-accent shadow-soft" />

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
        <p className="mt-4 max-w-md text-lg font-bold text-foreground/85">
          {t.tagline}
        </p>

        <div className="relative mt-6 h-44 w-44 sm:h-56 sm:w-56">
          <img
            src={rjabRun}
            alt="Rjab"
            className="h-full w-full object-contain drop-shadow-[0_10px_0_hsl(230_35%_12%/.4)] animate-float"
          />
        </div>

        <button
          onClick={() => { sfx.click(); onPlay(); }}
          className="btn-pop mt-4 bg-primary text-primary-foreground text-2xl"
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
