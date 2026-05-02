import { Pause, Play, Home, Coins } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GameCanvas } from "@/components/GameCanvas";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import type { GameEventKey } from "@/game/engine";

interface Props {
  onExit: () => void;
  onGameOver: (score: number, coins: number) => void;
}

const COUNTDOWN_SECONDS = 3; // 3 - 2 - 1 - GO! (1s each, then "GO!" briefly)

export function PlayScreen({ onExit, onGameOver }: Props) {
  const { t } = useT();
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [paused, setPaused] = useState(false);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [event, setEvent] = useState<{ key: Exclude<GameEventKey, null>; id: number } | null>(null);
  const [showHint, setShowHint] = useState(true);
  const high = useGameStore((s) => s.highScore);
  const eventIdRef = useRef(0);

  // Pre-game countdown overlaid on the LIVE world (Rjab runs, scenery scrolls,
  // but no obstacles spawn until we hit 0). Pauses while the game is paused.
  useEffect(() => {
    if (paused) return;
    if (countdown <= -1) return;
    sfx.click();
    const t = window.setTimeout(() => setCountdown((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [countdown, paused]);

  useEffect(() => {
    const tm = setTimeout(() => setShowHint(false), 3000);
    return () => clearTimeout(tm);
  }, []);

  const spawnEnabled = countdown <= -1;
  const countdownLabel = countdown > 0 ? String(countdown) : countdown === 0 ? "GO!" : null;

  return (
    <div className="absolute inset-0 overflow-hidden">
      <GameCanvas
        paused={paused}
        spawnEnabled={spawnEnabled}
        onScore={(s, c) => { setScore(s); setCoins(c); }}
        onEvent={(e) => {
          eventIdRef.current += 1;
          setEvent({ key: e, id: eventIdRef.current });
          setTimeout(() => setEvent((cur) => cur?.id === eventIdRef.current ? null : cur), 2000);
        }}
        onGameOver={onGameOver}
      />

      {/* In-game countdown overlay (over the live, scrolling world) */}
      {countdownLabel && !paused && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div
            key={countdown}
            className="title-pop text-[8rem] sm:text-[12rem] leading-none text-primary-foreground drop-shadow-[0_8px_0_rgba(0,0,0,0.55)] animate-pop-in"
            style={{ WebkitTextStroke: "3px hsl(var(--foreground))" }}
          >
            {countdownLabel}
          </div>
        </div>
      )}
      {/* HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3">
        <div className="pointer-events-auto flex flex-col gap-2">
          <button
            onClick={() => { sfx.click(); setPaused(true); }}
            className="btn-pop bg-card text-foreground !px-3 !py-2"
            aria-label="pause"
          >
            <Pause className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="rounded-2xl border-2 border-foreground bg-card/90 px-4 py-1.5 text-2xl font-black tabular-nums shadow-soft">
            {score}<span className="text-sm text-muted-foreground">{t.meters}</span>
          </div>
          <div className="flex gap-1.5">
            <span className="chip !py-0.5 text-xs"><Coins className="h-3 w-3 text-accent" /> {coins}</span>
            {high > 0 && <span className="chip !py-0.5 text-xs">🏆 {high}</span>}
          </div>
        </div>
      </div>

      {/* Event toast */}
      {event && (
        <div key={event.id} className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 animate-bark">
          <div className="panel !py-2 !px-5 !rounded-full bg-accent text-accent-foreground text-base font-black whitespace-nowrap">
            {t.events[event.key]}
          </div>
        </div>
      )}

      {/* Controls hint */}
      {showHint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-12 z-10 flex flex-col items-center gap-1 text-center animate-pop-in">
          <div className="rounded-full border-2 border-foreground bg-card/95 px-4 py-2 text-sm font-bold shadow-soft">
            👆 {t.tapJump}
          </div>
        </div>
      )}

      {/* Pause overlay */}
      {paused && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-foreground/60 backdrop-blur-sm">
          <div className="panel text-center animate-pop-in">
            <h2 className="title-pop text-5xl">{t.paused}</h2>
            <div className="mt-5 flex gap-3">
              <button onClick={() => { sfx.click(); onExit(); }} className="btn-pop bg-card text-foreground">
                <Home className="h-5 w-5" /> {t.home}
              </button>
              <button onClick={() => { sfx.click(); setPaused(false); }} className="btn-pop bg-primary text-primary-foreground">
                <Play className="h-5 w-5 fill-current" /> {t.resume}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
