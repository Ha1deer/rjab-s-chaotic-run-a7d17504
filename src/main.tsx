import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(<App />);

// ---- PWA / offline service worker ----
// Only register the SW in production AND when we're NOT inside an iframe
// (Lovable's editor preview runs in an iframe; SWs there cause cache pollution).
const isInIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();
const isPreviewHost =
  typeof window !== "undefined" &&
  (window.location.hostname.includes("id-preview--") ||
    window.location.hostname.includes("lovableproject.com") ||
    window.location.hostname.includes("lovable.app"));

if (isInIframe || isPreviewHost) {
  // Strip any previously-registered SW so we don't serve stale assets in the editor.
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
  }
} else if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Lazy import to keep the main chunk lean; falls back gracefully if missing.
  import("virtual:pwa-register")
    .then(({ registerSW }) => {
      registerSW({ immediate: true });
    })
    .catch(() => {
      /* PWA virtual module unavailable in this environment — ignore */
    });
}
