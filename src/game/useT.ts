import { useGameStore } from "@/game/store";
import { T, type Lang } from "@/game/i18n";

export function useT() {
  const lang = useGameStore((s) => s.lang);
  return { t: T[lang], lang };
}

export function dirFor(lang: Lang) {
  return lang === "ar" ? "rtl" : "ltr";
}
