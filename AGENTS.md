# Project rules
- Keep runner poses in `src/game/runner.ts` independent of collision physics; animation must not alter difficulty or hitboxes.
- Use semantic CSS palette tokens for new canvas character artwork; read them once when the engine is created to avoid per-frame DOM work.
- Keep a bundled intro-logo fallback alongside its CDN pointer for native Android and offline browser startup; the fallback is intentional, not an unused download.
- Keep backgrounds static and choose one scene per run; camera motion must not animate the background image.
- Render store previews and gameplay outfits through the same procedural runner and token palettes, so equipped skins match their previews without recolouring skin or changing hitboxes.
- Keep game progress and daily chests in the existing offline game store; these device-local rewards do not require sign-in or an online service.
- Put pickup durations and daily reward eligibility in shared pure rules, so the engine, store and tests agree.
- Keep painted obstacle CDN pointers with bundled fallbacks; native Android uses the bundle and browsers fall back if the asset host is unavailable.
