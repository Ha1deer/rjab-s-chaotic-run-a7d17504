import { Trophy, Coins, RefreshCw, Home } from "lucide-react";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";

interface Props {
  score: number;
  coins: number;
  isNewRecord: boolean;
  onRetry: () => void;
  onHome: () => void;
}

export function GameOverScreen({ score, coins, isNewRecord, onRetry, onHome }: Props) {
  const { t } = useT();
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-foreground/60 backdrop-blur-sm p-5">
      <div className="panel w-full max-w-md animate-pop-in text-center">
        <div className="mx-auto -mt-16 inline-flex h-24 w-24 items-center justify-center rounded-full border-4 border-foreground bg-destructive shadow-pop">
          <span className="text-3xl font-black text-white">!</span>
        </div>
        <h2 className="title-pop mt-3 text-5xl">{t.gameOver}</h2>
        <p className="mt-2 text-base font-semibold text-muted-foreground">{t.caughtBy}</p>


        {isNewRecord && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-foreground bg-accent px-4 py-2 font-bold text-accent-foreground animate-bark">
            <Trophy className="h-5 w-5" /> {t.newRecord}
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-foreground bg-card p-4">
            <div className="text-xs font-bold uppercase text-muted-foreground">{t.distance}</div>
            <div className="mt-1 text-3xl font-black">{score}{t.meters}</div>
          </div>
          <div className="rounded-2xl border-2 border-foreground bg-card p-4">
            <div className="text-xs font-bold uppercase text-muted-foreground">{t.coins}</div>
            <div className="mt-1 inline-flex items-center gap-1 text-3xl font-black">
              <Coins className="h-6 w-6 text-accent" />{coins}
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button onClick={() => { sfx.click(); onHome(); }} className="btn-pop flex-1 bg-card text-foreground">
            <Home className="h-5 w-5" /> {t.home}
          </button>
          <button onClick={() => { sfx.click(); onRetry(); }} className="btn-pop flex-1 bg-primary text-primary-foreground">
            <RefreshCw className="h-5 w-5" /> {t.retry}
          </button>
        </div>
      </div>
    </div>
  );
}
