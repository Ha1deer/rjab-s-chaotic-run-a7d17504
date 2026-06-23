import { useEffect } from "react";
import haiderLogo from "@/assets/haider-intro.png.asset.json";

interface Props {
  onDone: () => void;
}

export function CompanyIntro({ onDone }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2000);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <button
      type="button"
      onClick={onDone}
      className="absolute inset-0 z-50 flex items-center justify-center bg-black animate-fade-in"
      aria-label="Developed by Haider"
      style={{ background: "#000" }}
    >
      <img
        src={haiderLogo.url}
        alt="Developed by Haider"
        className="max-h-[70%] max-w-[80%] object-contain"
        draggable={false}
      />
    </button>
  );
}
