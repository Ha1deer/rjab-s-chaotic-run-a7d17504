import type { CapacitorConfig } from "@capacitor/cli";

// Offline-first config: no `server.url` → the WebView loads the
// bundled `dist/` assets directly. The APK works fully offline and
// is NOT tied to the Lovable preview URL.
const config: CapacitorConfig = {
  appId: "app.lovable.a0d559163e004f8d9e03effbbf85e93f",
  appName: "Ejrii YAA Rjab!",
  webDir: "dist",
  bundledWebRuntime: false,
  android: {
    allowMixedContent: false,
    backgroundColor: "#2d1b4e",
  },
  ios: {
    contentInset: "always",
    backgroundColor: "#2d1b4e",
  },
};

export default config;
