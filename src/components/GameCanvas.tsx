import { useEffect, useRef } from "react";
import { GameEngine, type GameEventKey } from "@/game/engine";
import { useGameStore, SKINS, getEngineSettings } from "@/game/store";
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
  const muted = useGameStore((s) => s.muted);

  useEffect(() => { setMuted(muted); }, [muted]);

  useEffect(() => {
    if (!canvasRef.current || !wrapRef.current) return;
    unlockAudio();
    const engine = new GameEngine(canvasRef.current, {
      onScore,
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

    // ---- Pointer-based input with refined gestures ----
    let pStartX = 0;
    let pStartY = 0;
    let pStartT = 0;
    let pActive = false;
    let pHandled = false; // gesture already triggered (swipe)
    let lastX = 0;
    let lastY = 0;

    const getSwipeThreshold = () => {
      // sensitivity: lower value = smaller threshold = easier swipe
      const sens = useGameStore.getState().sensitivity;
      const base = 36; // px
      return base / sens;
    };

    const onPointerDown = (e: PointerEvent) => {
      pActive = true;
      pHandled = false;
      pStartX = lastX = e.clientX;
      pStartY = lastY = e.clientY;
      pStartT = performance.now();
      try { (e.target as Element).setPointerCapture?.(e.pointerId); } catch {}
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pActive || pHandled) return;
      lastX = e.clientX;
      lastY = e.clientY;
      const dx = e.clientX - pStartX;
      const dy = e.clientY - pStartY;
      const th = getSwipeThreshold();
      // swipe down → slide / slam
      if (dy > th && Math.abs(dy) > Math.abs(dx)) {
        engine.slide();
        pHandled = true;
      }
      // swipe up → jump (alt control)
      else if (dy < -th && Math.abs(dy) > Math.abs(dx)) {
        engine.jump();
        pHandled = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pActive) return;
      const dx = (e.clientX || lastX) - pStartX;
      const dy = (e.clientY || lastY) - pStartY;
      const dt = performance.now() - pStartT;
      // tap = jump
      if (!pHandled && dt < 280 && Math.abs(dx) < 18 && Math.abs(dy) < 18) {
        engine.jump();
      }
      // release jump (variable height)
      engine.jumpRelease();
      pActive = false;
      pHandled = false;
    };

    const onPointerCancel = () => { pActive = false; pHandled = false; };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        engine.jump();
      }
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        engine.slide();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        engine.jumpRelease();
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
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
      el.removeEventListener("pointermove", onPointerMove);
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

  return (
    <div ref={wrapRef} className="absolute inset-0 touch-none select-none" style={{ touchAction: "none" }}>
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
