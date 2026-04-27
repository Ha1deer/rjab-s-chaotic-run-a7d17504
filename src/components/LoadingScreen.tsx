import { useEffect, useState } from "react";
import { preloadAssets } from "@/game/preload";
import { useT } from "@/game/useT";

interface Props {
  onReady: () => void;
}

export function LoadingScreen({ onReady }: Props) {
  const { t } = useT();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    preloadAssets((loaded, total) => {
      if (!cancelled) setProgress(Math.round((loaded / total) * 100));
    }).then(() => {
      if (!cancelled) {
        // tiny delay so users see 100%
        setTimeout(onReady, 180);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [onReady]);

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-gradient-to-b from-[#2d1b4e] via-[#7a1f5a] to-[#ffa524]">
      <h1 className="title-pop text-5xl sm:text-6xl text-center px-6 animate-pop-in">
        {t.title}
      </h1>
      <div className="flex flex-col items-center gap-3">
        <div className="text-2xl font-black text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]">
          {t.loading} {progress}%
        </div>
        <div className="h-4 w-64 overflow-hidden rounded-full border-2 border-foreground bg-card/40 shadow-soft">
          <div
            className="h-full bg-primary transition-[width] duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 text-sm font-bold text-white/90">{t.loadingHint}</div>
      </div>
    </div>
  );
}
