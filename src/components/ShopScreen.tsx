import { ArrowLeft, Coins, Check, Lock } from "lucide-react";
import { useState } from "react";
import { useGameStore, SKINS, type SkinId } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import rjabRun from "@/assets/toohemi-run-1.png";

export function ShopScreen({ onBack }: { onBack: () => void }) {
  const { t } = useT();
  const coins = useGameStore((s) => s.coins);
  const owned = useGameStore((s) => s.ownedSkins);
  const equipped = useGameStore((s) => s.equippedSkin);
  const buy = useGameStore((s) => s.buySkin);
  const equip = useGameStore((s) => s.equipSkin);
  const [toast, setToast] = useState<string | null>(null);

  const handleAction = (id: SkinId, price: number) => {
    sfx.click();
    if (owned.includes(id)) {
      equip(id);
    } else {
      if (coins < price) {
        setToast(t.notEnough);
        setTimeout(() => setToast(null), 1500);
        return;
      }
      buy(id);
      sfx.coin();
    }
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-sky p-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-4 !py-3">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="title-pop text-4xl">{t.shop}</h2>
        </div>
        <span className="chip text-base"><Coins className="h-5 w-5 text-accent" /> {coins}</span>
      </header>

      <p className="mt-4 text-base font-semibold text-foreground/80">{t.selectSkin}</p>

      <div className="mt-3 grid flex-1 grid-cols-2 gap-3 overflow-auto pb-4">
        {SKINS.map((s) => {
          const isOwned = owned.includes(s.id);
          const isEquipped = equipped === s.id;
          const skinT = t.skins[s.id];
          return (
            <button
              key={s.id}
              onClick={() => handleAction(s.id, s.price)}
              className={`panel relative flex flex-col items-center gap-2 !p-3 transition-transform active:scale-95 ${isEquipped ? "ring-4 ring-primary" : ""}`}
            >
              <div className="aspect-square w-full overflow-hidden rounded-2xl bg-gradient-sky flex items-center justify-center">
                <img
                  src={rjabRun}
                  alt={skinT.name}
                  className={`h-3/4 w-3/4 object-contain ${!isOwned ? "opacity-60" : ""}`}
                  style={{ filter: s.tint }}
                />
                {!isOwned && (
                  <div className="absolute inset-3 flex items-center justify-center rounded-2xl bg-foreground/10 backdrop-blur-[1px]">
                    <Lock className="h-10 w-10 text-foreground/70" />
                  </div>
                )}
              </div>
              <div className="text-center">
                <div className="font-bold leading-tight">{skinT.name}</div>
                <div className="text-xs text-muted-foreground">{skinT.desc}</div>
              </div>
              <div className={`mt-auto inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${
                isEquipped ? "bg-primary text-primary-foreground" :
                isOwned ? "bg-secondary text-secondary-foreground" :
                "bg-accent text-accent-foreground"
              }`}>
                {isEquipped ? (<><Check className="h-4 w-4" />{t.equipped}</>) :
                 isOwned ? t.owned :
                 (<><Coins className="h-4 w-4" />{s.price}</>)}
              </div>
            </button>
          );
        })}
      </div>

      {toast && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 panel bg-destructive text-destructive-foreground animate-pop-in">
          {toast}
        </div>
      )}
    </div>
  );
}
