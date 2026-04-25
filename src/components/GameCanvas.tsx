import { useEffect, useRef } from "react";
import { GameEngine, type GameEventKey } from "@/game/engine";
import { useGameStore, SKINS } from "@/game/store";
import { unlockAudio, setMuted } from "@/game/audio";

interface Props {
  paused: boolean;
  onScore: (score: number, coins: number) => void;
  onEvent: (e: Exclude<GameEventKey, null>) => void;
  onGameOver: (score: number, coins: number) => void;
}

export function GameCanvas({ paused, onScore, onEvent, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const equippedSkin = useGameStore((s) => s.equippedSkin);
  const muted = useGameStore((s) => s.muted);

  useEffect(() => { setMuted(muted); }, [muted]);

  useEffect(() => {
    if (!canvasRef.current) return;
    unlockAudio();
    const engine = new GameEngine(canvasRef.current, {
      onScore,
      onEvent,
      onGameOver,
      getSkinFilter: () => SKINS.find((s) => s.id === useGameStore.getState().equippedSkin)?.tint || "",
    });
    engineRef.current = engine;

    const ro = new ResizeObserver(() => engine.resize());
    if (wrapRef.current) ro.observe(wrapRef.current);

    engine.start();

    const el = wrapRef.current!;
    let touchStartY = 0;
    let touchStartX = 0;
    let touchTime = 0;

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchTime = Date.now();
    };
    const onTouchEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      const dy = t.clientY - touchStartY;
      const dx = t.clientX - touchStartX;
      const dt = Date.now() - touchTime;
      if (Math.abs(dy) > 40 && Math.abs(dy) > Math.abs(dx) && dy > 0) {
        engine.slide();
      } else if (dt < 300 && Math.abs(dy) < 30 && Math.abs(dx) < 30) {
        engine.jump();
      }
    };
    const onMouseDown = () => engine.jump();
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); engine.jump(); }
      if (e.code === "ArrowDown" || e.code === "KeyS") { e.preventDefault(); engine.slide(); }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("mousedown", onMouseDown);
    window.addEventListener("keydown", onKey);

    return () => {
      ro.disconnect();
      engine.stop();
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!engineRef.current) return;
    if (paused) engineRef.current.pause();
    else engineRef.current.resume();
  }, [paused]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.updateSkin(SKINS.find((s) => s.id === equippedSkin)?.tint || "");
    }
  }, [equippedSkin]);

  return (
    <div ref={wrapRef} className="absolute inset-0 touch-none">
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
