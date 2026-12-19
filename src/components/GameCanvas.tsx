import { useEffect, useRef } from "react";
import { GameEngine, type GameEventKey } from "@/game/engine";
import { useGameStore, SKINS, getEngineSettings } from "@/game/store";
import { unlockAudio, setMuted } from "@/game/audio";

import type { PowerUpKind } from "@/game/rules";

interface Props {
  paused: boolean;
  spawnEnabled?: boolean;
  onNearMiss?: () => void;
  onPowerups?: (timers: Record<PowerUpKind, number>) => void;
  onScore: (score: number, coins: number, hearts: number) => void;
  onEvent: (e: Exclude<GameEventKey, null>) => void;
  onGameOver: (score: number, coins: number) => void;
}

export function GameCanvas({ paused, spawnEnabled = true, onNearMiss, onPowerups, onScore, onEvent, onGameOver }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const muted = useGameStore((s) => s.muted);

  useEffect(() => { setMuted(muted); }, [muted]);

  useEffect(() => {
    if (!canvasRef.current || !wrapRef.current) return;
    unlockAudio();
    const engine = new GameEngine(canvasRef.current, {
      onScore,
      onPowerups,
      onNearMiss,
      getSkinId: () => useGameStore.getState().equippedSkin,
      onEvent,
      onGameOver,
      getSkinFilter: () => SKINS.find((s) => s.id === useGameStore.getState().equippedSkin)?.tint || "",
      getSettings: getEngineSettings,
    });
    engineRef.current = engine;

    const ro = new ResizeObserver(() => engine.resize());
    ro.observe(wrapRef.current);

    engine.start();

    const el = wrapRef.current;

    // ---- Pointer-based input: tap-to-jump only ----
    let pStartX = 0;
    let pStartY = 0;
    let pStartT = 0;
    let pActive = false;

    const onPointerDown = (e: PointerEvent) => {
      pActive = true;
      pStartX = e.clientX;
      pStartY = e.clientY;
      pStartT = performance.now();
      // immediate jump for snappy feel
      engine.jump();
      try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch {}
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pActive) return;
      const dt = performance.now() - pStartT;
      // very short press → already jumped, just release for variable height
      // longer press → release jump (variable height)
      void dt; void pStartX; void pStartY; void e;
      engine.jumpRelease();
      pActive = false;
    };

    const onPointerCancel = () => { engine.jumpRelease(); pActive = false; };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        engine.jump();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        engine.jumpRelease();
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // prevent native gestures
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener("contextmenu", prevent);
    el.addEventListener("touchstart", prevent, { passive: false });

    return () => {
      ro.disconnect();
      engine.stop();
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
      el.removeEventListener("contextmenu", prevent);
      el.removeEventListener("touchstart", prevent as EventListener);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!engineRef.current) return;
    if (paused) engineRef.current.pause();
    else engineRef.current.resume();
  }, [paused]);

  useEffect(() => {
    engineRef.current?.setSpawnEnabled(spawnEnabled);
  }, [spawnEnabled]);

  return (
    <div ref={wrapRef} className="absolute inset-0 touch-none select-none" style={{ touchAction: "none" }}>
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
