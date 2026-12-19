// Preload + decode every game asset so the world renders fully on first frame.
// TOOHEMI + dog are drawn procedurally on canvas (no sprite frames needed).
import { obstacleSource } from "./obstacleAssets";
import binImg from "@/assets/obstacle-bin.webp";
import scooterImg from "@/assets/obstacle-scooter.webp";
import watermelonImg from "@/assets/obstacle-watermelon.webp";
import tagineImg from "@/assets/obstacle-tagine.webp";
import cartImg from "@/assets/obstacle-cart.webp";
import scooterPileImg from "@/assets/obstacle-scooterpile.webp";
import olivesImg from "@/assets/obstacle-olives.webp";
import couscousImg from "@/assets/obstacle-couscous.webp";
import spicesImg from "@/assets/obstacle-spices.webp";

import coinImg from "@/assets/coin.webp";
import catImg from "@/assets/cat.webp";
import policeImg from "@/assets/police.webp";
import bgMedina from "@/assets/bg-medina.jpg";
import bgBeach from "@/assets/bg-beach.jpg";
import bgDesert from "@/assets/bg-desert.jpg";
import bgSouk from "@/assets/bg-souk.jpg";
import bgRooftops from "@/assets/bg-rooftops.jpg";
import bgStation from "@/assets/bg-station.jpg";
import bgOasis from "@/assets/bg-oasis.jpg";
import bgCanyon from "@/assets/bg-canyon.jpg";
import bgDunes from "@/assets/bg-dunes.jpg";
import bgMountains from "@/assets/bg-mountains.jpg";

// Hand-painted vertical scenes. Engine picks ONE per run so the same
// background sticks for the whole run and never mixes mid-play.
export const BG_SCENES: string[] = [
  bgMedina, bgBeach, bgDesert, bgSouk, bgRooftops, bgStation,
  bgOasis, bgCanyon, bgDunes, bgMountains,
];

// Critical assets needed BEFORE the game can start.
const CRITICAL_ASSETS: string[] = [
  binImg, scooterImg, watermelonImg, tagineImg, cartImg, scooterPileImg,
  olivesImg, couscousImg, spicesImg, coinImg, catImg, policeImg,
  ...(["donkey", "oranges", "pots", "bicycle", "handcart", "breadstand", "redscooter"] as const).map(key => obstacleSource(key).fallback),
];

let cached: Promise<void> | null = null;

export function preloadAssets(onProgress?: (loaded: number, total: number) => void): Promise<void> {
  const total = CRITICAL_ASSETS.length;
  if (cached) {
    onProgress?.(total, total);
    return cached;
  }
  let loaded = 0;
  cached = Promise.all(
    CRITICAL_ASSETS.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          const done = () => {
            loaded++;
            onProgress?.(loaded, total);
            (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve());
          };
          img.onload = done;
          img.onerror = done;
          img.src = src;
        }),
    ),
  ).then(() => undefined);
  return cached;
}
