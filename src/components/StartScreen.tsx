import { Coins, Trophy, Volume2, VolumeX, Languages, Play, Target, ShoppingBag } from "lucide-react";
import skylineImg from "@/assets/menu-skyline.jpg";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

interface Props {
  onPlay: () => void;
  onSettings: () => void;
  onMissions: () => void;
  onStore: () => void;
}

export function StartScreen({ onPlay, onSettings, onMissions, onStore }: Props) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const high = useGameStore((s) => s.highScore);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const dailyMissions = useGameStore((s) => s.dailyMissions);
  const readyCount = dailyMissions.filter((m) => !m.claimed && m.progress >= m.target).length;

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center animate-menu-pan"
        style={{ backgroundImage: `url(${skylineImg})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#2d1b4e]/55 via-transparent to-[#0a0512]/70" />
      <div className="pointer-events-none absolute inset-0 [box-shadow:inset_0_0_140px_60px_rgba(10,5,20,0.55)]" />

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

      <main className="relative z-10 flex flex-1 flex-col items-center justify-end pb-16 px-6 text-center">
        <h1 className="title-pop text-6xl sm:text-8xl md:text-9xl leading-none animate-pop-in drop-shadow-[0_8px_0_rgba(0,0,0,0.55)]">
          {t.title}
        </h1>
        <p className="mt-4 max-w-md text-base sm:text-xl font-bold text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.7)]">
          {t.tagline}
        </p>

        <button
          onClick={() => { sfx.click(); onPlay(); }}
          className="btn-pop mt-6 bg-primary text-primary-foreground text-3xl !px-8 !py-4 shadow-[0_10px_0_rgba(0,0,0,0.35)] animate-pop-in"
        >
          <Play className="h-8 w-8 fill-current" />
          {t.play}
        </button>

      </main>

      <footer className="relative z-10 flex items-center justify-center gap-3 p-5">
        <button
          onClick={() => { sfx.click(); onMissions(); }}
          className="btn-pop bg-accent text-accent-foreground relative h-12 w-12 !p-0 justify-center"
          aria-label={t.dailyMissions}
        >
          <Target className="h-5 w-5" />
          {readyCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 h-5 w-5 rounded-full bg-primary text-primary-foreground border-2 border-foreground grid place-items-center text-[10px] font-black">
              {readyCount}
            </span>
          )}
        </button>
        <button
          onClick={() => { sfx.click(); onStore(); }}
          className="btn-pop bg-primary text-primary-foreground h-12 w-12 !p-0 justify-center"
          aria-label={t.shop}
        >
          <ShoppingBag className="h-5 w-5" />
        </button>
        <button
          onClick={() => { sfx.click(); onSettings(); }}
          className="btn-pop bg-secondary text-secondary-foreground h-12 w-12 !p-0 justify-center"
          aria-label={t.settings}
        >
          <Languages className="h-5 w-5" />
        </button>
      </footer>
    </div>
  );
}
