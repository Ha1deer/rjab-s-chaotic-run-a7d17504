# Ejrii YAA Toohemi!

A Tunisian street runner by **AstroDeer Lab**. TOOHEMI and the dog are drawn on canvas; one static background is selected for each run.

## Development

- `bun install` installs dependencies.
- `bun run dev` serves the game.
- `bun run test` runs tests.

## Android

Capacitor loads bundled production assets from `dist`, not a remote website. Create a fresh production package and sync Android before distributing an updated APK. The studio logo has a bundled fallback for native and offline startup.

The browser PWA caches production assets after installation. Development preview does not register the offline service worker.
