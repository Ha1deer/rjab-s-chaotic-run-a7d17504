import { ArrowLeft, Coins, Check, Lock } from "lucide-react";
import { useGameStore, SKINS, type SkinId } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import { useState } from "react";

// Procedural preview of each character — matches the drawn TOOHEMI style
// so the store feels like part of the game, not a stock catalog.
function SkinPreview({ id }: { id: SkinId }) {
  const styles: Record<SkinId, { skin: string; shirt: string; pants: string; hat?: string; accent?: string }> = {
    classic:  { skin: "#f2c8a0", shirt: "#e94b3c", pants: "#1e3a8a" },
    football: { skin: "#f2c8a0", shirt: "#c8102e", pants: "#ffffff", accent: "#c8102e" },
    groom:    { skin: "#f2c8a0", shirt: "#ffffff", pants: "#111111", hat: "#111111" },
    tourist:  { skin: "#f2c8a0", shirt: "#3ec28f", pants: "#c48a4a", hat: "#f5d67a" },
  };
  const s = styles[id];
  return (
    <svg viewBox="0 0 100 130" className="h-32 w-24 drop-shadow-[0_6px_0_rgba(0,0,0,0.35)]">
      {/* legs */}
      <rect x="35" y="82" width="12" height="30" rx="3" fill={s.pants} stroke="#111" strokeWidth="3" />
      <rect x="53" y="82" width="12" height="30" rx="3" fill={s.pants} stroke="#111" strokeWidth="3" />
      {/* shoes */}
      <ellipse cx="41" cy="115" rx="10" ry="5" fill="#111" />
      <ellipse cx="59" cy="115" rx="10" ry="5" fill="#111" />
      {/* body */}
      <rect x="28" y="52" width="44" height="36" rx="8" fill={s.shirt} stroke="#111" strokeWidth="3" />
      {s.accent && <rect x="28" y="65" width="44" height="6" fill={s.accent} opacity="0.6" />}
      {/* arms */}
      <rect x="18" y="55" width="12" height="26" rx="6" fill={s.shirt} stroke="#111" strokeWidth="3" />
      <rect x="70" y="55" width="12" height="26" rx="6" fill={s.shirt} stroke="#111" strokeWidth="3" />
      {/* head */}
      <circle cx="50" cy="30" r="18" fill={s.skin} stroke="#111" strokeWidth="3" />
      {/* eyes */}
      <circle cx="44" cy="30" r="2.2" fill="#111" />
      <circle cx="56" cy="30" r="2.2" fill="#111" />
      {/* smile */}
      <path d="M43 37 Q50 42 57 37" stroke="#111" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* hat */}
      {s.hat && (id === "groom"
        ? <rect x="30" y="8" width="40" height="10" fill={s.hat} stroke="#111" strokeWidth="3" />
        : <path d="M30 22 Q50 6 70 22 L74 26 L26 26 Z" fill={s.hat} stroke="#111" strokeWidth="3" />)}
    </svg>
  );
}

export function StoreScreen({ onBack }: { onBack: () => void }) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const owned = useGameStore((s) => s.ownedSkins);
  const equipped = useGameStore((s) => s.equippedSkin);
  const buy = useGameStore((s) => s.buySkin);
  const equip = useGameStore((s) => s.equipSkin);
  const [flash, setFlash] = useState<string | null>(null);

  const handleBuy = (id: SkinId, price: number) => {
    sfx.click();
    if (coins < price) {
      setFlash(t.notEnough);
      setTimeout(() => setFlash(null), 1500);
      return;
    }
    buy(id);
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-sunset p-5 overflow-auto">
      <header className="flex items-center justify-between gap-3 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-4 !py-3">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="title-pop text-4xl">{t.shop}</h2>
        </div>
        <span className="chip"><Coins className="h-4 w-4 text-accent" /> {coins}</span>
      </header>

      <p className="mt-3 text-sm font-bold text-foreground/80">{t.selectSkin}</p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {SKINS.map((skin) => {
          const isOwned = owned.includes(skin.id);
          const isEquipped = equipped === skin.id;
          const meta = t.skins[skin.id];
          return (
            <div key={skin.id} className={`panel flex flex-col items-center text-center ${isEquipped ? "ring-4 ring-primary" : ""}`}>
              <div className="grid place-items-center h-36">
                <SkinPreview id={skin.id} />
              </div>
              <h3 className="mt-2 text-lg font-black leading-tight">{meta?.name ?? skin.id}</h3>
              <p className="text-xs font-semibold text-muted-foreground min-h-[2rem]">{meta?.desc ?? ""}</p>
              {isEquipped ? (
                <span className="btn-pop mt-2 bg-primary text-primary-foreground !py-2 !px-3 text-xs pointer-events-none">
                  <Check className="h-4 w-4" /> {t.equipped}
                </span>
              ) : isOwned ? (
                <button
                  onClick={() => { sfx.click(); equip(skin.id); }}
                  className="btn-pop mt-2 bg-secondary text-secondary-foreground !py-2 !px-3 text-xs"
                >
                  {t.owned}
                </button>
              ) : (
                <button
                  onClick={() => handleBuy(skin.id, skin.price)}
                  className="btn-pop mt-2 bg-accent text-accent-foreground !py-2 !px-3 text-xs"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <Coins className="h-3.5 w-3.5" /> {skin.price}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {flash && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 chip bg-destructive text-destructive-foreground">
          {flash}
        </div>
      )}
    </div>
  );
}
