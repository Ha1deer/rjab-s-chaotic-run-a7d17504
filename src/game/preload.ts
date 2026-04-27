// Preload + decode every game asset so the world renders fully on first frame.
import rjabRun1 from "@/assets/rjab-run-1.png";
import rjabRun2 from "@/assets/rjab-run-2.png";
import rjabRun3 from "@/assets/rjab-run-3.png";
import rjabRun4 from "@/assets/rjab-run-4.png";
import rjabRun5 from "@/assets/rjab-run-5.png";
import rjabRun6 from "@/assets/rjab-run-6.png";
import rjabRun7 from "@/assets/rjab-run-7.png";
import rjabRun8 from "@/assets/rjab-run-8.png";
import rjabRun9 from "@/assets/rjab-run-9.png";
import rjabRun10 from "@/assets/rjab-run-10.png";
import rjabRun11 from "@/assets/rjab-run-11.png";
import rjabRun12 from "@/assets/rjab-run-12.png";
import rjabJumpImg from "@/assets/rjab-jump.png";
import dog1 from "@/assets/dog-1.png";
import dog2 from "@/assets/dog-2.png";
import dog3 from "@/assets/dog-3.png";
import dog4 from "@/assets/dog-4.png";
import dog5 from "@/assets/dog-5.png";
import dog6 from "@/assets/dog-6.png";
import binImg from "@/assets/obstacle-bin.png";
import scooterImg from "@/assets/obstacle-scooter.png";
import barrierImg from "@/assets/obstacle-barrier.png";
import watermelonImg from "@/assets/obstacle-watermelon.png";
import sleepingCatImg from "@/assets/obstacle-sleeping-cat.png";
import tagineImg from "@/assets/obstacle-tagine.png";
import grandmaImg from "@/assets/obstacle-grandma.png";
import breadImg from "@/assets/obstacle-bread.png";
import coinImg from "@/assets/coin.png";
import catImg from "@/assets/cat.png";
import policeImg from "@/assets/police.png";
import weddingImg from "@/assets/wedding.png";
import bgImg from "@/assets/bg-city.jpg";

export const ALL_ASSETS: string[] = [
  rjabRun1, rjabRun2, rjabRun3, rjabRun4, rjabRun5, rjabRun6,
  rjabRun7, rjabRun8, rjabRun9, rjabRun10, rjabRun11, rjabRun12,
  rjabJumpImg,
  dog1, dog2, dog3, dog4, dog5, dog6,
  binImg, scooterImg, barrierImg, watermelonImg, sleepingCatImg,
  tagineImg, grandmaImg, breadImg,
  coinImg, catImg, policeImg, weddingImg, bgImg,
];

let cached: Promise<void> | null = null;

export function preloadAssets(onProgress?: (loaded: number, total: number) => void): Promise<void> {
  if (cached) return cached;
  const total = ALL_ASSETS.length;
  let loaded = 0;
  cached = Promise.all(
    ALL_ASSETS.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          const done = () => {
            loaded++;
            onProgress?.(loaded, total);
            // try decode for crisp first paint
            (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve());
          };
          img.onload = done;
          img.onerror = done; // never block on a single bad asset
          img.src = src;
        }),
    ),
  ).then(() => undefined);
  return cached;
}
