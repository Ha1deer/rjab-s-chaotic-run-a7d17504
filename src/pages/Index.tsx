import { useEffect, useState } from "react";
import { StartScreen } from "@/components/StartScreen";
import { PlayScreen } from "@/components/PlayScreen";
import { SettingsScreen } from "@/components/SettingsScreen";
import { GameOverScreen } from "@/components/GameOverScreen";
import { CompanyIntro } from "@/components/CompanyIntro";
import { MissionsScreen } from "@/components/MissionsScreen";
import { StatisticsScreen } from "@/components/StatisticsScreen";
import { StoreScreen } from "@/components/StoreScreen";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { LANG_META } from "@/game/i18n";
import { preloadAssets } from "@/game/preload";

// Warm asset cache the moment the app mounts so tapping Play is instant.
preloadAssets();

type Screen = "intro" | "start" | "play" | "settings" | "missions" | "store" | "statistics" | "gameover";

const Index = () => {
  const [screen, setScreen] = useState<Screen>("intro");
  const [result, setResult] = useState<{ score: number; coins: number; isNew: boolean; unlocked: string[] }>({ score: 0, coins: 0, isNew: false, unlocked: [] });
  const { lang } = useT();
  const addCoins = useGameStore((s) => s.addCoins);
  const setHighScore = useGameStore((s) => s.setHighScore);
  const recordRun = useGameStore((s) => s.recordRun);
  const ensureDaily = useGameStore((s) => s.ensureDaily);
  const high = useGameStore((s) => s.highScore);

  useEffect(() => {
    const meta = LANG_META[lang] ?? LANG_META.en;
    document.documentElement.dir = meta.dir;
    document.documentElement.lang = lang in LANG_META ? lang : "en";
  }, [lang]);

  useEffect(() => { ensureDaily(); }, [ensureDaily]);

  const handleGameOver = (score: number, coins: number) => {
    addCoins(coins);
    const isNew = score > high;
    setHighScore(score);
    const { unlocked } = recordRun(score, coins);
    setResult({ score, coins, isNew, unlocked });
    setScreen("gameover");
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <div className="relative h-full w-full max-w-[820px] mx-auto">
        {screen === "intro" && <CompanyIntro onDone={() => setScreen("start")} />}
        {screen === "start" && (
          <StartScreen
            onPlay={() => setScreen("play")}
            onSettings={() => setScreen("settings")}
            onMissions={() => setScreen("missions")}
            onStore={() => setScreen("store")}
            onStatistics={() => setScreen("statistics")}
          />
        )}
        {screen === "statistics" && <StatisticsScreen onBack={() => setScreen("start")} />}
        {screen === "missions" && <MissionsScreen onBack={() => setScreen("start")} />}
        {screen === "store" && <StoreScreen onBack={() => setScreen("start")} />}
        {screen === "play" && (
          <PlayScreen onExit={() => setScreen("start")} onGameOver={handleGameOver} />
        )}
        {screen === "settings" && <SettingsScreen onBack={() => setScreen("start")} />}
        {screen === "gameover" && (
          <GameOverScreen
            score={result.score}
            coins={result.coins}
            isNewRecord={result.isNew}
            unlockedAchievements={result.unlocked}
            onRetry={() => setScreen("play")}
            onHome={() => setScreen("start")}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
