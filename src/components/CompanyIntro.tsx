import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import logo from "@/assets/astrodeer-logo.webp.asset.json";
import offlineLogo from "@/assets/astrodeer-logo-offline.webp";
import { Button } from "@/components/ui/button";

interface Props {
  onDone: () => void;
}

export function CompanyIntro({ onDone }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2000);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onDone}
      className="company-intro fixed inset-0 z-50 h-full w-full rounded-none p-6 hover:bg-[hsl(var(--intro-background))]"
      aria-label="Developed by AstroDeer Lab"
    >
      <img
        src={Capacitor.isNativePlatform() ? offlineLogo : logo.url}
        onError={(event) => {
          if (!event.currentTarget.src.endsWith(offlineLogo)) event.currentTarget.src = offlineLogo;
        }}
        alt="AstroDeer Lab"
        className="h-auto max-h-full w-full max-w-[480px] object-contain select-none"
        draggable={false}
      />
    </Button>
  );
}
