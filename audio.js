// ---- WebAudio Tactile SFX, 3-Track Splash Jingle & iOS-Safe 2-Layer Vocab TTS Engine ----
import { isCjk } from './data-default.js';

// Runtime hooks injected by app.js (avoids circular imports)
let audioConfig = {
  isSoundEnabled: () => true,
  getPreferredAccent: () => 'US',
  isIntroActive: () => false
};

export function configureAudio(config = {}) {
  audioConfig = { ...audioConfig, ...config };
}

// ---- Organic Tactile Web Audio Sound Engine (Duolingo / Nintendo / Apple aesthetic) ----
// Strictly sine/triangle + warm BiquadFilterNode low-pass + 5-10ms anti-click ADSR (zero square/sawtooth)
let speechRate = 1;
let audioCtx = null;
let audioMaster = null;
let audioUnlocked = false;
let ttsAudioSingleton = null;
let ttsAudioPrimed = false;
let ttsMp3StallTimer = null;
let activeSpeechUtterance = null;

export function isIosDevice() {
  try {
    return /iPad|iPhone|iPod/.test(navigator.userAgent || '')
      || (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints) > 1);
  } catch (_) {
    return false;
  }
}

const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getTtsAudioSingleton() {
  if (!ttsAudioSingleton) {
    const a = document.createElement('audio');
    a.preload = 'auto';
    a.playsInline = true;
    try {
      a.setAttribute('playsinline', '');
      a.setAttribute('webkit-playsinline', '');
    } catch (_) {}
    ttsAudioSingleton = a;
  }
  return ttsAudioSingleton;
}

function primeTtsAudioSingleton() {
  try {
    if (ttsAudioPrimed || activeTtsAudio) return;
    const a = getTtsAudioSingleton();
    if (!a) return;
    a.onended = null;
    a.onerror = null;
    a.onplaying = null;
    a.muted = true;
    a.volume = 0;
    a.src = SILENT_WAV_DATA_URI;
    // Synchronously play 1-frame silent WAV inside first touch gesture so iOS unlocks the shared <audio> element
    const p = a.play();
    const onUnlocked = () => {
      ttsAudioPrimed = true;
      if (activeTtsAudio === a) return;
      try {
        a.pause();
        a.muted = false;
        a.volume = 1;
      } catch (_) {}
    };
    const onBlocked = () => {
      // Keep ttsAudioPrimed = false if blocked outside a user gesture so the next real tap unlocks it
      if (activeTtsAudio === a) return;
      try {
        a.pause();
        a.muted = false;
        a.volume = 1;
      } catch (_) {}
    };
    if (p && typeof p.then === 'function') {
      p.then(onUnlocked).catch(onBlocked);
    } else {
      onUnlocked();
    }
  } catch (_) {}
}

export function ensureAudioCtx(allowWhileMuted = false) {
  if (!allowWhileMuted && !audioConfig.isSoundEnabled()) return null;
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtor();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, audioCtx.currentTime);
      comp.knee.setValueAtTime(18, audioCtx.currentTime);
      comp.ratio.setValueAtTime(4, audioCtx.currentTime);
      comp.attack.setValueAtTime(0.005, audioCtx.currentTime);
      comp.release.setValueAtTime(0.12, audioCtx.currentTime);
      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.88, audioCtx.currentTime);
      comp.connect(masterGain);
      masterGain.connect(audioCtx.destination);
      audioMaster = comp;
    }
    if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch (_) {
    return null;
  }
}

// Synchronous iOS Safari & PWA Audio Unlock (MUST run synchronously inside touchstart/pointerdown/click call stack)
export function unlockAudio(skipAudioPrime = false) {
  try {
    const ctx = ensureAudioCtx(true);
    if (ctx) {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume().then(() => {
          if (ctx.state === 'running') audioUnlocked = true;
        }).catch(() => {});
      }
      // Play 1-sample silent buffer synchronously to wake iOS Safari audio hardware
      if (!audioUnlocked) {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
        if (ctx.state === 'running') audioUnlocked = true;
      }
    }
    if (!skipAudioPrime && !ttsAudioPrimed) {
      primeTtsAudioSingleton();
    }
  } catch (_) {}
}

export function initAudioUnlock() {
  if (isIosDevice()) {
    document.getElementById('ios-audio-tip')?.classList.remove('hidden');
  }
  const onFirstGesture = () => {
    unlockAudio();
    window.removeEventListener('touchstart', onFirstGesture, true);
    window.removeEventListener('pointerdown', onFirstGesture, true);
    window.removeEventListener('click', onFirstGesture, true);
    window.removeEventListener('keydown', onFirstGesture, true);
  };
  window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
  window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
  window.addEventListener('click', onFirstGesture, { capture: true, passive: true });
  window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });

  // Recover cleanly if iOS PWA suspends AudioContext after switching apps / lock screen
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
      const resumeOnTap = () => {
        unlockAudio();
        window.removeEventListener('touchstart', resumeOnTap, true);
        window.removeEventListener('pointerdown', resumeOnTap, true);
        window.removeEventListener('click', resumeOnTap, true);
      };
      window.addEventListener('touchstart', resumeOnTap, { capture: true, passive: true });
      window.addEventListener('pointerdown', resumeOnTap, { capture: true, passive: true });
      window.addEventListener('click', resumeOnTap, { capture: true, passive: true });
    }
  });
}

function getSpeechDuckMultiplier() {
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.speaking) {
      return 0.42;
    }
  } catch (_) {}
  return 1.0;
}

function playOrganicNote({
  freq = 440,
  endFreq = null,
  startOffset = 0,
  dur = 0.14,
  attack = 0.008,
  peakGain = 0.13,
  lpfFreq = 1800,
  q = 0.8,
  type = 'sine',
  overtoneRatio = 0,
  overtoneGain = 0.12
}) {
  const ctx = ensureAudioCtx();
  if (!ctx || !audioMaster) return;
  try {
    const safePeak = Math.min(0.2, peakGain) * getSpeechDuckMultiplier();
    const now = ctx.currentTime + Math.max(0, startOffset);
    const safeAttack = Math.min(dur * 0.35, Math.max(0.006, attack));
    const endTime = now + dur;
    const safeWave = type === 'triangle' ? 'triangle' : 'sine';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(240, lpfFreq), now);
    filter.Q.setValueAtTime(q, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(safePeak, now + safeAttack);
    env.gain.exponentialRampToValueAtTime(0.0001, endTime);

    const osc = ctx.createOscillator();
    osc.type = safeWave;
    osc.frequency.setValueAtTime(Math.max(60, freq), now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(60, endFreq), endTime);
    }
    osc.connect(filter);
    filter.connect(env);
    env.connect(audioMaster);
    osc.start(now);
    osc.stop(endTime + 0.015);

    if (overtoneRatio > 1 && overtoneGain > 0) {
      const ovOsc = ctx.createOscillator();
      const ovEnv = ctx.createGain();
      ovOsc.type = 'sine';
      ovOsc.frequency.setValueAtTime(Math.max(80, freq * overtoneRatio), now);
      if (endFreq && endFreq !== freq) {
        ovOsc.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq * overtoneRatio), endTime);
      }
      const ovDur = Math.max(0.04, dur * 0.58);
      ovEnv.gain.setValueAtTime(0.0001, now);
      ovEnv.gain.linearRampToValueAtTime(safePeak * overtoneGain, now + safeAttack);
      ovEnv.gain.exponentialRampToValueAtTime(0.0001, now + ovDur);
      ovOsc.connect(ovEnv);
      ovEnv.connect(filter);
      ovOsc.start(now);
      ovOsc.stop(now + ovDur + 0.015);
    }
  } catch (_) {}
}

// Gentle rounded water-drop pop (~60ms, ultra-soft for buttons/tabs/shelf items)
export function sfxPop() {
  playOrganicNote({ freq: 340, endFreq: 480, dur: 0.058, attack: 0.006, peakGain: 0.095, lpfFreq: 1350, type: 'sine' });
}

// Cozy warm paper-page flip pop
export function sfxFlip() {
  playOrganicNote({ freq: 290, endFreq: 420, dur: 0.068, attack: 0.007, peakGain: 0.09, lpfFreq: 1400, type: 'sine', overtoneRatio: 2, overtoneGain: 0.06 });
}

// Warm 2-note wooden kalimba dyad (soft & cheerful, capped ceiling)
const COMBO_SCALE_SEMITONES = [0, 2, 4, 5, 7, 7, 9];

export function sfxOk(comboCount = 1) {
  const idx = Math.min(COMBO_SCALE_SEMITONES.length - 1, Math.max(0, (Number(comboCount) || 1) - 1));
  const semitones = Math.min(7, COMBO_SCALE_SEMITONES[idx]);
  const mult = Math.pow(2, semitones / 12);
  const n1 = 392.0 * mult;
  const n2 = Math.min(880, (comboCount >= 3 ? 587.33 : 493.88) * mult);
  playOrganicNote({ freq: n1, startOffset: 0, dur: 0.16, attack: 0.007, peakGain: 0.125, lpfFreq: 1450, type: 'sine', overtoneRatio: 2, overtoneGain: 0.1 });
  playOrganicNote({ freq: n2, startOffset: 0.065, dur: 0.22, attack: 0.007, peakGain: 0.14, lpfFreq: 1600, type: 'sine', overtoneRatio: 2, overtoneGain: 0.09 });
}

// Kid Mode warm wooden kalimba 2-note chime
export function sfxKidDing(comboCount = 1) {
  const idx = Math.min(COMBO_SCALE_SEMITONES.length - 1, Math.max(0, (Number(comboCount) || 1) - 1));
  const semitones = Math.min(5, COMBO_SCALE_SEMITONES[idx]);
  const mult = Math.pow(2, semitones / 12);
  const f1 = 440.0 * mult;
  const f2 = Math.min(880, 659.25 * mult);
  playOrganicNote({ freq: f1, startOffset: 0, dur: 0.15, attack: 0.007, peakGain: 0.125, lpfFreq: 1500, type: 'sine', overtoneRatio: 2, overtoneGain: 0.1 });
  playOrganicNote({ freq: f2, startOffset: 0.065, dur: 0.24, attack: 0.007, peakGain: 0.135, lpfFreq: 1650, type: 'sine', overtoneRatio: 2, overtoneGain: 0.09 });
}

// Cute soft low rounded "bụp" (gentle & never harsh)
export function sfxErr() {
  playOrganicNote({ freq: 190, endFreq: 150, startOffset: 0, dur: 0.11, attack: 0.01, peakGain: 0.115, lpfFreq: 480, q: 0.7, type: 'sine' });
  playOrganicNote({ freq: 145, endFreq: 122, startOffset: 0.085, dur: 0.13, attack: 0.01, peakGain: 0.095, lpfFreq: 420, q: 0.7, type: 'triangle' });
}

// Gentle 3-note music box + delicate chirp for Finish Session / Chick Reward
export function sfxComplete() {
  const notes = [440.0, 554.37, 659.25];
  notes.forEach((f, i) => {
    playOrganicNote({
      freq: f,
      startOffset: i * 0.085,
      dur: i === 2 ? 0.36 : 0.2,
      attack: 0.008,
      peakGain: i === 2 ? 0.145 : 0.115,
      lpfFreq: 1700,
      type: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.11
    });
  });
}

// Animal Crossing style 4-note soft sparkle for unlocking a new trophy/medal
export function sfxUnlockBadge() {
  [523.25, 659.25, 783.99, 880.0].forEach((f, i) => {
    playOrganicNote({
      freq: f,
      startOffset: i * 0.07,
      dur: i === 3 ? 0.34 : 0.18,
      attack: 0.008,
      peakGain: i === 3 ? 0.13 : 0.105,
      lpfFreq: 1750,
      type: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.1
    });
  });
}

// Cute soft bubble-pop when poking mascot
export function sfxRibbit() {
  playOrganicNote({ freq: 310, endFreq: 460, startOffset: 0, dur: 0.085, attack: 0.007, peakGain: 0.11, lpfFreq: 1400, type: 'sine', overtoneRatio: 2, overtoneGain: 0.08 });
  playOrganicNote({ freq: 523.25, endFreq: 575, startOffset: 0.065, dur: 0.095, attack: 0.007, peakGain: 0.09, lpfFreq: 1500, type: 'sine' });
}

// ---- Studio 3-Track Splash Jingle & Foley SFX Engine (Nintendo / Animal Crossing / Duolingo grade, 0ms latency) ----
// Uses warm sine/triangle harmonics + low-pass BiquadFilterNode + 110ms stereo delay (feedback 0.2) + master compressor
let splashAudioBus = null;
let splashAudioNodes = [];
let splashNoiseBuffer = null;

function getSplashNoiseBuffer(ctx) {
  if (splashNoiseBuffer && splashNoiseBuffer.sampleRate === ctx.sampleRate) return splashNoiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.96300 * b1 + w * 0.2965164;
    b2 = 0.57000 * b2 + w * 1.0526913;
    ch[i] = (b0 + b1 + b2 + w * 0.1848) * 0.14;
  }
  splashNoiseBuffer = buf;
  return buf;
}

export function stopSplashAudio() {
  const bus = splashAudioBus;
  splashAudioBus = null;
  const nodes = splashAudioNodes;
  splashAudioNodes = [];
  try {
    if (bus && audioCtx) {
      const now = audioCtx.currentTime;
      bus.gain.cancelScheduledValues(now);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value || 0.8), now);
      bus.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    }
  } catch (_) {}
  setTimeout(() => {
    nodes.forEach(n => {
      try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
      try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
    });
    try { if (bus) bus.disconnect(); } catch (_) {}
  }, 35);
}

function ensureSplashAudioBus() {
  if (!audioConfig.isSoundEnabled()) return null;
  const ctx = ensureAudioCtx();
  if (!ctx || !audioMaster) return null;
  if (splashAudioBus) return { ctx, dry: splashAudioBus, wet: splashAudioBus._wetSend };
  try {
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.95, ctx.currentTime);
    bus.connect(audioMaster);

    // Warm 110ms Stereo/Echo Delay Send (feedback 0.2)
    const delay = ctx.createDelay(0.5);
    delay.delayTime.setValueAtTime(0.11, ctx.currentTime);
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    const fbGain = ctx.createGain();
    fbGain.gain.setValueAtTime(0.2, ctx.currentTime);
    const wetOut = ctx.createGain();
    wetOut.gain.setValueAtTime(0.24, ctx.currentTime);

    const wetSend = ctx.createGain();
    wetSend.gain.setValueAtTime(1.0, ctx.currentTime);
    wetSend.connect(delay);
    delay.connect(delayFilter);
    delayFilter.connect(fbGain);
    fbGain.connect(delay);
    delayFilter.connect(wetOut);
    wetOut.connect(bus);

    bus._wetSend = wetSend;
    splashAudioBus = bus;
    splashAudioNodes.push(delay, delayFilter, fbGain, wetOut, wetSend);
    return { ctx, dry: bus, wet: wetSend };
  } catch (_) {
    return null;
  }
}

function playSplashVoice({
  freq = 440,
  endFreq = null,
  offset = 0,
  dur = 0.16,
  attack = 0.006,
  peakGain = 0.14,
  lpfFreq = 2400,
  q = 0.8,
  type = 'sine',
  overtoneRatio = 0,
  overtoneGain = 0.18,
  wetMix = 0.25
}) {
  const rig = ensureSplashAudioBus();
  if (!rig) return;
  const { ctx, dry, wet } = rig;
  try {
    const t0 = ctx.currentTime + Math.max(0, offset);
    const atk = Math.min(dur * 0.4, Math.max(0.005, attack));
    const tEnd = t0 + dur;
    const safeWave = type === 'triangle' ? 'triangle' : 'sine';

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(Math.max(220, lpfFreq), t0);
    lpf.Q.setValueAtTime(q, t0);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    const osc = ctx.createOscillator();
    osc.type = safeWave;
    osc.frequency.setValueAtTime(Math.max(48, freq), t0);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(48, endFreq), tEnd);
    }

    osc.connect(lpf);
    lpf.connect(env);
    env.connect(dry);
    if (wet && wetMix > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(wetMix, t0);
      env.connect(send);
      send.connect(wet);
      splashAudioNodes.push(send);
    }

    osc.start(t0);
    osc.stop(tEnd + 0.02);
    splashAudioNodes.push(osc, lpf, env);

    if (overtoneRatio > 1 && overtoneGain > 0) {
      const ov = ctx.createOscillator();
      const ovEnv = ctx.createGain();
      ov.type = 'sine';
      ov.frequency.setValueAtTime(Math.max(80, freq * overtoneRatio), t0);
      if (endFreq && endFreq !== freq) {
        ov.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq * overtoneRatio), tEnd);
      }
      const ovDur = Math.max(0.04, dur * 0.56);
      ovEnv.gain.setValueAtTime(0.0001, t0);
      ovEnv.gain.linearRampToValueAtTime(peakGain * overtoneGain, t0 + atk);
      ovEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + ovDur);
      ov.connect(ovEnv);
      ovEnv.connect(lpf);
      ov.start(t0);
      ov.stop(t0 + ovDur + 0.02);
      splashAudioNodes.push(ov, ovEnv);
    }
  } catch (_) {}
}

function playSplashNoiseSweep({ offset = 0, dur = 0.18, f0 = 420, fMid = 1850, f1 = 620, peakGain = 0.08, q = 1.6, wetMix = 0.2 }) {
  const rig = ensureSplashAudioBus();
  if (!rig) return;
  const { ctx, dry, wet } = rig;
  try {
    const t0 = ctx.currentTime + Math.max(0, offset);
    const tMid = t0 + dur * 0.45;
    const tEnd = t0 + dur;

    const src = ctx.createBufferSource();
    src.buffer = getSplashNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(q, t0);
    bp.frequency.setValueAtTime(f0, t0);
    bp.frequency.exponentialRampToValueAtTime(fMid, tMid);
    bp.frequency.exponentialRampToValueAtTime(f1, tEnd);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(peakGain, t0 + 0.024);
    env.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    src.connect(bp);
    bp.connect(env);
    env.connect(dry);
    if (wet && wetMix > 0) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(wetMix, t0);
      env.connect(send);
      send.connect(wet);
      splashAudioNodes.push(send);
    }
    src.start(t0);
    src.stop(tEnd + 0.02);
    splashAudioNodes.push(src, bp, env);
  } catch (_) {}
}

// Cue 1 (0.00s): Soft paper-notebook rustle + warm wooden pad breath (Animal Crossing style)
export function playSplashCue1() {
  playSplashNoiseSweep({ offset: 0, dur: 0.16, f0: 320, fMid: 980, f1: 420, peakGain: 0.045, q: 1.2, wetMix: 0.18 });
  playSplashVoice({ freq: 261.63, offset: 0.02, dur: 0.38, attack: 0.045, peakGain: 0.055, lpfFreq: 1050, type: 'sine', wetMix: 0.32 });
  playSplashVoice({ freq: 392.0, offset: 0.04, dur: 0.36, attack: 0.05, peakGain: 0.04, lpfFreq: 1150, type: 'triangle', wetMix: 0.32 });
}

// Cue 2 (Beat 2 Leap): Soft cork/bubble plop (no piercing high beep)
export function playSplashCue2() {
  playSplashVoice({ freq: 230, endFreq: 440, offset: 0, dur: 0.085, attack: 0.006, peakGain: 0.13, lpfFreq: 1350, type: 'sine', wetMix: 0.22 });
  playSplashVoice({ freq: 440, endFreq: 523.25, offset: 0.055, dur: 0.12, attack: 0.007, peakGain: 0.095, lpfFreq: 1450, type: 'sine', overtoneRatio: 2, overtoneGain: 0.1, wetMix: 0.28 });
}

// Cue 3 (Beat 2 Landing): Cushioned wooden thump + warm kalimba landing pop
export function playSplashCue3() {
  playSplashVoice({ freq: 112, endFreq: 64, offset: 0, dur: 0.11, attack: 0.006, peakGain: 0.16, lpfFreq: 300, type: 'sine', wetMix: 0.05 });
  playSplashVoice({ freq: 329.63, endFreq: 392.0, offset: 0.015, dur: 0.14, attack: 0.007, peakGain: 0.12, lpfFreq: 1400, type: 'sine', overtoneRatio: 2, overtoneGain: 0.12, wetMix: 0.25 });
}

// Cue 4 (Beat 3/4): Cozy Wooden Marimba / Kalimba 3-Note Welcome Chord (warm, zero harsh electronic highs)
export function playSplashJingle3Track() {
  // Soft woody bass pluck (C3 -> G2 -> C3)
  const bassNotes = [130.81, 98.0, 130.81];
  bassNotes.forEach((f, i) => {
    playSplashVoice({
      freq: f,
      offset: i * 0.22,
      dur: 0.22,
      attack: 0.008,
      peakGain: 0.12,
      lpfFreq: 480,
      type: 'triangle',
      wetMix: 0.08
    });
  });

  // Warm Kalimba / Marimba 4-note cozy phrase (C5 - D5 - E5 - G5)
  const hook = [
    { f: 523.25, t: 0.00, d: 0.18 },
    { f: 587.33, t: 0.11, d: 0.18 },
    { f: 659.25, t: 0.22, d: 0.20 },
    { f: 783.99, t: 0.34, d: 0.38 }
  ];
  hook.forEach((n, idx) => {
    playSplashVoice({
      freq: n.f,
      endFreq: n.f * 1.002,
      offset: n.t,
      dur: n.d,
      attack: 0.007,
      peakGain: idx === hook.length - 1 ? 0.15 : 0.12,
      lpfFreq: 1680,
      type: 'sine',
      overtoneRatio: 2,
      overtoneGain: 0.12,
      wetMix: 0.32
    });
  });
}

// Cue 5 (Exit): Soft bubble-pop + gentle paper page glide
export function playSplashCue5() {
  playSplashVoice({ freq: 392.0, endFreq: 523.25, offset: 0, dur: 0.075, attack: 0.006, peakGain: 0.09, lpfFreq: 1450, type: 'sine', wetMix: 0.22 });
  playSplashNoiseSweep({ offset: 0.06, dur: 0.22, f0: 460, fMid: 1250, f1: 380, peakGain: 0.04, q: 1.3, wetMix: 0.24 });
}

// ---- iOS-WebKit-Safe Synchronous 2-Layer Vocab Audio Engine ----
// Layer 1: Pre-fetched human MP3 via dictionaryapi.dev played SYNCHRONOUSLY on shared <audio> singleton (zero await in click)
// Layer 2: Synchronous SpeechSynthesis fallback (cancel only if speaking/pending, localService voices only, global GC anchor)
const dictAudioCache = new Map();
const dictPrefetchInFlight = new Set();
let cachedVoices = [];
let activeTtsAudio = null;
let ttsRequestSeq = 0;

export function getPreferredAccent() {
  return audioConfig.getPreferredAccent() === 'UK' ? 'UK' : 'US';
}

export function refreshTtsVoices() {
  if (!('speechSynthesis' in window)) return;
  try {
    const list = window.speechSynthesis.getVoices();
    if (Array.isArray(list) && list.length) {
      cachedVoices = list;
    }
  } catch (_) {}
}

export function initHybridTts() {
  refreshTtsVoices();
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.onvoiceschanged = refreshTtsVoices;
    } catch (_) {}
  }
  // Pre-fetch preview sample word for instant "Nghe thử" playback
  prefetchDictionaryAudio('water', 'en', 'US');
  prefetchDictionaryAudio('water', 'en', 'UK');
}

export function stopAllSpeech() {
  clearTimeout(ttsMp3StallTimer);
  ttsMp3StallTimer = null;
  if (ttsAudioSingleton) {
    try {
      ttsAudioSingleton.onended = null;
      ttsAudioSingleton.onerror = null;
      ttsAudioSingleton.onplaying = null;
      ttsAudioSingleton.pause();
      if (ttsAudioSingleton.currentTime) ttsAudioSingleton.currentTime = 0;
    } catch (_) {}
  }
  activeTtsAudio = null;
  activeSpeechUtterance = null;
  window.__currentUtterance = null;
  // CRITICAL for iOS WebKit: ONLY call cancel() when actually speaking or pending
  if ('speechSynthesis' in window) {
    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
      }
    } catch (_) {}
  }
}

function pickBestLocalVoice(targetLang) {
  if (!cachedVoices.length) refreshTtsVoices();
  const voices = cachedVoices;
  if (!voices.length) return null;

  // Restrict strictly to voice.localService === true so iOS Safari/PWA never stalls on remote voices
  const localVoices = voices.filter(v => v && v.localService === true);
  if (!localVoices.length) return null;

  const langKey = String(targetLang || 'en-US').toLowerCase();
  const prefix = langKey.slice(0, 2);
  const priorityMap = {
    'en-us': ['samantha (enhanced)', 'ava (premium)', 'ava (enhanced)', 'allison (enhanced)', 'samantha', 'ava', 'allison', 'alex'],
    'en-gb': ['daniel (enhanced)', 'serena (enhanced)', 'kate (enhanced)', 'daniel', 'serena', 'kate'],
    'zh-cn': ['tingting', 'ting-ting', 'meijia', 'mei-jia', 'sinji', 'sin-ji']
  };
  const rankedNames = priorityMap[langKey] || [];

  let bestVoice = null;
  let bestScore = -1;

  for (const v of localVoices) {
    const vLang = String(v.lang || '').replace('_', '-').toLowerCase();
    const vName = String(v.name || '').toLowerCase();
    if (!vLang.startsWith(prefix)) continue;

    let score = 0;
    if (vLang === langKey) score += 60;
    else if (langKey === 'zh-cn' && (vLang === 'zh-hans-cn' || vLang === 'zh-tw' || vLang === 'zh')) score += 35;
    else score += 15;

    for (let i = 0; i < rankedNames.length; i++) {
      if (vName.includes(rankedNames[i])) {
        score += 200 - i * 12;
        break;
      }
    }
    if (vName.includes('enhanced') || vName.includes('premium')) score += 30;
    if (vName.includes('compact')) score -= 10;

    if (score > bestScore) {
      bestScore = score;
      bestVoice = v;
    }
  }
  return bestVoice;
}

function speakTTS(txt, isSlow, targetLang, reqId) {
  if (!('speechSynthesis' in window) || !txt) return;
  if (reqId !== undefined && reqId !== ttsRequestSeq) return;
  try {
    const synth = window.speechSynthesis;
    // CRITICAL for iOS WebKit: never call cancel() blindly when idle
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      try { synth.resume(); } catch (_) {}
    }

    const utterance = new SpeechSynthesisUtterance(txt);
    utterance.lang = targetLang;
    utterance.volume = 1;
    utterance.pitch = 1.0;
    utterance.rate = isSlow ? 0.75 : 1.0;
    const localVoice = pickBestLocalVoice(targetLang);
    if (localVoice) {
      utterance.voice = localVoice;
    }

    // Global reference prevents iOS WebKit garbage collection from cutting off speech mid-word
    window.__currentUtterance = utterance;
    activeSpeechUtterance = utterance;
    utterance.onend = () => {
      if (window.__currentUtterance === utterance) window.__currentUtterance = null;
      if (activeSpeechUtterance === utterance) activeSpeechUtterance = null;
    };
    utterance.onerror = () => {
      if (window.__currentUtterance === utterance) window.__currentUtterance = null;
      if (activeSpeechUtterance === utterance) activeSpeechUtterance = null;
    };

    // Call synchronously directly inside click/tap gesture call stack
    synth.speak(utterance);
  } catch (_) {}
}

function selectDictionaryMp3(entries, accent) {
  if (!Array.isArray(entries)) return null;
  const urls = [];
  for (const entry of entries) {
    const phonetics = Array.isArray(entry?.phonetics) ? entry.phonetics : [];
    for (const p of phonetics) {
      let raw = String(p?.audio || '').trim();
      if (raw.startsWith('//')) raw = `https:${raw}`;
      if (raw && /^https?:\/\/.+\.mp3(\?.*)?$/i.test(raw)) {
        urls.push(raw);
      }
    }
  }
  if (!urls.length) return null;

  const isUsUrl = u => /(?:^|[-_/])us(?:\.mp3|[-_/])/i.test(u);
  const isUkUrl = u => /(?:^|[-_/])(?:uk|gb)(?:\.mp3|[-_/])/i.test(u);
  const isAuUrl = u => /(?:^|[-_/])au(?:\.mp3|[-_/])/i.test(u);

  if (accent === 'UK') {
    return urls.find(isUkUrl) || urls.find(u => !isUsUrl(u) && !isAuUrl(u)) || null;
  }
  return urls.find(isUsUrl) || urls.find(u => !isUkUrl(u) && !isAuUrl(u)) || urls[0] || null;
}

function isShortEnglishTerm(text) {
  const cleaned = String(text || '').trim();
  if (!cleaned || cleaned.length > 36) return false;
  if (/[.!?,;:\n]/.test(cleaned)) return false;
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  if (tokens.length < 1 || tokens.length > 2) return false;
  return /^[a-zA-Z][a-zA-Z'’-]*(\s+[a-zA-Z][a-zA-Z'’-]*){0,1}$/.test(cleaned);
}

// Background pre-fetch (NEVER awaited inside user click handler!)
export function prefetchDictionaryAudio(word, lang = 'en', accentOverride = null) {
  const term = String(word || '').trim();
  if (!term || lang === 'zh' || isCjk(term) || !isShortEnglishTerm(term)) return;
  const accent = accentOverride === 'UK' ? 'UK' : (accentOverride === 'US' ? 'US' : getPreferredAccent());
  const cacheKey = `${accent}:${term.toLowerCase()}`;
  if (dictAudioCache.has(cacheKey) || dictPrefetchInFlight.has(cacheKey)) return;

  dictPrefetchInFlight.add(cacheKey);
  const timeoutCtrl = new AbortController();
  const timer = setTimeout(() => timeoutCtrl.abort(), 3000);

  fetch(
    `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term.toLowerCase())}`,
    { signal: timeoutCtrl.signal }
  )
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      const picked = data ? selectDictionaryMp3(data, accent) : null;
      dictAudioCache.set(cacheKey, picked);
    })
    .catch(() => {
      // Offline or API error: store null quietly with zero console errors
      dictAudioCache.set(cacheKey, null);
    })
    .finally(() => {
      clearTimeout(timer);
      dictPrefetchInFlight.delete(cacheKey);
    });
}

export function prefetchUpcomingWords(questions, startIdx = 0) {
  if (!Array.isArray(questions) || !questions.length) return;
  for (let i = startIdx; i < Math.min(questions.length, startIdx + 3); i++) {
    const it = questions[i]?.item;
    if (it && it.word) {
      prefetchDictionaryAudio(it.word, it.lang || 'en');
    }
  }
}

function playMp3UrlSync(url, isSlow, reqId, fallbackFn) {
  if (reqId !== ttsRequestSeq || !url) return;
  try {
    const audio = getTtsAudioSingleton();
    clearTimeout(ttsMp3StallTimer);
    audio.onended = null;
    audio.onerror = null;
    audio.onplaying = null;
    audio.pause();

    audio.muted = false;
    audio.volume = 1;
    audio.src = url;
    audio.playbackRate = isSlow ? 0.75 : 1.0;
    if ('preservesPitch' in audio) audio.preservesPitch = true;
    activeTtsAudio = audio;
    ttsAudioPrimed = true;

    let settled = false;
    const handleFallback = () => {
      clearTimeout(ttsMp3StallTimer);
      ttsMp3StallTimer = null;
      if (settled || reqId !== ttsRequestSeq) return;
      settled = true;
      try {
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        audio.pause();
      } catch (_) {}
      if (activeTtsAudio === audio) activeTtsAudio = null;
      fallbackFn();
    };

    ttsMp3StallTimer = setTimeout(handleFallback, 1800);

    audio.onplaying = () => {
      clearTimeout(ttsMp3StallTimer);
      ttsMp3StallTimer = null;
    };
    audio.onerror = handleFallback;
    audio.onended = () => {
      clearTimeout(ttsMp3StallTimer);
      ttsMp3StallTimer = null;
      settled = true;
      if (activeTtsAudio === audio) activeTtsAudio = null;
    };

    // Call audio.play() SYNCHRONOUSLY directly inside click handler
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(handleFallback);
    }
  } catch (_) {
    fallbackFn();
  }
}

export function speak(txt, customRate = null, lang = null, isAutoPlay = false) {
  if (isAutoPlay && typeof audioConfig.isIntroActive === 'function' && audioConfig.isIntroActive()) {
    return;
  }
  const rawText = String(txt || '').trim();
  if (!rawText) return;

  const isZh = lang === 'zh' || (!lang && isCjk(rawText));
  const accent = getPreferredAccent();
  const targetLang = isZh ? 'zh-CN' : (accent === 'UK' ? 'en-GB' : 'en-US');
  const effectiveRate = customRate !== null ? Number(customRate) : Number(speechRate || 1);
  const isSlow = Number.isFinite(effectiveRate) && effectiveRate < 0.85;

  const canUseCachedMp3 = !isZh && isShortEnglishTerm(rawText);
  const cacheKey = canUseCachedMp3 ? `${accent}:${rawText.toLowerCase()}` : '';
  const cachedUrl = (canUseCachedMp3 && dictAudioCache.has(cacheKey)) ? dictAudioCache.get(cacheKey) : undefined;

  // Unlock AudioContext + singleton ONLY on real user gestures (never waste unlock attempt on boot auto-play)
  if (!isAutoPlay) {
    unlockAudio(Boolean(cachedUrl));
  }

  const reqId = ++ttsRequestSeq;
  stopAllSpeech();

  // Notify active mascots to animate rhythmic speaking + hand-drawn sound waves
  try {
    const estMs = Math.max(700, Math.min(2600, Math.round((rawText.length * 75) / Math.max(0.65, effectiveRate))));
    window.dispatchEvent(new CustomEvent('4lingo:speaking', { detail: { durationMs: estMs } }));
  } catch (_) {}

  const fallbackToTTS = () => speakTTS(rawText, isSlow, targetLang, reqId);

  // Layer 1 (Synchronous — ZERO await): play immediately if MP3 was already pre-fetched
  if (cachedUrl) {
    playMp3UrlSync(cachedUrl, isSlow, reqId, fallbackToTTS);
    return;
  }

  // If not cached yet, kick off background pre-fetch for future taps and speak IMMEDIATELY via synchronous TTS
  if (canUseCachedMp3 && cachedUrl === undefined) {
    prefetchDictionaryAudio(rawText, 'en', accent);
  }

  // Layer 2 (Synchronous): instant iOS-safe SpeechSynthesis
  fallbackToTTS();
}

// ---- Theme-Switch / Welcome Intro Voice Greetings (Teacher BiBi & Kitty Luna) ----
const INTRO_MP3_URLS = {
  bibi: './assets/bibi-hello-boi.mp3',
  luna: './assets/luna-hello-suri.mp3'
};
const introMp3State = { bibi: 'unknown', luna: 'unknown' };

function probeIntroMp3Availability() {
  if (typeof fetch !== 'function') return;
  ['bibi', 'luna'].forEach(key => {
    fetch(INTRO_MP3_URLS[key], { method: 'HEAD' })
      .then(res => { introMp3State[key] = res && res.ok ? 'ok' : 'missing'; })
      .catch(() => { introMp3State[key] = 'missing'; });
  });
}
probeIntroMp3Availability();

function pickIntroVoice(theme) {
  try {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const enVoices = voices.filter(v => /^en(-|_)?(us|gb)/i.test(v.lang || ''));

    if (theme === 'bibi') {
      // Teacher BiBi "Hello Boey!": Fred -> Daniel -> Alex -> any male English voice
      const preferredMale = ['Fred', 'Daniel', 'Alex'];
      for (const pref of preferredMale) {
        const hit = enVoices.find(v => (v.name || '').toLowerCase().includes(pref.toLowerCase()));
        if (hit) return hit;
      }
      const maleEn = enVoices.find(v => /(male|man|boy|fred|daniel|alex|aaron|arthur|gordon|rishi|ralph|oliver|tom|bruce)/i.test(v.name || ''));
      return maleEn || enVoices[0] || null;
    }

    // Kitty Luna "Hello Suri!": Samantha -> Karen -> Google US English -> any female English voice
    const preferredFemale = ['Samantha', 'Karen', 'Google US English'];
    for (const pref of preferredFemale) {
      const hit = enVoices.find(v => (v.name || '').toLowerCase().includes(pref.toLowerCase()));
      if (hit) return hit;
    }
    const femaleEn = enVoices.find(v => /(female|woman|girl|samantha|karen|zira|victoria|moira|tessa|fiona|ava|allison|susan|jenny|aria)/i.test(v.name || ''));
    return femaleEn || enVoices[0] || null;
  } catch (_) {
    return null;
  }
}

const MASCOT_VOICE = {
  ferb: { lang: 'en-US', pitch: 1.3, rate: 1.05, volume: 1.0 }
};

let cachedFerbVoice = null;
let lastFerbSpeakAt = 0;

function getFerbVoice(synth) {
  try {
    const voices = synth && synth.getVoices ? synth.getVoices() : [];
    if (cachedFerbVoice && voices.some(v => v.voiceURI === cachedFerbVoice.voiceURI)) {
      return cachedFerbVoice;
    }
    if (!voices.length) return cachedFerbVoice;
    const enUs = voices.filter(v => /^en-US/i.test(v.lang || ''));
    const enAny = voices.filter(v => /^en\b/i.test(v.lang || ''));
    const pool = enUs.length ? enUs : enAny;
    const preferred = ['Aaron', 'Samantha', 'Alex', 'Google US English', 'Daniel'];
    for (const name of preferred) {
      const hit = pool.find(v => (v.name || '').toLowerCase().includes(name.toLowerCase()));
      if (hit) {
        cachedFerbVoice = hit;
        return cachedFerbVoice;
      }
    }
    cachedFerbVoice = pool[0] || voices[0] || null;
    return cachedFerbVoice;
  } catch (_) {
    return cachedFerbVoice;
  }
}

export function speakAsFerb(text = 'Hello Bo!') {
  try {
    if (!audioConfig.isSoundEnabled()) return;
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    const now = Date.now();
    if (now - lastFerbSpeakAt < 500) return;
    lastFerbSpeakAt = now;

    const synth = window.speechSynthesis;
    try { synth.cancel(); } catch (_) {}

    const u = new SpeechSynthesisUtterance(String(text || 'Hello Bo!'));
    const voice = getFerbVoice(synth);
    u.lang = MASCOT_VOICE.ferb.lang;
    if (voice) u.voice = voice;
    u.pitch = MASCOT_VOICE.ferb.pitch;
    u.rate = MASCOT_VOICE.ferb.rate;
    u.volume = MASCOT_VOICE.ferb.volume;

    activeSpeechUtterance = u;
    window.__currentUtterance = u;
    u.onend = u.onerror = () => {
      if (activeSpeechUtterance === u) activeSpeechUtterance = null;
      if (window.__currentUtterance === u) window.__currentUtterance = null;
    };
    synth.speak(u);
  } catch (_) {}
}

export const CHARACTER_GREETING_LINES = {
  paimon: 'Xin chào Rio! Mình là Paimon, cùng khám phá hành trình mới nào!',
  luna: 'Xin chào Suri! Mình là Luna, cùng chơi đồ hàng nào!',
  bibi: 'Xin chào Bối! Mình là BiBi, cùng vẽ tranh nào!',
  default: 'Xin chào Bo! Mình là Ferb, cùng khám phá đại dương mới nào!'
};

export const POST_SELECT_WELCOME_LINES = {
  paimon: { display: 'Hello Rio!', speech: 'Hello Rio!' },
  luna: { display: 'Hello Suri!', speech: 'Hello Suri!' },
  bibi: { display: 'Hello Bối!', speech: 'Hello Boey!' },
  default: { display: 'Hello Bo!', speech: 'Hello Bo!' }
};

const KID_VOICE_PROFILES = {
  // Luna (SURI): female kid voice (higher pitch ~1.25–1.35, rate ~1.02–1.08)
  luna: { pitch: 1.30, rate: 1.05, preferFemale: true },
  // Paimon (RIO), BiBi (BỐI), Ferb (BO): light, youthful boy/kid voice (pitch ~1.15–1.25, rate ~1.0–1.08)
  paimon: { pitch: 1.22, rate: 1.06, preferFemale: false },
  bibi: { pitch: 1.18, rate: 1.03, preferFemale: false },
  default: { pitch: 1.20, rate: 1.02, preferFemale: false }
};

let lastGreetingSpeakAt = 0;

function pickKidVoiceForLang(theme = 'bibi', targetLang = 'en-US') {
  try {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    const isVi = /^vi/i.test(targetLang);
    const langVoices = isVi
      ? voices.filter(v => /^vi(-|_)?(vn)?/i.test(v.lang || '') || /vietnam|tiếng việt/i.test(v.name || ''))
      : voices.filter(v => /^en(-|_)?(us|gb)?/i.test(v.lang || ''));

    if (!langVoices.length) return null;

    const isLuna = theme === 'luna';
    if (isLuna) {
      const femalePref = isVi
        ? ['Linh', 'HoaiMy', 'Hoài My', 'An', 'Google Tiếng Việt', 'Female', 'Nữ']
        : ['Samantha', 'Karen', 'Google US English', 'Ava', 'Allison', 'Jenny', 'Aria', 'Zira'];
      for (const kw of femalePref) {
        const hit = langVoices.find(v => (v.name || '').toLowerCase().includes(kw.toLowerCase()));
        if (hit) return hit;
      }
      return langVoices[0];
    }

    // Boy/kid voice (RIO, BỐI, BO): avoid deep adult male voices where lighter voices exist
    const avoidDeepMale = v => /(namminh|nam minh|fred|bruce|ralph|albert|bad news|bahh|bells|boing|bubbles|zarvox|male|man|deep)/i.test(v.name || '');
    const lightPool = langVoices.filter(v => !avoidDeepMale(v));
    const pool = lightPool.length ? lightPool : langVoices;
    const youthPref = isVi
      ? ['Linh', 'An', 'Google Tiếng Việt', 'HoaiMy']
      : ['Samantha', 'Aaron', 'Google US English', 'Karen', 'Alex'];
    for (const kw of youthPref) {
      const hit = pool.find(v => (v.name || '').toLowerCase().includes(kw.toLowerCase()));
      if (hit) return hit;
    }
    return pool[0] || langVoices[0];
  } catch (_) {
    return null;
  }
}

function speakKidUtterance(theme, text, targetLang) {
  try {
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return;
    if (!text) return;
    const now = Date.now();
    if (now - lastGreetingSpeakAt < 220) return;
    lastGreetingSpeakAt = now;

    const synth = window.speechSynthesis;
    const safeTheme = ['default', 'bibi', 'luna', 'paimon'].includes(theme) ? theme : 'bibi';
    const profile = KID_VOICE_PROFILES[safeTheme] || KID_VOICE_PROFILES.bibi;

    try {
      if (synth.speaking || synth.pending) synth.cancel();
    } catch (_) {}

    const u = new SpeechSynthesisUtterance(String(text));
    const chosen = pickKidVoiceForLang(safeTheme, targetLang);
    u.lang = (chosen && chosen.lang) ? chosen.lang : targetLang;
    if (chosen) u.voice = chosen;
    u.pitch = profile.pitch;
    u.rate = profile.rate;
    u.volume = 1;

    activeSpeechUtterance = u;
    window.__currentUtterance = u;
    u.onend = u.onerror = () => {
      if (activeSpeechUtterance === u) activeSpeechUtterance = null;
      if (window.__currentUtterance === u) window.__currentUtterance = null;
    };
    synth.speak(u);
  } catch (_) {
    // Fail silently if speechSynthesis is unsupported or blocked
  }
}

// Character Gate self-intro (full Vietnamese greeting line)
export function playGateIntroVoice(theme = 'bibi', fromUserGesture = true) {
  try {
    if (!audioConfig.isSoundEnabled()) return;
    const safeTheme = ['default', 'bibi', 'luna', 'paimon'].includes(theme) ? theme : 'bibi';
    if (fromUserGesture) unlockAudio(false);
    const text = CHARACTER_GREETING_LINES[safeTheme] || CHARACTER_GREETING_LINES.bibi;
    speakKidUtterance(safeTheme, text, 'vi-VN');
  } catch (_) {}
}

// Post-select welcome intro: speak ONLY "Hello <Name>!" (never replay long gate line)
export function playIntroVoiceGreeting(theme = 'bibi', fromUserGesture = true) {
  try {
    if (!audioConfig.isSoundEnabled()) return;
    const safeTheme = ['default', 'bibi', 'luna', 'paimon'].includes(theme) ? theme : 'bibi';
    if (fromUserGesture) unlockAudio(false);
    const entry = POST_SELECT_WELCOME_LINES[safeTheme] || POST_SELECT_WELCOME_LINES.bibi;
    speakKidUtterance(safeTheme, entry.speech, 'en-US');
  } catch (_) {
    // Fail silently without blocking intro animation
  }
}
