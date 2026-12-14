import { useEffect, useRef } from "react";
import { drawRunner, readRunnerLooks } from "@/game/runner";
import type { SkinId } from "@/game/store";

/** The shop uses exactly the same renderer and outfits as gameplay. */
export function SkinPreview({ id, label }: { id: SkinId; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const look = readRunnerLooks()[id];
    if (!look) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const start = performance.now();
    const paint = (now: number) => {
      const time = reduced ? 0 : (now - start) / 1000;
      ctx.clearRect(0, 0, 180, 180);
      drawRunner(ctx, 86, 172, { phase: time * 2.5, time, airborne: 0, variant: 0, landing: 0 }, look.palette, look.accessory);
      if (!reduced) frame = requestAnimationFrame(paint);
    };
    paint(start);
    return () => cancelAnimationFrame(frame);
  }, [id]);
  return <canvas ref={ref} width={180} height={180} role="img" aria-label={label} className="h-40 w-40 max-w-full" />;
}