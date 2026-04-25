import { ArrowLeft, Volume2, VolumeX, Smartphone, Sparkles, Gauge, Hand } from "lucide-react";
import { useGameStore } from "@/game/store";
import { useT } from "@/game/useT";
import { LANG_META, type Lang } from "@/game/i18n";
import { sfx } from "@/game/audio";
import type { Difficulty } from "@/game/engine";

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const { t, lang } = useT();
  const setLang = useGameStore((s) => s.setLang);
  const muted = useGameStore((s) => s.muted);
  const toggleMuted = useGameStore((s) => s.toggleMuted);
  const difficulty = useGameStore((s) => s.difficulty);
  const setDifficulty = useGameStore((s) => s.setDifficulty);
  const sensitivity = useGameStore((s) => s.sensitivity);
  const setSensitivity = useGameStore((s) => s.setSensitivity);
  const reducedFx = useGameStore((s) => s.reducedFx);
  const setReducedFx = useGameStore((s) => s.setReducedFx);
  const vibrate = useGameStore((s) => s.vibrate);
  const setVibrate = useGameStore((s) => s.setVibrate);

  const langs = Object.keys(LANG_META) as Lang[];
  const diffs: { id: Difficulty; label: string; emoji: string }[] = [
    { id: "chill", label: t.diffChill, emoji: "🌴" },
    { id: "normal", label: t.diffNormal, emoji: "🔥" },
    { id: "hard", label: t.diffHard, emoji: "💀" },
  ];

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-sunset p-5 overflow-auto">
      <header className="flex items-center gap-3 sticky top-0 z-10">
        <button onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-4 !py-3">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h2 className="title-pop text-4xl">{t.settings}</h2>
      </header>

      <div className="mt-5 panel">
        <h3 className="mb-3 flex items-center gap-2 text-2xl">🌍 {t.language}</h3>
        <div className="grid grid-cols-2 gap-2.5">
          {langs.map((l) => {
            const active = l === lang;
            return (
              <button
                key={l}
                onClick={() => { sfx.click(); setLang(l); }}
                className={`btn-pop !py-2.5 !px-4 text-base ${active ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}
              >
                <span className="text-xl">{LANG_META[l].flag}</span>
                <span className="text-sm font-bold">{LANG_META[l].label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 panel">
        <h3 className="mb-3 flex items-center gap-2 text-2xl"><Gauge className="h-6 w-6" /> {t.difficulty}</h3>
        <div className="grid grid-cols-3 gap-2">
          {diffs.map((d) => {
            const active = d.id === difficulty;
            return (
              <button
                key={d.id}
                onClick={() => { sfx.click(); setDifficulty(d.id); }}
                className={`btn-pop flex-col !gap-0 !py-3 !px-2 text-sm ${active ? "bg-primary text-primary-foreground" : "bg-card text-foreground"}`}
              >
                <span className="text-2xl">{d.emoji}</span>
                <span>{d.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 panel">
        <h3 className="mb-3 flex items-center gap-2 text-2xl"><Hand className="h-6 w-6" /> {t.controls}</h3>
        <label className="block">
          <div className="mb-2 flex items-center justify-between text-sm font-bold">
            <span>{t.sensitivity}</span>
            <span className="chip !py-0.5 text-xs">{sensitivity.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.6} max={1.6} step={0.1}
            value={sensitivity}
            onChange={(e) => setSensitivity(parseFloat(e.target.value))}
            className="w-full accent-primary h-3 cursor-pointer"
          />
          <div className="mt-1 flex justify-between text-xs font-semibold text-muted-foreground">
            <span>{t.sensLow}</span>
            <span>{t.sensHigh}</span>
          </div>
        </label>
      </div>

      <div className="mt-4 panel space-y-3">
        <ToggleRow
          icon={muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          label={t.sound}
          value={!muted}
          onToggle={() => { sfx.click(); toggleMuted(); }}
          onText={t.on} offText={t.off}
        />
        <ToggleRow
          icon={<Sparkles className="h-5 w-5" />}
          label={t.effects}
          value={!reducedFx}
          onToggle={() => { sfx.click(); setReducedFx(!reducedFx); }}
          onText={t.on} offText={t.off}
        />
        <ToggleRow
          icon={<Smartphone className="h-5 w-5" />}
          label={t.vibration}
          value={vibrate}
          onToggle={() => { sfx.click(); setVibrate(!vibrate); }}
          onText={t.on} offText={t.off}
        />
      </div>
    </div>
  );
}

function ToggleRow({
  icon, label, value, onToggle, onText, offText,
}: {
  icon: React.ReactNode; label: string; value: boolean; onToggle: () => void; onText: string; offText: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-base font-bold">{icon} {label}</span>
      <button
        onClick={onToggle}
        className={`relative h-9 w-20 rounded-full border-2 border-foreground transition-colors ${value ? "bg-secondary" : "bg-muted"}`}
        aria-pressed={value}
      >
        <span
          className={`absolute top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-card border-2 border-foreground transition-all ${value ? "left-[calc(100%-30px)]" : "left-0.5"}`}
        />
        <span className={`absolute inset-0 flex items-center text-[10px] font-black ${value ? "justify-start pl-2 text-secondary-foreground" : "justify-end pr-2 text-foreground"}`}>
          {value ? onText : offText}
        </span>
      </button>
    </div>
  );
}
