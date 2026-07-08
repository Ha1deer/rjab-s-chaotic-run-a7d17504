// Preload + decode every game asset so the world renders fully on first frame.
// TOOHEMI + dog are drawn procedurally on canvas (no sprite frames needed).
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
import olivesImg from "@/assets/obstacle-olives.webp";
import couscousImg from "@/assets/obstacle-couscous.webp";
import datesImg from "@/assets/obstacle-dates.webp";
import spicesImg from "@/assets/obstacle-spices.webp";

import coinImg from "@/assets/coin.webp";
import catImg from "@/assets/cat.webp";
import policeImg from "@/assets/police.webp";
import bgMedina from "@/assets/bg-medina.jpg";
import bgBeach from "@/assets/bg-beach.jpg";
import bgDesert from "@/assets/bg-desert.jpg";
import bgNight from "@/assets/bg-night.jpg";
import bgSouk from "@/assets/bg-souk.jpg";
import bgRooftops from "@/assets/bg-rooftops.jpg";
import bgStation from "@/assets/bg-station.jpg";
import bgOasis from "@/assets/bg-oasis.jpg";
import bgCanyon from "@/assets/bg-canyon.jpg";
import bgDunes from "@/assets/bg-dunes.jpg";
import bgMountains from "@/assets/bg-mountains.jpg";

// Kept as exported constants so engine code that references them keeps compiling.
// Procedural drawing uses these as frame-count hints only.
export const RJAB_RUN_FRAMES: string[] = new Array(8).fill("");
export const TOOHEMI_JUMP_SRC = "";
export const DOG_FRAMES: string[] = new Array(8).fill("");

// Hand-painted vertical scenes. Engine picks ONE per run so the same
// background sticks for the whole run and never mixes mid-play.
export const BG_SCENES: string[] = [
  bgMedina, bgBeach, bgDesert, bgNight, bgSouk, bgRooftops, bgStation,
  bgOasis, bgCanyon, bgDunes, bgMountains,
];

// Critical assets needed BEFORE the game can start.
const CRITICAL_ASSETS: string[] = [
  binImg, scooterImg, watermelonImg, sleepingCatImg, tagineImg, breadImg,
  potholeImg, cartImg, chickenImg, rugImg, scooterPileImg, pigeonsImg,
  minteaImg, shoeshineImg, catpileImg, olivesImg, couscousImg, datesImg, spicesImg,
  coinImg, catImg, policeImg,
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
