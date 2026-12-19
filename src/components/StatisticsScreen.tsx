import { ArrowLeft, Trophy, Coins, Footprints, Flag, BarChart3, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

export function StatisticsScreen({ onBack }: { onBack: () => void }) {
  const { t, lang } = useT();
  const stats = useGameStore();
  const format = (n: number) => Math.floor(n).toLocaleString(lang);
  const cards = [
    { label: t.highScore, value: `${format(stats.highScore)} ${t.meters}`, Icon: Trophy },
    { label: t.totalRuns, value: format(stats.totalRuns), Icon: Flag },
    { label: t.totalDistance, value: `${format(stats.totalDistance)} ${t.meters}`, Icon: Footprints },
    { label: t.lifetimeCoins, value: format(stats.lifetimeCoins), Icon: Coins },
    { label: t.bestRunCoins, value: format(stats.bestRunCoins), Icon: BarChart3 },
  ];
  return <div className="absolute inset-0 overflow-y-auto bg-background">
    <header className="sticky top-0 z-10 flex items-center gap-3 border-b-2 border-border bg-background/95 px-5 py-4 backdrop-blur">
      <Button aria-label={t.back} onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-3 !py-2"><ArrowLeft className="h-5 w-5" /></Button>
      <h1 className="title-pop text-3xl">{t.statistics}</h1>
    </header>
    <main className="space-y-6 p-5">
      <dl className="grid grid-cols-2 gap-3">{cards.map(({ label, value, Icon }, i) => <div key={label} className={`rounded-2xl border-2 border-border bg-card p-4 ${i === 0 ? 'col-span-2' : ''}`}>
        <dt className="flex items-center gap-2 text-sm font-bold text-muted-foreground"><Icon className="h-4 w-4 shrink-0 text-primary" />{label}</dt>
        <dd className="mt-2 text-3xl font-black tabular-nums">{value}</dd>
      </div>)}</dl>
      {stats.totalRuns > stats.trackedRuns && <p className="rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">{t.trackingNote}</p>}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-black"><History className="h-5 w-5 text-primary" />{t.recentRuns}</h2>
        {stats.recentRuns.length === 0 ? <p className="rounded-2xl border-2 border-dashed border-border p-5 text-center text-sm text-muted-foreground">{t.noRuns}</p> : <ol className="space-y-2">{stats.recentRuns.map((run, i) => <li key={`${run.at}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border-2 border-border bg-card p-3">
          <div><span className="font-black tabular-nums">{format(run.distance)} {t.meters}</span><time dateTime={run.at} className="mt-1 block text-xs text-muted-foreground">{new Date(run.at).toLocaleString(lang, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></div>
          <span className="flex items-center gap-1.5 font-bold tabular-nums"><Coins className="h-4 w-4 text-accent" />{format(run.coins)}</span>
        </li>)}</ol>}
      </section>
    </main>
  </div>;
}
