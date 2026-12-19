import { Coins, Trophy, Volume2, VolumeX, Languages, Play, Target, ShoppingBag, Lock, Gift, Check, BarChart3 } from "lucide-react";
import skylineImg from "@/assets/menu-skyline.jpg";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import { Button } from "@/components/ui/button";
import { DAILY_REWARD_COINS, canClaimDaily } from "@/game/rules";
import { useState } from "react";

interface Props {
  onPlay: () => void;
  onSettings: () => void;
  onMissions: () => void;
  onStore: () => void;
  onStatistics: () => void;
}

export function StartScreen({ onPlay, onSettings, onMissions, onStore, onStatistics }: Props) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const high = useGameStore((s) => s.highScore);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const dailyMissions = useGameStore((s) => s.dailyMissions);
  const rewardDay = useGameStore(s => s.rewardDay);
  const claimDailyReward = useGameStore(s => s.claimDailyReward);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const available = canClaimDaily(rewardDay);
  const readyCount = dailyMissions.filter((m) => !m.claimed && m.progress >= m.target).length;

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center animate-menu-pan"
        style={{ backgroundImage: `url(${skylineImg})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-foreground/55 via-transparent to-foreground/70" />
      <div className="pointer-events-none absolute inset-0 [box-shadow:inset_0_0_140px_60px_rgba(10,5,20,0.55)]" />

      <header className="relative z-10 flex items-center justify-between px-5 pt-5">
        <div className="flex gap-2">
          <span className="chip"><Coins className="h-4 w-4 text-accent" /> {coins}</span>
          <span className="chip"><Trophy className="h-4 w-4 text-primary" /> {high}{t.meters}</span>
        </div>
        <Button
          onClick={() => { sfx.click(); toggleMuted(); }}
          className="chip h-10 w-10 justify-center !p-0"
          aria-label="toggle sound"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </Button>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center px-6 text-center">
        <div className="pt-6">
          <h1 className="title-pop text-6xl sm:text-8xl md:text-9xl leading-none animate-pop-in drop-shadow-[0_8px_0_rgba(0,0,0,0.55)]">
            {t.title}
          </h1>
          <p className="mt-4 max-w-md text-base sm:text-xl font-bold text-primary-foreground drop-shadow-[0_2px_0_rgba(0,0,0,0.7)]">
            {t.tagline}
          </p>
        </div>

        <div className="mt-auto mb-10 flex w-full max-w-sm flex-col items-center">
          <Button
            onClick={() => { sfx.click(); onPlay(); }}
            className="btn-pop h-16 w-56 max-w-full gap-3 bg-primary text-primary-foreground text-3xl !px-6 !py-3 shadow-[0_10px_0_rgba(0,0,0,0.35)] animate-pop-in"
          >
            <Play className="!h-7 !w-7 shrink-0 fill-current" />
            {t.play}
          </Button>
          <Button disabled aria-label={`${t.campaign}: ${t.comingSoon}`} variant="outline" className="mt-5 h-auto border-2 border-border bg-card/90 px-5 py-2 text-foreground disabled:opacity-80 flex-col gap-0.5">
            <span className="flex items-center gap-2 font-bold"><Lock className="h-4 w-4" />{t.campaign}</span>
            <span className="text-xs text-muted-foreground">{t.comingSoon}</span>
          </Button>
          {rewardClaimed && <span role="status" className="chip mt-3"><Coins className="h-4 w-4 text-accent" /> +{DAILY_REWARD_COINS}</span>}
        </div>
      </main>

      <footer className="relative z-10 flex items-center justify-center gap-3 p-5">
        <Button disabled={!available} title={`${t.dailyReward}: ${available ? `+${DAILY_REWARD_COINS} ${t.coins}` : t.claimed}`} aria-label={`${t.dailyReward}: ${available ? `+${DAILY_REWARD_COINS} ${t.coins}` : t.claimed}`} onClick={() => {
          if (claimDailyReward()) { sfx.coin(); setRewardClaimed(true); }
        }} className="btn-pop bg-card text-foreground h-12 w-12 !p-0 justify-center relative">
          {available ? <Gift className="h-5 w-5 text-primary" /> : <Check className="h-5 w-5" />}
          {available && <span className="absolute -top-2 -right-2 rounded-full bg-accent text-accent-foreground px-1.5 text-[10px] font-bold">+{DAILY_REWARD_COINS}</span>}
        </Button>
        <Button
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
        </Button>
        <Button
          onClick={() => { sfx.click(); onStore(); }}
          className="btn-pop bg-primary text-primary-foreground h-12 w-12 !p-0 justify-center"
          aria-label={t.shop}
        >
          <ShoppingBag className="h-5 w-5" />
        </Button>
        <Button onClick={() => { sfx.click(); onStatistics(); }} aria-label={t.statistics} className="btn-pop bg-card text-foreground h-12 w-12 !p-0 justify-center">
          <BarChart3 className="h-5 w-5" />
        </Button>
        <Button
          onClick={() => { sfx.click(); onSettings(); }}
          className="btn-pop bg-secondary text-secondary-foreground h-12 w-12 !p-0 justify-center"
          aria-label={t.settings}
        >
          <Languages className="h-5 w-5" />
        </Button>
      </footer>
    </div>
  );
}
