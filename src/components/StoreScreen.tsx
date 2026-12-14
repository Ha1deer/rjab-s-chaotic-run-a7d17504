import { ArrowLeft, Coins, Check, Lock } from "lucide-react";
import { useGameStore, SKINS, type SkinId } from "@/game/store";
import { useT } from "@/game/useT";
import { sfx } from "@/game/audio";
import { useState } from "react";
import { SkinPreview } from "./SkinPreview";
import { Button } from "@/components/ui/button";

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
    <div className="absolute inset-0 flex flex-col bg-background p-4 overflow-auto">
      <header className="flex items-center justify-between gap-3 sticky -top-4 z-10 bg-background py-3">
        <div className="flex items-center gap-3">
          <Button aria-label={t.back} onClick={() => { sfx.click(); onBack(); }} className="btn-pop bg-card text-foreground !px-4 !py-3">
            <ArrowLeft className="h-5 w-5" />
          </Button>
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
            <div key={skin.id} className={`rounded-lg border-2 border-border bg-card p-3 flex flex-col items-center text-center ${isEquipped ? "ring-2 ring-primary" : ""}`}>
              <div className="grid place-items-center h-40">
                <SkinPreview id={skin.id} label={meta?.name ?? skin.id} />
              </div>
              <h3 className="mt-2 text-base font-black leading-tight min-h-[2.5rem] flex items-center">{meta?.name ?? skin.id}</h3>
              <p className="text-xs font-semibold text-muted-foreground min-h-[2.5rem]">{meta?.desc ?? ""}</p>
              {isEquipped ? (
                <span className="btn-pop mt-2 bg-primary text-primary-foreground !py-2 !px-3 text-xs pointer-events-none">
                  <Check className="h-4 w-4" /> {t.equipped}
                </span>
              ) : isOwned ? (
                <Button
                  onClick={() => { sfx.click(); equip(skin.id); }}
                  aria-label={`${t.owned}: ${meta?.name ?? skin.id}`} className="btn-pop mt-2 bg-secondary text-secondary-foreground !py-2 !px-3 text-xs"
                >
                  {t.owned}
                </Button>
              ) : (
                <Button
                  onClick={() => handleBuy(skin.id, skin.price)}
                  aria-label={`${t.unlock} ${meta?.name ?? skin.id}, ${skin.price} ${t.coins}`} className="btn-pop mt-2 bg-accent text-accent-foreground !py-2 !px-3 text-xs"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <Coins className="h-3.5 w-3.5" /> {skin.price}
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {flash && (
        <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 chip bg-destructive text-destructive-foreground">
          {flash}
        </div>
      )}
    </div>
  );
}
