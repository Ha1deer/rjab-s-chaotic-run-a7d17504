import { Coins, Trophy, Volume2, VolumeX, Languages, Play, Target, Check } from "lucide-react";
import skylineImg from "@/assets/menu-skyline.jpg";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

interface Props {
  onPlay: () => void;
  onSettings: () => void;
}

export function StartScreen({ onPlay, onSettings }: Props) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const high = useGameStore((s) => s.highScore);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const dailyMissions = useGameStore((s) => s.dailyMissions);
  const claimMission = useGameStore((s) => s.claimMission);

  const labelFor = (kind: string, target: number) => {
    const tpl =
      kind === "distance" ? t.missionRun :
      kind === "coins"    ? t.missionCoins :
                            t.missionRuns;
    return tpl.replace("{n}", String(target));
  };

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

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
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

        {/* Daily missions */}
        {dailyMissions.length > 0 && (
          <div className="mt-5 w-full max-w-sm rounded-2xl border-2 border-foreground bg-card/90 p-3 text-left shadow-soft animate-pop-in">
            <div className="flex items-center gap-2 mb-2 text-sm font-black uppercase">
              <Target className="h-4 w-4 text-primary" /> {t.dailyMissions}
            </div>
            <ul className="space-y-2">
              {dailyMissions.map((m) => {
                const pct = Math.min(100, (m.progress / m.target) * 100);
                const ready = m.progress >= m.target && !m.claimed;
                return (
                  <li key={m.id} className="rounded-xl border border-foreground/30 bg-background/60 p-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="truncate">{labelFor(m.kind, m.target)}</span>
                      <span className="inline-flex items-center gap-1 text-accent-foreground/80">
                        <Coins className="h-3 w-3 text-accent" />{m.reward}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-foreground/15 overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                      <span>{Math.min(m.progress, m.target)} / {m.target}</span>
                      {m.claimed ? (
                        <span className="inline-flex items-center gap-1 text-primary"><Check className="h-3 w-3" />{t.claimed}</span>
                      ) : ready ? (
                        <button
                          onClick={() => { sfx.coin(); claimMission(m.id); }}
                          className="rounded-full border-2 border-foreground bg-accent px-2 py-0.5 text-[11px] font-black text-accent-foreground"
                        >
                          {t.claim}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </main>

      <footer className="relative z-10 flex items-center justify-center gap-3 p-5">
        <button onClick={() => { sfx.click(); onSettings(); }} className="btn-pop bg-secondary text-secondary-foreground">
          <Languages className="h-5 w-5" /> {t.settings}
        </button>
      </footer>
    </div>
  );
}
