---
name: mascot-animator
description: High-craft 60fps interactive SVG mascot animation system using anatomical <g> rigging, spring/overshoot physics, squash & stretch, organic idle loops, randomized blinking, cursor eye-tracking, and a 6-state reactive state machine.
---

# Mascot Animator Skill (60fps Interactive SVG Rigging)

Use this skill whenever designing, rigging, animating, or hooking an interactive SVG character/mascot into a web application.

## 1. Anatomical SVG Rigging (`<g>` Separation)

Always separate the mascot SVG into distinct semantic `<g>` groups so each body part moves independently around its natural anatomical joint:

- `shadow`: Soft ground contact shadow beneath the mascot/base. Dynamically shrinks and lightens when the mascot jumps up (`scaleX` / `scaleY` + `opacity`).
- `body`: Main torso/core. Anchored at the bottom (`transform-origin: 50% 90%`) for breathing and squash-and-stretch compression.
- `limbs`: Left/right arms and legs (`arm-l`, `arm-r`, `legs`), each anchored precisely at the shoulder/hip joint.
- `head`: Head silhouette + ear/eye bumps, anchored at the neck/base (`transform-origin: 50% 82%`) for natural tilts and nods.
- `eyes`: Outer eye shapes and eyelids, anchored at vertical eye center (`transform-origin: 50% 50%`) for crisp `scaleY` blinks.
- `pupils`: Inner pupils + crisp white specular highlights (`specular highlight` circles) inside `eyes` for smooth cursor-tracking (`translate3d`).
- `mouth`: Expressive mouth variants per state, smoothly cross-faded via `opacity` + subtle `transform`.

### Mandatory CSS Transform Rules
- Set `transform-box: fill-box;` on every animated `<g>` group so percentage `transform-origin` values resolve accurately to that group's bounding box across all browsers (Chrome, Safari/iOS, Firefox).
- Set `will-change: transform;` (or `transform, opacity`) only on actively animated sub-groups.
- Keep organic, cute, hand-drawn rounded shapes, rosy cheeks, and crisp white eye specular highlights — never flatten the character into stiff geometric primitives.

## 2. Performance Discipline (Strict 60fps)

- **Animate ONLY `transform` and `opacity`.** Never animate `top`, `left`, `width`, `height`, `d`, `filter`, or `box-shadow` in continuous loops.
- Always respect `@media (prefers-reduced-motion: reduce)` by disabling continuous motion loops and keeping clean static state transitions.
- Use `requestAnimationFrame` for pointer eye-tracking and clamp pupil travel tightly (e.g. `±2.5px`) so pupils never clip outside the sclera/eyes. Pause pointer tracking on touch-only devices.

## 3. Spring Physics & Squash-and-Stretch

- **Never use `linear` or stiff `ease-in-out` for jumps, bounces, or reactions.**
- Use **Spring / Overshoot Easing** `cubic-bezier(0.34, 1.56, 0.64, 1)` for energetic pops, jumps, speech bubbles, and expression changes.
- Use **Anticipation → Squash & Stretch → Elastic Recovery** on every jump/tap:
  1. `0% → 16%`: Anticipation squash (`translateY(4px) scale(1.18, 0.80)`) while shadow widens (`scale(1.12)`).
  2. `16% → 48%`: Stretch launch (`translateY(-22px) scale(0.86, 1.18)`) while shadow shrinks & softens (`scale(0.68)`, `opacity: 0.45`).
  3. `48% → 76%`: Landing squash (`translateY(3px) scale(1.12, 0.88)`).
  4. `76% → 100%`: Spring settle (`translateY(0) scale(1, 1)`).

## 4. Living Idle System

A living mascot never looks frozen:
- **Slow background breathing:** Infinite gentle torso/head cycle (`~3.2s`) using subtle `scale(0.985, 1.02)` and `translateY(-2.5px)`.
- **Randomized JS blinking:** Schedule natural blinks via `setTimeout` at random intervals between `3000ms` and `6000ms`. Include a ~25% chance of a cute **double-blink** (`115ms` close → `95ms` open → `115ms` close).
- **Micro head-tilt / glance:** Occasionally apply a gentle head tilt (`±4deg`) during idle, plus live cursor-following `pupils` on desktop.

## 5. 6-State Reactive State Machine

Drive the mascot via a single `data-state` attribute on the root SVG (zero DOM/SVG teardown):

1. `idle` — Calm breathing (`3.2s`), randomized blinking (`3–6s`), cursor-following pupils, occasional gentle head tilt.
2. `happy` — Cheerful squash-and-stretch hop, smiling arc mouth, upbeat arm wave (triggered on tap or small positive actions).
3. `excited` — High-energy groove bounce, cool shades / sparkling stars, rhythmic wave (triggered on streaks / combos ≥ 3).
4. `oops` — Gentle encouraging head-shake, rosy cheeks, comforting expression + warm cheer heart (triggered on wrong answers / errors).
5. `thinking` — Curious tilted head, contemplative mouth, floating thought dots, soft beckoning arm (triggered after prolonged user inactivity `~18s`).
6. `celebrate` — Big spring jump, golden crown/sparkles, star-lit eyes, mini celebratory particle burst (triggered on correct answers, level-ups, daily goals, session completion).

## 6. Global Persistence & Non-Blocking UX

- Mount the mascot in a top-level `position: fixed` overlay (`pointer-events: none` wrapper; `pointer-events: auto` on mascot & speech bubble) so it persists smoothly across all tabs, quizzes, modals, and drawers.
- Adapt size & position smoothly by screen context:
  - **Prominent / Overview / Report:** `110–130px` mobile, `130–160px` desktop.
  - **Active Study / Quiz / Modal:** Compact corner `68–80px` mobile, `100–120px` desktop, safely clear of bottom docks and action buttons.
- **Virtual keyboard & input avoidance:** Listen to `focusin`/`focusout` on inputs and `window.visualViewport` resize so the mascot automatically glides clear of mobile keyboards and active text fields.
- **Optional gentle drag:** Allow pointer dragging with viewport clamping, distinguishing tap (`< 6px` movement) from drag (`>= 6px`).
- **Micro Speech Bubble:** Short 1-sentence encouraging messages on tap or key events, with a tiny dismiss button (`×`) and automatic fade-out after `~3.5s`.
