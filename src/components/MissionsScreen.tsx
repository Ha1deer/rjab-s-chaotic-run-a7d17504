import { ArrowLeft, Coins, Target, Trophy, Check, Lock } from "lucide-react";
import { useGameStore, ACHIEVEMENTS } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

interface Props {
  onBack: () => void;
}

export function MissionsScreen({ onBack }: Props) {
  const { t } = useT();
  const dailyMissions = useGameStore((s) => s.dailyMissions);
  const claimMission = useGameStore((s) => s.claimMission);
  const achievements = useGameStore((s) => s.achievements);

  const labelFor = (kind: string, target: number) => {
    const tpl =
      kind === "distance" ? t.missionRun :
      kind === "coins"    ? t.missionCoins :
                            t.missionRuns;
    return tpl.replace("{n}", String(target));
  };

  const unlockedSet = new Set(achievements);

  return (
    <div className="absolute inset-0 flex flex-col bg-background overflow-y-auto">
      <header className="sticky top-0 z-10 flex items-center gap-3 bg-background/95 backdrop-blur px-5 py-4 border-b-2 border-foreground/10">
        <button onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-secondary text-secondary-foreground !px-3 !py-2">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="title-pop text-2xl">{t.dailyMissions}</h1>
      </header>

      <main className="flex-1 px-5 py-4 space-y-6">
        {/* Daily missions */}
        <section>
          <div className="flex items-center gap-2 mb-3 text-sm font-black uppercase">
            <Target className="h-4 w-4 text-primary" /> {t.dailyMissions}
          </div>
          {dailyMissions.length === 0 ? (
            <p className="text-sm text-muted-foreground">—</p>
          ) : (
            <ul className="space-y-2">
              {dailyMissions.map((m) => {
                const pct = Math.min(100, (m.progress / m.target) * 100);
                const ready = m.progress >= m.target && !m.claimed;
                return (
                  <li key={m.id} className="rounded-xl border-2 border-foreground/20 bg-card p-3">
                    <div className="flex items-center justify-between gap-2 text-sm font-bold">
                      <span className="truncate">{labelFor(m.kind, m.target)}</span>
                      <span className="inline-flex items-center gap-1">
                        <Coins className="h-4 w-4 text-accent" />{m.reward}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-foreground/15 overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-bold text-muted-foreground">
                      <span>{Math.min(m.progress, m.target)} / {m.target}</span>
                      {m.claimed ? (
                        <span className="inline-flex items-center gap-1 text-primary"><Check className="h-3 w-3" />{t.claimed}</span>
                      ) : ready ? (
                        <button
                          onClick={() => { sfx.coin(); claimMission(m.id); }}
                          className="rounded-full border-2 border-foreground bg-accent px-3 py-1 text-xs font-black text-accent-foreground"
                        >
                          {t.claim}
                        </button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Achievements */}
        <section>
          <div className="flex items-center gap-2 mb-3 text-sm font-black uppercase">
            <Trophy className="h-4 w-4 text-accent" /> {t.achievements}
          </div>
          <ul className="grid grid-cols-1 gap-2">
            {ACHIEVEMENTS.map((a) => {
              const unlocked = unlockedSet.has(a.id);
              return (
                <li
                  key={a.id}
                  className={`rounded-xl border-2 p-3 flex items-start gap-3 ${
                    unlocked ? "border-primary bg-card" : "border-foreground/15 bg-card/50 opacity-70"
                  }`}
                >
                  <div className={`mt-0.5 h-8 w-8 rounded-full grid place-items-center border-2 ${unlocked ? "bg-primary border-foreground text-primary-foreground" : "bg-muted border-foreground/30 text-muted-foreground"}`}>
                    {unlocked ? <Trophy className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <div className="font-black text-sm">{a.label}</div>
                    <div className="text-xs text-muted-foreground">{a.desc}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </main>
    </div>
  );
}
