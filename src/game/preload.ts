// Preload + decode every game asset so the world renders fully on first frame.
// New TOOHEMI character — 8 hand-edited frames + funny jump (face turned to camera).
import toohemiRun1 from "@/assets/toohemi-run-1.png";
import toohemiRun2 from "@/assets/toohemi-run-2.png";
import toohemiRun3 from "@/assets/toohemi-run-3.png";
import toohemiRun4 from "@/assets/toohemi-run-4.png";
import toohemiRun5 from "@/assets/toohemi-run-5.png";
import toohemiRun6 from "@/assets/toohemi-run-6.png";
import toohemiRun7 from "@/assets/toohemi-run-7.png";
import toohemiRun8 from "@/assets/toohemi-run-8.png";
import toohemiJumpImg from "@/assets/toohemi-jump.png";
import dog1 from "@/assets/dog-1.webp";
import dog2 from "@/assets/dog-2.webp";
import dog3 from "@/assets/dog-3.webp";
import dog4 from "@/assets/dog-4.webp";
import dog5 from "@/assets/dog-5.webp";
import dog6 from "@/assets/dog-6.webp";
import dog7 from "@/assets/dog-7.webp";
import dog8 from "@/assets/dog-8.webp";
import binImg from "@/assets/obstacle-bin.webp";
import scooterImg from "@/assets/obstacle-scooter.webp";
import watermelonImg from "@/assets/obstacle-watermelon.webp";
import sleepingCatImg from "@/assets/obstacle-sleeping-cat.webp";
import tagineImg from "@/assets/obstacle-tagine.webp";
import breadImg from "@/assets/obstacle-bread.webp";
import potholeImg from "@/assets/obstacle-pothole.webp";
import cartImg from "@/assets/obstacle-cart.webp";
import chickenImg from "@/assets/obstacle-chicken.webp";
import rugImg from "@/assets/obstacle-rug.webp";
import scooterPileImg from "@/assets/obstacle-scooterpile.webp";
import pigeonsImg from "@/assets/obstacle-pigeons.webp";
import minteaImg from "@/assets/obstacle-mintea.webp";
import shoeshineImg from "@/assets/obstacle-shoeshine.webp";
import catpileImg from "@/assets/obstacle-catpile.webp";
import laundryImg from "@/assets/obstacle-laundry.webp";
import olivesImg from "@/assets/obstacle-olives.webp";
import couscousImg from "@/assets/obstacle-couscous.webp";
import datesImg from "@/assets/obstacle-dates.webp";
import spicesImg from "@/assets/obstacle-spices.webp";

import coinImg from "@/assets/coin.webp";
import catImg from "@/assets/cat.webp";
import policeImg from "@/assets/police.webp";
import weddingImg from "@/assets/wedding.webp";
import bgMedina from "@/assets/bg-medina.jpg";
import bgBeach from "@/assets/bg-beach.jpg";
import bgDesert from "@/assets/bg-desert.jpg";
import bgNight from "@/assets/bg-night.jpg";
import bgSouk from "@/assets/bg-souk.jpg";
import bgHarbor from "@/assets/bg-harbor.jpg";

export const RJAB_RUN_FRAMES: string[] = [
  toohemiRun1, toohemiRun2, toohemiRun3, toohemiRun4,
  toohemiRun5, toohemiRun6, toohemiRun7, toohemiRun8,
];

export const TOOHEMI_JUMP_SRC = toohemiJumpImg;

export const DOG_FRAMES: string[] = [
  dog1, dog2, dog3, dog4, dog5, dog6, dog7, dog8,
];

export const BG_SCENES: string[] = [bgMedina, bgBeach, bgDesert, bgNight, bgSouk, bgHarbor];

// Critical assets needed BEFORE the game can start.
// Background images are NOT in this list — only the chosen one loads per run.
const CRITICAL_ASSETS: string[] = [
  ...RJAB_RUN_FRAMES,
  toohemiJumpImg,
  ...DOG_FRAMES,
  binImg, scooterImg, watermelonImg, sleepingCatImg, tagineImg, breadImg,
  potholeImg, cartImg, chickenImg, rugImg, scooterPileImg, pigeonsImg,
  minteaImg, shoeshineImg, catpileImg, laundryImg, olivesImg, couscousImg, datesImg, spicesImg,
  coinImg, catImg, policeImg, weddingImg,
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
