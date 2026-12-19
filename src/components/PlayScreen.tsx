import { Pause, Play, Home, Coins, Heart, Magnet, Shield, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GameCanvas } from "@/components/GameCanvas";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import type { GameEventKey } from "@/game/engine";
import { MAX_HEARTS } from "@/game/engine";
import type { PowerUpKind } from "@/game/rules";

interface Props {
  onExit: () => void;
  onGameOver: (score: number, coins: number) => void;
}

export function PlayScreen({ onExit, onGameOver }: Props) {
  const { t } = useT();
  const [score, setScore] = useState(0);
  const [coins, setCoins] = useState(0);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [powerups, setPowerups] = useState<Record<PowerUpKind, number>>({ magnet: 0, shield: 0, boost: 0 });
  const [paused, setPaused] = useState(false);
  const [event, setEvent] = useState<{ key: Exclude<GameEventKey, null>; id: number } | null>(null);
  const [showHint, setShowHint] = useState(true);
  const [nearMiss, setNearMiss] = useState(false);
  const reactionTimeout = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(reactionTimeout.current), []);
  const high = useGameStore((s) => s.highScore);
  const eventIdRef = useRef(0);

  useEffect(() => {
    const tm = setTimeout(() => setShowHint(false), 3000);
    return () => clearTimeout(tm);
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <GameCanvas
        paused={paused}
        onNearMiss={() => {
          clearTimeout(reactionTimeout.current);
          setNearMiss(true);
          reactionTimeout.current = setTimeout(() => setNearMiss(false), 1100);
        }}
        onPowerups={setPowerups}
        onScore={(s, c, h) => { setScore(s); setCoins(c); setHearts(h); }}
        onEvent={(e) => {
          eventIdRef.current += 1;
          setEvent({ key: e, id: eventIdRef.current });
          setTimeout(() => setEvent((cur) => cur?.id === eventIdRef.current ? null : cur), 2000);
        }}
        onGameOver={onGameOver}
      />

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
          <div className="flex items-center gap-1.5">
            <span className="chip !py-0.5 text-xs gap-0.5">
              {Array.from({ length: MAX_HEARTS }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-3.5 w-3.5 ${i < hearts ? "fill-red-500 text-red-500" : "text-muted-foreground/40"}`}
                />
              ))}
            </span>
            <span className="chip !py-0.5 text-xs"><Coins className="h-3 w-3 text-accent" /> {coins}</span>
            {high > 0 && <span className="chip !py-0.5 text-xs">{high}{t.meters}</span>}
          </div>
          <div className="flex flex-wrap justify-end gap-1" aria-live="off">
            {(Object.keys(powerups) as PowerUpKind[]).filter(k => powerups[k] > 0).map(k => {
              const Icon = k === "magnet" ? Magnet : k === "shield" ? Shield : Zap;
              return <span key={k} className="chip !px-2 !py-0.5 text-xs" title={t.powerups[k]}><Icon className="h-3 w-3 text-secondary" /><span>{t.powerups[k]}</span><span className="tabular-nums">{Math.ceil(powerups[k])}s</span></span>;
            })}
          </div>
        </div>
      </div>

      {/* Event toast — anchored to the BOTTOM of the screen so it never covers Toohemi */}
      {event && (
        <div key={event.id} className="pointer-events-none absolute left-1/2 bottom-24 z-20 -translate-x-1/2 w-max max-w-[calc(100%-2rem)]">
          <div className="panel animate-bark !py-2 !px-5 !rounded-full bg-accent text-accent-foreground text-base font-black whitespace-normal text-center">
            {t.events[event.key]}
          </div>
        </div>
      )}

      {nearMiss && <div role="status" className="pointer-events-none absolute inset-x-0 bottom-36 z-20 flex justify-center"><span className="chip bg-secondary text-secondary-foreground animate-pop-in">{t.nearMiss}</span></div>}

      {/* Controls hint */}
      {showHint && (
        <div className="pointer-events-none absolute inset-x-0 bottom-12 z-10 flex flex-col items-center gap-1 text-center animate-pop-in">
          <div className="rounded-full border-2 border-foreground bg-card/95 px-4 py-2 text-sm font-bold shadow-soft">
            {t.tapJump}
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
