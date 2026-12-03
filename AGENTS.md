# Project rules
- Keep runner poses in `src/game/runner.ts` independent of collision physics; animation must not alter difficulty or hitboxes.
- Use semantic CSS palette tokens for new canvas character artwork; read them once when the engine is created to avoid per-frame DOM work.
- Keep a bundled intro-logo fallback alongside its CDN pointer for native Android and offline browser startup; the fallback is intentional, not an unused download.
- Keep backgrounds static and choose one scene per run; camera motion must not animate the background image.