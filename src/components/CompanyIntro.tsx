import { useEffect } from "react";
import haiderLogo from "@/assets/haider-intro.png";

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
      className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in"
      aria-label="Developed by Haider"
      style={{ background: "#000" }}
    >
      <img
        src={haiderLogo}
        alt="Developed by Haider"
        className="max-h-[70vh] max-w-[80vw] object-contain select-none"
        draggable={false}
      />
    </button>
  );
}
