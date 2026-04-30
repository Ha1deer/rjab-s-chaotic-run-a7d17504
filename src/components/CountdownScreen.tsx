import { useEffect, useState } from "react";
import { sfx } from "@/game/audio";

interface Props {
  /** seconds to count down before calling onDone (3, 4 or 5). */
  seconds?: number;
  onDone: () => void;
}

/**
 * Big "3 — 2 — 1 — GO!" overlay used between Loading and Play.
 * Gives the engine a moment to warm up and the player a moment to focus.
 */
export function CountdownScreen({ seconds = 4, onDone }: Props) {
  const [n, setN] = useState(seconds);

  useEffect(() => {
    if (n <= 0) {
      const t = window.setTimeout(onDone, 350); // brief "GO!" hold
      return () => window.clearTimeout(t);
    }
    sfx.click();
    const t = window.setTimeout(() => setN((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [n, onDone]);

  const label = n > 0 ? String(n) : "GO!";

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-foreground/40 backdrop-blur-[2px]">
      <div
        key={n}
        className="title-pop text-[10rem] sm:text-[14rem] leading-none text-primary-foreground drop-shadow-[0_8px_0_rgba(0,0,0,0.55)] animate-pop-in"
        style={{ WebkitTextStroke: "3px hsl(var(--foreground))" }}
      >
        {label}
      </div>
    </div>
  );
}
