---
name: ui-sound-design
description: Organic, warm, tactile Web Audio API UI sound synthesis (Duolingo / Nintendo / Apple style) using BiquadFilterNode low-pass shaping, smooth ADSR envelopes, harmonic layering, and combo pitch scaling — zero harsh square/sawtooth buzzes or raw flat sine beeps.
---

# UI Sound Design Skill (Warm Tactile Web Audio)

Use this skill whenever building or replacing UI sound effects in a web application using the Web Audio API.

## 1. Core Acoustic Principles

- **Never use raw `square` or `sawtooth` oscillators**, and never play a flat single `sine` beep without envelope shaping — they sound harsh, cheap, and robotic ("AI beep / 8-bit buzzer").
- **Always shape with a smooth ADSR envelope:**
  - Soft attack (`5ms–12ms`) using `linearRampToValueAtTime` from a tiny floor (`0.0001`) to peak gain to prevent speaker click/pop artifacts.
  - Natural exponential decay (`exponentialRampToValueAtTime` toward `0.0001`) resembling physical resonance (wood, marimba bar, kalimba tine, water droplet).
- **Always route through a warm `BiquadFilterNode` (`type = 'lowpass'`):**
  - Cut harsh upper frequencies (`1400Hz–2800Hz`, gentle `Q = 0.7–1.4`) to give every UI sound a plush, rounded, Apple/Nintendo-grade warmth.
- **Layer gentle harmonics instead of loud single tones:**
  - Combine a warm fundamental (`sine` or filtered `triangle`) with a soft overtone (`2x` or `3x` frequency at `15%–25%` volume with faster decay) to evoke wooden marimba / kalimba resonance.
- **Safari / iOS Autoplay Safety:**
  - Lazily initialize a shared `AudioContext` (`window.AudioContext || window.webkitAudioContext`) and automatically `resume()` on the first user gesture (`pointerdown` / `keydown`).
  - Wrap all Web Audio calls in `try / catch` and always respect the app's mute/sound setting.

## 2. Standard Tactile Sound Palette

| Event | Acoustic Model | Synthesis Recipe |
| --- | --- | --- |
| `tap` / `flip` | Soft wooden click / water pop | Very short (`45–65ms`) warm `sine` pitch drop (`520Hz → 240Hz`) + subtle filtered noise/click transient through `lowpass 1800Hz`, attack `5ms`, low volume (`0.11`). |
| `correct` | Warm marimba / kalimba two-note interval | Rising major 3rd or perfect 5th (`C5 → E5` or `C5 → G5`), fundamental `sine` + soft `triangle` overtone (`2x` freq, faster decay) through `lowpass 2400Hz`. **Pitch scales gently up with Combo streak** (`semitoneShift = Math.min(combo, 8) * 0.5–1` semitone) so streaks feel progressively rewarding! |
| `wrong` | Gentle muted double wood-knock | Soft warm low knock (`260Hz → 195Hz`, then `195Hz → 155Hz`, `95ms` apart) with `sine` + `lowpass 900Hz`, soft attack `8ms`, low volume (`0.13`) — reassuring, never punishing or buzzy. |
| `complete` | Bright kalimba/marimba arpeggio | 3–4 note ascending major-7th / major triad chord (`C5 → E5 → G5 → C6`, spaced `75ms`), warm overtone shimmer, graceful `360ms` tail through `lowpass 2800Hz`. |
| `boing` (Mascot tap) | Playful soft elastic bounce | Gentle upward pitch glide (`320Hz → 580Hz → 490Hz`) with `sine` + soft `2x` harmonic through `lowpass 2000Hz`, attack `6ms`, `160ms` decay — cute, bouncy, never shrill. |

## 3. Mixing & Dynamics Guardrails

- Keep individual voice peaks modest (`0.08–0.22`) and route through a master `GainNode` (or subtle `DynamicsCompressorNode`) so rapid taps or combo bursts never clip or distort on phone speakers.
- Always disconnect or stop oscillator/buffer nodes cleanly right after release (`stop(endTime + 0.02)`) to avoid memory leaks.
