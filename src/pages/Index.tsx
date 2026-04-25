import { useEffect, useState } from "react";
import { StartScreen } from "@/components/StartScreen";
import { PlayScreen } from "@/components/PlayScreen";
import { SettingsScreen } from "@/components/SettingsScreen";
import { ShopScreen } from "@/components/ShopScreen";
import { GameOverScreen } from "@/components/GameOverScreen";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { LANG_META } from "@/game/i18n";

type Screen = "start" | "play" | "settings" | "shop" | "gameover";

const Index = () => {
  const [screen, setScreen] = useState<Screen>("start");
  const [result, setResult] = useState<{ score: number; coins: number; isNew: boolean }>({ score: 0, coins: 0, isNew: false });
  const { lang } = useT();
  const addCoins = useGameStore((s) => s.addCoins);
  const setHighScore = useGameStore((s) => s.setHighScore);
  const high = useGameStore((s) => s.highScore);

  // RTL handling for Arabic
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
      {/* portrait/landscape friendly container */}
      <div className="relative h-full w-full max-w-[820px] mx-auto">
        {screen === "start" && (
          <StartScreen
            onPlay={() => setScreen("play")}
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
          <>
            {/* keep last frame look — render start as background */}
            <StartScreen
              onPlay={() => setScreen("play")}
              onShop={() => setScreen("shop")}
              onSettings={() => setScreen("settings")}
            />
            <GameOverScreen
              score={result.score}
              coins={result.coins}
              isNewRecord={result.isNew}
              onRetry={() => setScreen("play")}
              onHome={() => setScreen("start")}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default Index;
