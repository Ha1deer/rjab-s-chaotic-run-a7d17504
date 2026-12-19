import { Capacitor } from '@capacitor/core';
import donkey from '@/assets/obstacle-donkey.webp.asset.json';
import oranges from '@/assets/obstacle-orangecrate.webp.asset.json';
import pots from '@/assets/obstacle-potstack.webp.asset.json';
import bicycle from '@/assets/obstacle-bicycle.webp.asset.json';
import donkeyLocal from '@/assets/obstacle-donkey-offline.webp';
import orangesLocal from '@/assets/obstacle-orangecrate-offline.webp';
import potsLocal from '@/assets/obstacle-potstack-offline.webp';
import bicycleLocal from '@/assets/obstacle-bicycle-offline.webp';
import handcart from "@/assets/obstacle-handcart.webp.asset.json";
import handcartLocal from "@/assets/obstacle-handcart-offline.webp";
import breadstand from "@/assets/obstacle-breadstand.webp.asset.json";
import breadstandLocal from "@/assets/obstacle-breadstand-offline.webp";
import redscooter from "@/assets/obstacle-redscooter.webp.asset.json";
import redscooterLocal from "@/assets/obstacle-redscooter-offline.webp";
const sources = {
  handcart: { url: handcart.url, fallback: handcartLocal },
  breadstand: { url: breadstand.url, fallback: breadstandLocal },
  redscooter: { url: redscooter.url, fallback: redscooterLocal },

  donkey: { url: donkey.url, fallback: donkeyLocal },
  oranges: { url: oranges.url, fallback: orangesLocal },
  pots: { url: pots.url, fallback: potsLocal },
  bicycle: { url: bicycle.url, fallback: bicycleLocal },
};
/** Native and offline play never depend on the asset host. */
export function obstacleSource(key: keyof typeof sources) {
  const source = sources[key];
  return { src: Capacitor.isNativePlatform() || !navigator.onLine ? source.fallback : source.url, fallback: source.fallback };
}
