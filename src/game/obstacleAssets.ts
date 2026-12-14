import { Capacitor } from '@capacitor/core';
import donkey from '@/assets/obstacle-donkey.webp.asset.json';
import oranges from '@/assets/obstacle-orangecrate.webp.asset.json';
import pots from '@/assets/obstacle-potstack.webp.asset.json';
import bicycle from '@/assets/obstacle-bicycle.webp.asset.json';
import donkeyLocal from '@/assets/obstacle-donkey-offline.webp';
import orangesLocal from '@/assets/obstacle-orangecrate-offline.webp';
import potsLocal from '@/assets/obstacle-potstack-offline.webp';
import bicycleLocal from '@/assets/obstacle-bicycle-offline.webp';
const sources = {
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
