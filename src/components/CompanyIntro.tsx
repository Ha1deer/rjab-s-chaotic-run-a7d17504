import { useEffect } from "react";
import sunsetRabbitLogo from "@/assets/sunset-rabbit-logo.jpg";

interface Props {
  onDone: () => void;
}

export function CompanyIntro({ onDone }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 1600);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={onDone}
      className="company-intro absolute inset-0 z-50 flex items-center justify-center"
      aria-label="Sunset Rabbit intro"
    >
      <img
        src={sunsetRabbitLogo}
        alt="Developed by Sunset Rabbit"
        className="h-full w-full object-contain animate-pop-in"
        draggable={false}
      />
    </button>
  );
}