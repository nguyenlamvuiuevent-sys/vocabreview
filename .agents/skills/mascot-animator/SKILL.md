---
name: mascot-animator
description: High-craft 60fps interactive SVG mascot animation system for LVUP! (Lam Vu's English Lab) using anatomical <g> rigging, phase-shifted follow-through physics, spring squash & stretch, randomized idle life, safe desktop/mobile eye tracking, 10 expression states, and typewriter-synced lip-sync.
---

# Mascot Animator Skill (LVUP! 60fps SVG Character Rigging)

Use this skill whenever designing, rigging, animating, or integrating the LVUP! Frog Mascot (or any interactive SVG UI mascot).

## 1. Strict 60fps GPU Performance Discipline
- **Animate ONLY `transform` and `opacity`.** Never animate `top`, `left`, `width`, `height`, `d`, `filter`, or `box-shadow` in continuous loops or reactions.
- Always declare `transform-box: fill-box;` on every animated SVG `<g>` so percentage `transform-origin` resolves accurately to each anatomical joint across iOS Safari, Chrome, and Firefox.
- Apply `will-change: transform` (or `transform, opacity`) only on actively animated rig layers.
- Always honor `@media (prefers-reduced-motion: reduce)`: stop continuous idle/jump loops, disable typewriter streaming, and keep instant, clean static state swaps.
- Pure vanilla HTML/CSS/JS only — zero external animation libraries or build tools so iOS Safari loads instantaneously.

## 2. Anatomical SVG Rigging (`<g>` Layer Separation)
Keep each visual layer cleanly separated with explicit semantic IDs and joint-accurate `transform-origin`:
- `#frog-ripple` (`50% 50%`) — Water ripple rings expanding around the lily pad on landing, poke, or idle rustle.
- `#frog-shadow` (`50% 50%`) — Contact shadow beneath the lily pad; scales and fades inversely with jump height.
- `#frog-lotus` (`50% 100%`) — Floating lotus leaf; dips/tilts with phase-shifted follow-through (`80–120ms` behind body).
- `#frog-body` (`50% 100%`) — Plump frog torso & head root for squash-and-stretch, plus `#frog-belly` (`50% 60%`) for slow organic belly/throat breathing.
- `#frog-hands` — Independent left (`90% 35%`) and right (`10% 35%`) arms anchored at shoulders, plus contextual props (mini book, golden trophy).
- `#frog-eyes` (`50% 50%`) — Sclera + `#frog-pupils` (`50% 50%`, twin white specular highlights) + `#frog-eyelids` (`50% 0%`, blink/wink/squint/determined brows).
- `#frog-mouth` (`50% 50%`) — Expressive mouth shapes cross-faded cleanly by state + 2-frame talking shapes for lip-sync.
- `#frog-blush` (`50% 50%`) — Rosy pink cheeks that scale/brighten with joy or embarrassment.
- `#frog-fx` (`50% 50%`) — Non-blocking overlay FX (stars, confetti, combo halo, sweat drop, `?`/`?!`, `...`, lightbulb, focus/determined spark, crown, trophy, sunbeams, `Zzz` + moon).

## 3. Game-Grade Motion Principles (Duolingo / Nintendo Feel)
- **Anticipation:** Compress downward (`scaleX: 1.14–1.18, scaleY: 0.82–0.86`) before launching upward.
- **Squash & Stretch + Spring Overshoot:** Never use `linear` or stiff `ease-in-out` for pops, taps, or jumps. Use `cubic-bezier(0.34, 1.56, 0.64, 1)` (`--ease-mascot-spring`).
  - Tap reaction: `0%` neutral → `16%` squash (`scaleX: 1.18, scaleY: 0.82, translateY(4px)`) → `46%` spring overshoot (`scaleX: 0.88, scaleY: 1.14, translateY(-14px)`) → `72%` cushion (`scaleX: 1.07, scaleY: 0.94`) → `100%` settle.
- **Phase-Shifted Follow-Through (`80–120ms` lag):**
  1. `#frog-body` moves at `0ms`.
  2. `#frog-lotus` dips/tilts at `+95ms` delay.
  3. `#frog-shadow` contracts inversely at apex and widens on landing.
  4. `#frog-ripple` expands outward at `+110ms` delay (`opacity: 0.72 → 0`).
- **Idle Variance (Living Character):**
  - Randomized blink interval `2.8s–5.5s` via `setTimeout`, with ~26% chance of a double-blink.
  - Slow background belly/throat breathing (`~3.2s`).
  - Occasional random side-glance or gentle lotus water rustle (`5.5s–9.5s`).

## 4. Safe Eye Tracking & Typewriter Lip-Sync
- **Desktop (`@media (hover: hover) and (pointer: fine)`):** Track `pointermove` via `requestAnimationFrame`, strictly clamping `#frog-pupils` travel within `±2.5px` so pupils never clip outside the sclera.
- **Mobile / Touch:** Glance `#frog-pupils` toward the user's tapped answer/button (clamped `±2.5px` for `~900ms`), and gently direct gaze toward the study stage while thinking/reading.
- **Typewriter Lip-Sync:** Stream speech-bubble text character-by-character while cycling `#frog-mouth` open/mid shapes on syllable beats; snap cleanly back to the current `data-state` mouth shape the instant typing completes.

## 5. 10-State Expression Machine (`data-state`)
Drive expressions via a single `data-state` attribute (plus optional `data-variant`) with zero SVG teardown:
1. `ready` — Cheerful welcome wave, bright specular pupils, 3 `#CCFF00` stars.
2. `reading` — Holding mini book, gentle left-right reading eye scan, soft smile.
3. `thinking` — Contemplative `~` mouth, floating `...` dots (or lightbulb on hint; lotus nudge after 15s idle).
4. `focus` — Slight forward lean, focused eyes + subtle brow, attentive posture during typing/building.
5. `determined` — Confident angled brows, upbeat grin, clenched cheer pose, `#CCFF00` spark aura (weak/retry/low-hearts).
6. `combo` — Joy jump with phase-shifted lotus dip, `^ ^` / `★ ★` / `♥ ♥` eyes, 3-color confetti + spinning cobalt halo.
7. `confused` — Gentle side shake, glancing/wobbly eyes, sweat drop + `?` bounce on wrong answer.
8. `retry` — Playful defending squint, encouraging cheer arms, `?!` bounce when retrying missed words.
9. `late_night` — Droopy eyelids (`22:00–04:59`), slow nod-off + quick startle, yawn/smile cycle, crescent moon + `z z Z`.
10. `trophy` — Celebratory double-hop, anime sparkle eyes, dropping gold crown, raised trophy cup + spinning sunrays.

## 6. LVUP! Bold Neo-Editorial & Responsive Dock Constraints
- **Brand Palette:** Ink `#131313` crisp outlines (`4.2–4.4px` stroke), hard shadows (`2px–4px 0 #131313`), Cobalt `#1C46F5`, Lime `#CCFF00` / `#D2FF52`, soft white cards.
- **Mobile Compact Dock Bar (`max-width: 768px`):** Lock `#mobile-mascot-bar` height strictly to `56px` (`min-height: 56px; max-height: 56px`) with `overflow: visible` on the bar, dock, button, and SVG so jumps and FX bursts never clip the frog's head AND never push `#stage-card` or overlap prompts on `390x844`.
- **Desktop Floating Corner (`min-width: 769px`):** Anchor bottom-right with smooth drag (clamped to viewport), feedback-banner clearance, and `visualViewport` keyboard avoidance.
