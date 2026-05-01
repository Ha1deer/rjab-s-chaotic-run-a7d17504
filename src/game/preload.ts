// Preload + decode every game asset so the world renders fully on first frame.
import rjabRun1 from "@/assets/rjab-run-1.webp";
import rjabRun2 from "@/assets/rjab-run-2.webp";
import rjabRun3 from "@/assets/rjab-run-3.webp";
import rjabRun4 from "@/assets/rjab-run-4.webp";
import rjabRun5 from "@/assets/rjab-run-5.webp";
import rjabRun6 from "@/assets/rjab-run-6.webp";
import rjabRun7 from "@/assets/rjab-run-7.webp";
import rjabRun8 from "@/assets/rjab-run-8.webp";
import rjabRun9 from "@/assets/rjab-run-9.webp";
import rjabRun10 from "@/assets/rjab-run-10.webp";
import rjabRun11 from "@/assets/rjab-run-11.webp";
import rjabRun12 from "@/assets/rjab-run-12.webp";
import rjabRun13 from "@/assets/rjab-run-13.webp";
import rjabRun14 from "@/assets/rjab-run-14.webp";
import rjabRun15 from "@/assets/rjab-run-15.webp";
import rjabJumpImg from "@/assets/rjab-jump.webp";
import dog1 from "@/assets/dog-1.webp";
import dog2 from "@/assets/dog-2.webp";
import dog3 from "@/assets/dog-3.webp";
import dog4 from "@/assets/dog-4.webp";
import dog5 from "@/assets/dog-5.webp";
import dog6 from "@/assets/dog-6.webp";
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
import fruitStandImg from "@/assets/obstacle-fruitstand.webp";
import scooterPileImg from "@/assets/obstacle-scooterpile.webp";
import pigeonsImg from "@/assets/obstacle-pigeons.webp";
// new obstacles (street life + market chaos)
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
import menuSkyline from "@/assets/menu-skyline.jpg";
import sunsetRabbitLogo from "@/assets/sunset-rabbit-logo.jpg";

export const RJAB_RUN_FRAMES: string[] = [
  rjabRun1, rjabRun2, rjabRun3, rjabRun4, rjabRun5,
  rjabRun6, rjabRun7, rjabRun8, rjabRun9, rjabRun10,
  rjabRun11, rjabRun12, rjabRun13, rjabRun14, rjabRun15,
];

export const ALL_ASSETS: string[] = [
  ...RJAB_RUN_FRAMES,
  rjabJumpImg,
  dog1, dog2, dog3, dog4, dog5, dog6,
  binImg, scooterImg, watermelonImg, sleepingCatImg, tagineImg, breadImg,
  potholeImg, cartImg, chickenImg, rugImg, fruitStandImg, scooterPileImg, pigeonsImg,
  minteaImg, shoeshineImg, catpileImg, laundryImg, olivesImg, couscousImg, datesImg, spicesImg,
  coinImg, catImg, policeImg, weddingImg,
  bgMedina, bgBeach, bgDesert, bgNight, menuSkyline, sunsetRabbitLogo,
];

let cached: Promise<void> | null = null;

export function preloadAssets(onProgress?: (loaded: number, total: number) => void): Promise<void> {
  const total = ALL_ASSETS.length;
  if (cached) {
    onProgress?.(total, total);
    return cached;
  }
  let loaded = 0;
  cached = Promise.all(
    ALL_ASSETS.map(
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
