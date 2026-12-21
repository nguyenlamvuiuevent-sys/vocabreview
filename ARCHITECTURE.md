# LVUP! (Lam Vu's English Lab) — Architecture

Pure vanilla HTML/CSS/JS with native ES Modules (`type="module"`), zero build tools, deployed directly to Vercel.

## File Responsibilities (One-Way Dependency Graph)
- `index.html` — Clean semantic shell linking `./favicon.svg`, `./style.css`, Tailwind Play CDN config, and `<script type="module" src="./app.js"></script>`. Zero inline JS handlers.
- `style.css` — Bold Neo-Editorial theme (Cobalt grid, `#131313` hard borders, `#D2FF52` / `#CCFF00` lime accents), `@media (hover: hover)`, responsive `390x844` & desktop layouts, `@media print` A4 sheets, and GPU 60fps animations (`transform`/`opacity`).
- `data-default.js` — Static constants (`SEED`, `RANKS`, `KEYS`, `SRS_INTERVALS_MS`, `SVG_ICONS`, `DEFAULT_PROFILE`, `STORAGE_KEYS`) and `isCjk()`. Zero imports.
- `storage.js` — Exclusive owner of `localStorage` persistence, SM-2 + S1–S5 SRS scheduling, profile XP/rank/streak rollover, item migration/normalization, and `lvup_vocab.json` Export/Copy/Import (Merge/Replace). Imports `data-default.js`.
- `audio.js` — 2-layer synchronous vocab pronunciation (pre-fetched dictionary MP3 singleton + iOS-safe `speechSynthesis` fallback), WebAudio organic tactile SFX (ascending combo scale), and 3-track Splash Intro WebAudio jingle. Imports `data-default.js`.
- `mascot.js` — 9-layer lotus-leaf frog SVG, 6-state expression machine, 30 dialogue lines, lip-sync, eye-tracking, drag/poke interactions, `visualViewport` keyboard avoidance, and mobile/desktop dock switching. Imports `audio.js`.
- `app.js` — Main coordinator importing the modules above: Splash Intro + FLIP handoff, 4 views (Study Stage, Vocab Manager, Settings Drawer, Session Report), 11 exercise modes, mobile one-hand gestures, modal scroll lock, mic cleanup, A4 print, and desktop shortcuts.
- `vercel.json` — Sets `Cache-Control: no-cache` on `/`, `.html`, `.css`, `.js` so iOS Safari always fetches fresh deploys.

## Preserved `localStorage` Keys (DO NOT RENAME)
- `lvup_profile_v1` — User profile, XP, rank, streak, daily goal, Kid Mode, sound, accent (`US`/`UK`), hearts, and language filter.
- `mochinook_vocab_v2` — Vocabulary array with SRS (`srs` S1–S5, `nextReview`/`nextReviewAt`, `intervalDays`, `easeFactor`, `wrongCount`, `wrongStreak`).
- Auxiliary keys: `lvup_active_session_v1` (mid-session restore), `lvup_auto_next_v1` (Auto-Next toggle).

## Core UI/UX Rules
- **Bold Neo-Editorial:** Cobalt `#1C46F5`, Lime `#D2FF52`/`#CCFF00`, Ink `#131313`, soft `#F7F7F7`, crisp 1.5–2px borders; guard hover effects with `@media (hover: hover)`.
- **Mobile One-Hand (`<= 768px`):** Frog docks in a fixed 56px horizontal bar (`#mobile-mascot-bar`); answers sit in thumb zone (`100px–140px` air cushion), tap-anywhere next (`280ms` lock), swipe left/right (`>= 55px`), Auto-Next (`850ms`), `visualViewport` keyboard lift, modal scroll lock, `env(safe-area-inset-*)`.
- **Desktop (`>= 769px`):** Mascot floats bottom-right with cursor eye-tracking and drag; shortcuts (`Space`, `Q/W/E/R`, `1-4`, `H`, `Backspace`, `Enter`, `Esc`) lock inside inputs, modals, and Splash Intro.
- **iOS Safari Audio:** Never `await` before playing audio inside tap handlers; call `speechSynthesis.cancel()` only if `speaking || pending`; keep `window.__currentUtterance` anchored against WebKit GC.

## Local Development
ES Modules require an HTTP server (do not open via `file://`):
```bash
python3 -m http.server 8080
# Open http://localhost:8080
```
