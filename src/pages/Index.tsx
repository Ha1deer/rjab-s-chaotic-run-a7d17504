import { useEffect, useState } from "react";
import { StartScreen } from "@/components/StartScreen";
import { PlayScreen } from "@/components/PlayScreen";
import { SettingsScreen } from "@/components/SettingsScreen";
import { ShopScreen } from "@/components/ShopScreen";
import { GameOverScreen } from "@/components/GameOverScreen";
import { LoadingScreen } from "@/components/LoadingScreen";
import { CompanyIntro } from "@/components/CompanyIntro";
import { CountdownScreen } from "@/components/CountdownScreen";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { LANG_META } from "@/game/i18n";

type Screen = "intro" | "start" | "loading" | "countdown" | "play" | "settings" | "shop" | "gameover";

const Index = () => {
  const [screen, setScreen] = useState<Screen>("intro");
  const [result, setResult] = useState<{ score: number; coins: number; isNew: boolean }>({ score: 0, coins: 0, isNew: false });
  const { lang } = useT();
  const addCoins = useGameStore((s) => s.addCoins);
  const setHighScore = useGameStore((s) => s.setHighScore);
  const high = useGameStore((s) => s.highScore);

  useEffect(() => {
    document.documentElement.dir = LANG_META[lang].dir;
    document.documentElement.lang = lang === "derja" ? "ar-TN" : lang;
  }, [lang]);

  const handleGameOver = (score: number, coins: number) => {
    addCoins(coins);
    const isNew = score > high;
    setHighScore(score);
    setResult({ score, coins, isNew });
    setScreen("gameover");
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <div className="relative h-full w-full max-w-[820px] mx-auto">
        {screen === "intro" && <CompanyIntro onDone={() => setScreen("start")} />}
        {screen === "loading" && <LoadingScreen onReady={() => setScreen("countdown")} />}
        {screen === "countdown" && <CountdownScreen seconds={4} onDone={() => setScreen("play")} />}
        {screen === "start" && (
          <StartScreen
            onPlay={() => setScreen("loading")}
            onShop={() => setScreen("shop")}
            onSettings={() => setScreen("settings")}
          />
        )}
        {screen === "play" && (
          <PlayScreen onExit={() => setScreen("start")} onGameOver={handleGameOver} />
        )}
        {screen === "settings" && <SettingsScreen onBack={() => setScreen("start")} />}
        {screen === "shop" && <ShopScreen onBack={() => setScreen("start")} />}
        {screen === "gameover" && (
          <GameOverScreen
            score={result.score}
            coins={result.coins}
            isNewRecord={result.isNew}
            onRetry={() => setScreen("countdown")}
            onHome={() => setScreen("start")}
          />
        )}
      </div>
    </div>
  );
};

export default Index;
