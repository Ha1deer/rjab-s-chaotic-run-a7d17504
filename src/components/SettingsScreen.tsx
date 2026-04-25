import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { LANG_META, type Lang } from "@/game/i18n";
import { sfx } from "@/game/audio";

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { t, lang } = useT();
  const setLang = useGameStore((s) => s.setLang);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);

  const langs = Object.keys(LANG_META) as Lang[];

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-sky p-5">
      <header className="flex items-center gap-3">
        <button onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-4 !py-3">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h2 className="title-pop text-4xl">{t.settings}</h2>
      </header>

      <div className="mt-6 panel">
        <h3 className="mb-3 text-2xl">{t.language}</h3>
        <div className="grid grid-cols-2 gap-3">
          {langs.map((l) => {
            const active = l === lang;
            return (
              <button
                key={l}
                onClick={() => { sfx.click(); setLang(l); }}
                className={`btn-pop !py-3 text-base ${active ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}
              >
                <span className="text-xl">{LANG_META[l].flag}</span>
                <span>{LANG_META[l].label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 panel flex items-center justify-between">
        <span className="text-xl font-bold">🔊 Sound</span>
        <button
          onClick={() => { sfx.click(); toggleMuted(); }}
          className={`btn-pop !py-3 ${muted ? "bg-muted text-foreground" : "bg-secondary text-secondary-foreground"}`}
        >
          {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          {muted ? "Off" : "On"}
        </button>
      </div>
    </div>
  );
}
