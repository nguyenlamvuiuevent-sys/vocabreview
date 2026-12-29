// ---- God of Tower Mini-Game (Tower Bloxx Physics + Vibrant Living Canvas + Vocab Quiz) ----
// Pure HTML5 <canvas> + vanilla JS 60fps physics, zero external libraries.
import { speak, sfxOk, sfxErr, sfxPop, sfxComplete, ensureAudioCtx, unlockAudio } from './audio.js';

const RECORDS_STORAGE_KEY = 'lvup_god_of_tower_records_v1';
const DEFAULT_RECORDS = {
  rio: { name: 'Rio', floors: 8 },
  bibi: { name: 'Bối', floors: 12 },
  luna: { name: 'Suri', floors: 15 }
};

// Theme accents blended with vibrant high-contrast Tower Bloxx blocks
const THEME_PALETTES = {
  default: {
    citySky: ['#7EC850', '#B6E589', '#E9F8D4'],
    cloudSky: ['#4DA3E8', '#89C8F5', '#D6EEFF'],
    spaceSky: ['#0D1633', '#1D2F5E', '#3A4F8A'],
    groundTop: '#64A142',
    groundBot: '#46762C',
    citySilhouette: 'rgba(56, 94, 38, 0.22)',
    flagLine: 'rgba(255, 255, 255, 0.5)',
    mascotType: 'frog',
    blocks: [
      { body: '#2F95F5', shade: '#1E74CA', topLip: '#FFF9D6', bottomEdge: '#153A66', frame: '#C98A3A', glass: '#9CE0FF', glassSheen: '#E3F7FF' },
      { body: '#3BA9F8', shade: '#2482CF', topLip: '#FFFDF0', bottomEdge: '#173E6B', frame: '#D99B43', glass: '#AEE8FF', glassSheen: '#ECFAFF' },
      { body: '#49B66B', shade: '#31904F', topLip: '#FFFBE0', bottomEdge: '#1B4B2A', frame: '#C98A3A', glass: '#A8E6FF', glassSheen: '#E6F9FF' }
    ]
  },
  bibi: {
    citySky: ['#5AA5F5', '#9BCEFA', '#E5F3FF'],
    cloudSky: ['#347CE0', '#7AB4F6', '#D4EBFF'],
    spaceSky: ['#0E1838', '#1F3466', '#405B9B'],
    groundTop: '#FFE36E',
    groundBot: '#EAB938',
    citySilhouette: 'rgba(42, 86, 152, 0.18)',
    flagLine: 'rgba(255, 255, 255, 0.52)',
    mascotType: 'chick',
    blocks: [
      { body: '#2B93F6', shade: '#1A71C8', topLip: '#FFF9CC', bottomEdge: '#13355E', frame: '#D99A3B', glass: '#9EE2FF', glassSheen: '#E4F8FF' },
      { body: '#3EA4FA', shade: '#237FD0', topLip: '#FFFDF0', bottomEdge: '#163D6B', frame: '#E5AA46', glass: '#B0E9FF', glassSheen: '#EDFAFF' },
      { body: '#2A84E8', shade: '#1964BD', topLip: '#FFEFA8', bottomEdge: '#112E54', frame: '#CC8D34', glass: '#96DDFF', glassSheen: '#DFF6FF' }
    ]
  },
  luna: {
    citySky: ['#F4AEBC', '#FAD3DC', '#E8FBF3'],
    cloudSky: ['#C48AE0', '#E5B2EC', '#FCE4F0'],
    spaceSky: ['#161333', '#2E235C', '#5C3B7E'],
    groundTop: '#7EDEC0',
    groundBot: '#4FC09C',
    citySilhouette: 'rgba(130, 64, 96, 0.18)',
    flagLine: 'rgba(255, 255, 255, 0.54)',
    mascotType: 'kitty',
    blocks: [
      { body: '#3699F6', shade: '#2176CC', topLip: '#FFF6FB', bottomEdge: '#18375E', frame: '#D99B43', glass: '#A4E4FF', glassSheen: '#E6F9FF' },
      { body: '#F071A8', shade: '#CC4E86', topLip: '#FFF8FC', bottomEdge: '#661F40', frame: '#E8B04B', glass: '#B4ECFF', glassSheen: '#EEF9FF' },
      { body: '#4AA8F7', shade: '#2983D4', topLip: '#FFFDF4', bottomEdge: '#193C66', frame: '#D9963D', glass: '#AEE8FF', glassSheen: '#EBF9FF' }
    ]
  }
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r}, ${g}, ${bl})`;
}

function getActiveTheme() {
  const th = document.documentElement.getAttribute('data-theme');
  return THEME_PALETTES[th] ? th : 'bibi';
}

function getRecordKeyForTheme(theme) {
  if (theme === 'bibi') return 'bibi';
  if (theme === 'luna') return 'luna';
  return 'rio';
}

export function loadTowerRecords() {
  const base = {
    rio: { ...DEFAULT_RECORDS.rio },
    bibi: { ...DEFAULT_RECORDS.bibi },
    luna: { ...DEFAULT_RECORDS.luna }
  };
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const k of ['rio', 'bibi', 'luna']) {
        if (parsed[k] && Number.isFinite(Number(parsed[k].floors))) {
          base[k].floors = Math.max(0, Math.floor(Number(parsed[k].floors)));
          if (parsed[k].name) base[k].name = String(parsed[k].name);
        }
      }
    }
  } catch (_) {}
  return base;
}

function saveTowerRecords(records) {
  try {
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(records));
  } catch (_) {}
}

// Custom WebAudio chimes for tower physics
function playTowerTone({ freq = 520, endFreq = null, dur = 0.14, peak = 0.16, type = 'sine', offset = 0 }) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(50, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (_) {}
}

function sfxPerfect(combo) {
  const semitones = Math.min(12, Math.max(0, combo - 1));
  const baseFreq = 587.33 * Math.pow(2, semitones / 12);
  playTowerTone({ freq: baseFreq, dur: 0.18, peak: 0.16, type: 'sine', offset: 0 });
  playTowerTone({ freq: baseFreq * 1.5, dur: 0.22, peak: 0.12, type: 'triangle', offset: 0.05 });
}

function sfxLandSoft() {
  playTowerTone({ freq: 185, endFreq: 92, dur: 0.11, peak: 0.16, type: 'triangle' });
  playTowerTone({ freq: 340, endFreq: 420, dur: 0.08, peak: 0.07, type: 'sine', offset: 0.02 });
}

function sfxDropCut() {
  playTowerTone({ freq: 440, endFreq: 260, dur: 0.09, peak: 0.1, type: 'sine' });
}

function sfxSlipFall() {
  playTowerTone({ freq: 320, endFreq: 130, dur: 0.28, peak: 0.14, type: 'triangle' });
  sfxErr();
}

function sfxCollapse() {
  playTowerTone({ freq: 220, endFreq: 68, dur: 0.36, peak: 0.18, type: 'triangle', offset: 0 });
  playTowerTone({ freq: 160, endFreq: 55, dur: 0.42, peak: 0.15, type: 'sine', offset: 0.14 });
}

// ---- Main Game Controller ----
let hooks = {
  getVocab: () => [],
  getStudentName: () => 'Bối',
  awardXp: () => {},
  onExit: () => {},
  showToast: () => {}
};

const BLOCK_W = 108;
const BLOCK_H = 58;
const GRAVITY = 1620; // px/s^2
const ROPE_LEN = 96;
const PERFECT_TOLERANCE = 10; // px
const MAX_LAND_DIFF = 45; // px
const MAX_LIVES = 3;
const COLLAPSE_ANGLE_RAD = 0.26;

let isOpen = false;
let rafId = null;
let lastTs = 0;

let canvas = null;
let ctx = null;
let viewW = 390;
let viewH = 720;
let dpr = 1;

// Ambient weather & sky stars
let rainDrops = [];
let bgStars = [];
let cityBuildings = [];

// Game state
let state = {
  phase: 'IDLE', // 'QUIZ' | 'SWING' | 'DROPPING' | 'COLLAPSING' | 'GAMEOVER'
  lives: MAX_LIVES,
  floor: 0,
  score: 0,
  xpEarned: 0,
  perfectCombo: 0,
  stabilizeTimer: 0,
  records: null,
  newRecordAchieved: false,

  // Camera
  cameraY: 0,
  targetCameraY: 0,
  shakeTime: 0,
  shakeDur: 0.1,
  shakeAmp: 0,

  // Tower
  baseX: 195,
  groundY: 600,
  blocks: [], // { relX, yIndex, colorIdx, squash, squashVel, glow, perfect, fireBorder, resident?, falling?, x, y, vx, vy, angle, vAngle }
  cumulativeOffset: 0,
  swayPhase: 0,
  swayAmp: 0.008,
  swayAngle: 0,
  collapseDir: 1,
  collapseTimer: 0,

  // Crane pendulum
  pendulumTime: 0,
  pendulumAngle: 0,
  pendulumAngVel: 0,
  pendulumSpeed: 2.05,
  pendulumMaxAngle: 0.46,
  nextColorIdx: 0,

  // Active falling/slipping blocks & FX
  droppingBlock: null,
  debris: [],
  particles: [],
  seamFlashes: [], // { x, y, life, maxLife, width }
  floatTexts: [],
  parachuteMascot: null, // red parachute mascot on miss
  gliders: [], // living mini-residents gliding in with red/green shirt or dark-blue umbrella

  // Current Quiz
  quiz: null,
  quizLocked: false
};

let dom = {};

function cacheDom() {
  dom = {
    overlay: document.getElementById('god-of-tower-view'),
    canvas: document.getElementById('got-canvas'),
    floorVal: document.getElementById('got-floor-val'),
    scoreVal: document.getElementById('got-score-val'),
    comboBadge: document.getElementById('got-combo-badge'),
    livesBar: document.getElementById('got-lives-bar'),
    quizWrap: document.getElementById('got-quiz-wrap'),
    quizCard: document.getElementById('got-quiz-card'),
    quizWord: document.getElementById('got-quiz-word'),
    quizMeaning: document.getElementById('got-quiz-meaning'),
    quizSpeakBtn: document.getElementById('got-quiz-speak'),
    quizTrueBtn: document.getElementById('got-btn-true'),
    quizFalseBtn: document.getElementById('got-btn-false'),
    dropHint: document.getElementById('got-drop-hint'),
    gameoverWrap: document.getElementById('got-gameover-wrap'),
    goFloors: document.getElementById('got-go-floors'),
    goRecord: document.getElementById('got-go-record'),
    goXp: document.getElementById('got-go-xp'),
    goNewRecord: document.getElementById('got-go-new-record'),
    goSubtitle: document.getElementById('got-go-subtitle'),
    btnReplay: document.getElementById('got-btn-replay'),
    btnHome: document.getElementById('got-btn-home'),
    btnClose: document.getElementById('got-btn-close')
  };
  canvas = dom.canvas;
  ctx = canvas ? canvas.getContext('2d') : null;
}

function initAmbientEnvironment() {
  // Diagonal white rain streaks
  rainDrops = [];
  for (let i = 0; i < 34; i++) {
    rainDrops.push({
      x: Math.random() * viewW,
      y: Math.random() * viewH,
      len: 14 + Math.random() * 18,
      speed: 340 + Math.random() * 210,
      alpha: 0.18 + Math.random() * 0.28
    });
  }

  // Stars for high altitude (night / space sky)
  bgStars = [];
  for (let i = 0; i < 42; i++) {
    bgStars.push({
      x: Math.random() * viewW,
      y: Math.random() * viewH * 0.85,
      r: 0.9 + Math.random() * 1.9,
      phase: Math.random() * Math.PI * 2
    });
  }

  // Soft city skyline silhouettes at ground level
  cityBuildings = [];
  let cx = -10;
  while (cx < viewW + 40) {
    const bw = 28 + Math.random() * 34;
    const bh = 42 + Math.random() * 88;
    cityBuildings.push({ x: cx, w: bw, h: bh });
    cx += bw + 4 + Math.random() * 10;
  }
}

function resizeCanvas() {
  if (!canvas || !dom.overlay) return;
  const rect = canvas.getBoundingClientRect();
  viewW = Math.max(300, Math.round(rect.width || window.innerWidth));
  viewH = Math.max(460, Math.round(rect.height || window.innerHeight));
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  state.baseX = viewW * 0.5;
  // Ground sits ~14% from bottom so floors 1-2 start naturally in the bottom zone
  state.groundY = viewH - Math.max(88, viewH * 0.14);
  initAmbientEnvironment();
  updateTargetCameraY();
}

// Keep top surface of tower pinned at ~1/4 - 1/3 from bottom of screen (viewH * 0.72) once 2+ blocks are stacked
function updateTargetCameraY() {
  if (state.blocks.length <= 2) {
    state.targetCameraY = 0;
    return;
  }
  const desiredTopScreenY = viewH * 0.72; // 28% from bottom — always shows top 2-3 floors clearly
  const topWorldY = state.groundY - state.blocks.length * BLOCK_H;
  state.targetCameraY = Math.min(0, topWorldY - desiredTopScreenY);
}

function getTowerBlockWorldPos(relX, yIndex) {
  const pivotX = state.baseX;
  const pivotY = state.groundY;
  const localX = relX;
  const localY = -(yIndex + 0.5) * BLOCK_H;
  const cos = Math.cos(state.swayAngle);
  const sin = Math.sin(state.swayAngle);
  return {
    x: pivotX + localX * cos - localY * sin,
    y: pivotY + localX * sin + localY * cos
  };
}

function getTopOfTowerWorld() {
  if (state.blocks.length === 0) {
    return { x: state.baseX, y: state.groundY, relX: 0 };
  }
  const top = state.blocks[state.blocks.length - 1];
  const pivotX = state.baseX;
  const pivotY = state.groundY;
  const localX = top.relX;
  const localY = -state.blocks.length * BLOCK_H;
  const cos = Math.cos(state.swayAngle);
  const sin = Math.sin(state.swayAngle);
  return {
    x: pivotX + localX * cos - localY * sin,
    y: pivotY + localX * sin + localY * cos,
    relX: top.relX
  };
}

// Twin cables anchor right at the very top edge of the screen
function getCranePivotWorldY() {
  return state.cameraY - 4;
}

function getHangingBlockPos() {
  const pivotX = state.baseX;
  const pivotY = getCranePivotWorldY();
  const cableLen = ROPE_LEN + Math.max(24, viewH * 0.04);
  const bx = pivotX + Math.sin(state.pendulumAngle) * cableLen;
  const by = pivotY + Math.cos(state.pendulumAngle) * cableLen + BLOCK_H * 0.5;
  return { pivotX, pivotY, bx, by, cableLen };
}

function updateHud() {
  if (dom.floorVal) dom.floorVal.textContent = String(state.floor);
  if (dom.scoreVal) dom.scoreVal.textContent = String(state.score);

  if (dom.comboBadge) {
    if (state.perfectCombo >= 2) {
      dom.comboBadge.classList.remove('hidden');
      dom.comboBadge.textContent = state.perfectCombo >= 3
        ? `🔥 x${state.perfectCombo} · 2X`
        : `✨ PERFECT x${state.perfectCombo}`;
      dom.comboBadge.classList.toggle('is-fire', state.perfectCombo >= 3);
    } else {
      dom.comboBadge.classList.add('hidden');
      dom.comboBadge.classList.remove('is-fire');
    }
  }

  if (dom.livesBar) {
    const hearts = dom.livesBar.querySelectorAll('.got-life-pip');
    hearts.forEach((pip, idx) => {
      const alive = idx < state.lives;
      pip.classList.toggle('is-lost', !alive);
    });
  }
}

function spawnParticles(x, y, color, count = 14, speed = 165) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = speed * (0.45 + Math.random() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      size: 3 + Math.random() * 3.8,
      color,
      life: 0.42 + Math.random() * 0.28,
      maxLife: 0.7
    });
  }
}

function spawnSeamFlash(x, y, width = BLOCK_W) {
  state.seamFlashes.push({
    x,
    y,
    width,
    life: 0.36,
    maxLife: 0.36
  });
}

function spawnFloatText(text, x, y, color = '#FFF3B0', scale = 1) {
  state.floatTexts.push({
    text,
    x,
    y,
    vy: -105, // fast upward pop & fade
    life: 0.78,
    maxLife: 0.78,
    color,
    scale
  });
}

function triggerShake(amp = 5, dur = 0.1) {
  state.shakeAmp = amp;
  state.shakeDur = dur;
  state.shakeTime = dur;
}

function spawnParachuteMascot() {
  const fromLeft = Math.random() < 0.5;
  state.parachuteMascot = {
    x: fromLeft ? -36 : viewW + 36,
    y: state.cameraY + viewH * 0.28,
    vx: fromLeft ? 110 : -110,
    vy: 36,
    phase: 0,
    active: true
  };
}

// Spawn a lively mini-resident gliding into the new floor (red/green shirt or dark-blue umbrella)
function spawnLivingResidentGlider(targetX, targetY) {
  const fromLeft = Math.random() < 0.5;
  const startX = fromLeft ? -22 : viewW + 22;
  const startY = targetY - 120 - Math.random() * 55;
  const hasUmbrella = Math.random() < 0.55;
  const shirtColors = ['#E5484D', '#2F9E44', '#F59F00'];
  state.gliders.push({
    x: startX,
    y: startY,
    targetX,
    targetY,
    vx: (fromLeft ? 1 : -1) * (82 + Math.random() * 44),
    vy: 52 + Math.random() * 24,
    phase: Math.random() * Math.PI * 2,
    shirt: shirtColors[Math.floor(Math.random() * shirtColors.length)],
    hasUmbrella,
    life: 3.4
  });
}

// ---- Phase A: Quick Quiz (Load Block) ----
function generateQuizQuestion() {
  const list = hooks.getVocab();
  if (!Array.isArray(list) || list.length === 0) return null;

  const picked = list[Math.floor(Math.random() * list.length)];
  const trueMeaning = String(picked.meaning || 'Chưa có nghĩa').trim();

  let isTrue = Math.random() < 0.5;
  let shownMeaning = trueMeaning;

  const otherMeanings = list
    .filter(v => v !== picked && String(v.meaning || '').trim() && String(v.meaning || '').trim().toLowerCase() !== trueMeaning.toLowerCase())
    .map(v => String(v.meaning).trim());

  if (!isTrue && otherMeanings.length > 0) {
    shownMeaning = otherMeanings[Math.floor(Math.random() * otherMeanings.length)];
  } else if (!isTrue && otherMeanings.length === 0) {
    const fallbacks = ['quả táo đỏ', 'ngôi nhà nhỏ', 'bầu trời xanh', 'quyển sách mới'];
    const decoy = fallbacks.find(f => f.toLowerCase() !== trueMeaning.toLowerCase()) || 'một đồ vật khác';
    shownMeaning = decoy;
  }

  return {
    wordObj: picked,
    shownMeaning,
    isTrue
  };
}

function enterQuizPhase() {
  const q = generateQuizQuestion();
  if (!q) {
    endGame('empty');
    return;
  }
  state.phase = 'QUIZ';
  state.quiz = q;
  state.quizLocked = false;

  if (dom.quizWord) dom.quizWord.textContent = q.wordObj.word;
  if (dom.quizMeaning) dom.quizMeaning.textContent = q.shownMeaning;
  if (dom.quizCard) {
    dom.quizCard.classList.remove('is-shake', 'is-pop');
    void dom.quizCard.offsetWidth;
    dom.quizCard.classList.add('is-pop');
  }
  if (dom.quizWrap) dom.quizWrap.classList.remove('hidden');
  if (dom.dropHint) dom.dropHint.classList.add('hidden');
  if (dom.gameoverWrap) dom.gameoverWrap.classList.add('hidden');

  try {
    speak(q.wordObj.word, 1, q.wordObj.lang || 'en', true);
  } catch (_) {}
}

function handleQuizAnswer(userSaysTrue) {
  if (state.phase !== 'QUIZ' || state.quizLocked || !state.quiz) return;
  unlockAudio();
  state.quizLocked = true;

  const isCorrect = Boolean(userSaysTrue) === Boolean(state.quiz.isTrue);

  if (isCorrect) {
    sfxOk(Math.max(1, state.perfectCombo + 1));
    if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
    enterSwingPhase();
  } else {
    if (dom.quizCard) {
      dom.quizCard.classList.remove('is-shake');
      void dom.quizCard.offsetWidth;
      dom.quizCard.classList.add('is-shake');
    }
    sfxSlipFall();
    state.perfectCombo = 0;
    state.lives = Math.max(0, state.lives - 1);

    const { bx, by } = getHangingBlockPos();
    state.debris.push({
      x: bx,
      y: by,
      vx: (Math.random() < 0.5 ? -1 : 1) * 115,
      vy: 40,
      angle: state.pendulumAngle,
      vAngle: (Math.random() < 0.5 ? -1 : 1) * 4.5,
      colorIdx: state.nextColorIdx,
      alpha: 1
    });
    spawnParachuteMascot();
    triggerShake(6, 0.12);
    updateHud();

    setTimeout(() => {
      if (!isOpen) return;
      if (state.lives <= 0) {
        if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
        endGame('lives');
      } else {
        state.nextColorIdx = (state.nextColorIdx + 1) % 3;
        enterQuizPhase();
      }
    }, 500);
  }
}

// ---- Phase B: Swing & Drop ----
function enterSwingPhase() {
  state.phase = 'SWING';
  state.pendulumSpeed = clamp(2.05 + state.floor * 0.085, 2.05, 4.35);
  state.pendulumMaxAngle = clamp(0.44 + state.floor * 0.015, 0.44, 0.7);
  if (dom.dropHint) dom.dropHint.classList.remove('hidden');
}

function releaseHangingBlock() {
  if (state.phase !== 'SWING') return;
  unlockAudio();
  sfxDropCut();

  const { bx, by, cableLen } = getHangingBlockPos();
  const damping = 0.42;
  const vx = state.pendulumAngVel * cableLen * Math.cos(state.pendulumAngle) * damping;

  state.droppingBlock = {
    x: bx,
    y: by,
    vx,
    vy: 65,
    angle: state.pendulumAngle * 0.55,
    vAngle: 0,
    colorIdx: state.nextColorIdx,
    slipping: false
  };
  state.phase = 'DROPPING';
  if (dom.dropHint) dom.dropHint.classList.add('hidden');
}

function updateTowerSwayParams() {
  const n = state.blocks.length;
  if (n <= 1) {
    state.swayAmp = 0.004;
    return;
  }
  let sumX = 0;
  for (const b of state.blocks) sumX += b.relX;
  const comOffset = sumX / n;
  state.cumulativeOffset = comOffset;

  const heightFactor = Math.max(0, n - 1) * 0.0055;
  const offsetFactor = Math.abs(comOffset) * 0.0022;
  let targetAmp = heightFactor + offsetFactor;

  if (state.stabilizeTimer > 0) {
    targetAmp *= 0.32;
  }

  state.swayAmp = clamp(targetAmp, 0.005, 0.34);

  if (n >= 3 && (Math.abs(comOffset) > 48 || state.swayAmp >= COLLAPSE_ANGLE_RAD)) {
    triggerTowerCollapse(comOffset >= 0 ? 1 : -1);
  }
}

function triggerTowerCollapse(dir = 1) {
  if (state.phase === 'COLLAPSING' || state.phase === 'GAMEOVER') return;
  state.phase = 'COLLAPSING';
  state.collapseDir = dir;
  state.collapseTimer = 0;
  if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
  if (dom.dropHint) dom.dropHint.classList.add('hidden');

  sfxCollapse();
  triggerShake(9, 0.28);
  spawnParachuteMascot();

  state.blocks.forEach((b, idx) => {
    const pos = getTowerBlockWorldPos(b.relX, b.yIndex);
    b.falling = true;
    b.x = pos.x;
    b.y = pos.y;
    const heightRatio = (idx + 1) / Math.max(1, state.blocks.length);
    b.vx = dir * (65 + heightRatio * 175) + (Math.random() - 0.5) * 40;
    b.vy = -30 - heightRatio * 80;
    b.angle = state.swayAngle;
    b.vAngle = dir * (1.8 + heightRatio * 3.8);
  });
}

function handleBlockLanding(drop) {
  const topWorld = getTopOfTowerWorld();
  const prevX = topWorld.x;
  const diff = Math.abs(drop.x - prevX);

  if (diff > MAX_LAND_DIFF && state.blocks.length > 0) {
    drop.slipping = true;
    const side = drop.x >= prevX ? 1 : -1;
    drop.vx = side * 145;
    drop.vy = -90;
    drop.vAngle = side * 5.2;

    state.debris.push({
      x: drop.x,
      y: drop.y,
      vx: drop.vx,
      vy: drop.vy,
      angle: drop.angle,
      vAngle: drop.vAngle,
      colorIdx: drop.colorIdx,
      alpha: 1
    });
    state.droppingBlock = null;

    sfxSlipFall();
    triggerShake(7, 0.12);
    spawnParticles(drop.x, drop.y + BLOCK_H * 0.4, '#FF6B6B', 14, 175);
    spawnFloatText('MISS!', drop.x, drop.y - 18, '#FF6B6B', 1.05);
    spawnParachuteMascot();

    state.perfectCombo = 0;
    state.lives = Math.max(0, state.lives - 1);
    updateHud();

    if (state.lives <= 0) {
      setTimeout(() => {
        if (isOpen) endGame('lives');
      }, 650);
    } else {
      state.nextColorIdx = (state.nextColorIdx + 1) % 3;
      setTimeout(() => {
        if (isOpen && state.phase !== 'GAMEOVER' && state.phase !== 'COLLAPSING') {
          enterQuizPhase();
        }
      }, 560);
    }
    return;
  }

  // Landed successfully!
  const isFirstBlock = state.blocks.length === 0;
  const isPerfect = isFirstBlock ? diff < 22 : diff < PERFECT_TOLERANCE;
  const prevRelX = isFirstBlock ? 0 : topWorld.relX;

  let placedRelX;
  if (isFirstBlock) {
    placedRelX = isPerfect ? 0 : clamp(drop.x - state.baseX, -35, 35);
  } else if (isPerfect) {
    placedRelX = prevRelX;
  } else {
    placedRelX = prevRelX + (drop.x - prevX);
  }

  const wasFireBoost = state.perfectCombo >= 3;
  if (isPerfect) {
    state.perfectCombo += 1;
    if (state.perfectCombo >= 3) {
      state.stabilizeTimer = 6.5;
    }
  } else {
    state.perfectCombo = 0;
  }

  // Give landed floors occasional living mini-resident peeking at a window
  const hasWindowResident = Math.random() < 0.65;
  const resident = hasWindowResident ? {
    windowIdx: Math.floor(Math.random() * 3),
    shirt: Math.random() < 0.5 ? '#E5484D' : '#2F9E44',
    phase: Math.random() * Math.PI * 2
  } : null;

  const yIndex = state.blocks.length;
  state.blocks.push({
    relX: placedRelX,
    yIndex,
    colorIdx: drop.colorIdx,
    squash: 0.22,
    squashVel: 0,
    glow: isPerfect ? 1.0 : 0,
    perfect: isPerfect,
    fireBorder: isPerfect && state.perfectCombo >= 3,
    resident,
    falling: false
  });
  state.droppingBlock = null;

  state.floor = state.blocks.length;
  const basePoints = isPerfect ? 20 : 10;
  const multiplier = wasFireBoost ? 2 : 1;
  const gainedScore = basePoints * multiplier;
  state.score += gainedScore;
  state.xpEarned += isPerfect ? (wasFireBoost ? 8 : 5) : 3;

  // Check & update live record
  const theme = getActiveTheme();
  const recKey = getRecordKeyForTheme(theme);
  if (state.records && state.records[recKey] && state.floor > state.records[recKey].floors) {
    state.records[recKey].floors = state.floor;
    state.newRecordAchieved = true;
    saveTowerRecords(state.records);
    spawnFloatText('KỶ LỤC MỚI! 🏆', state.baseX, topWorld.y - 72, '#FFE066', 1.15);
  }

  const landPos = getTowerBlockWorldPos(placedRelX, yIndex);
  const seamY = landPos.y + BLOCK_H * 0.5;

  // Occasionally glide a living mini-resident with umbrella/parachute into the new floor
  if (isPerfect || Math.random() < 0.6) {
    spawnLivingResidentGlider(landPos.x, landPos.y);
  }

  if (isPerfect) {
    sfxPerfect(state.perfectCombo);
    triggerShake(4.5, 0.09);
    spawnSeamFlash(landPos.x, seamY, BLOCK_W + 12);
    spawnParticles(landPos.x, seamY, '#FFF3B0', 14, 195);
    spawnParticles(landPos.x, seamY, '#FFFFFF', 10, 150);
    const label = state.perfectCombo >= 2
      ? `x${state.perfectCombo} PERFECT!`
      : '+1 PERFECT!';
    spawnFloatText(label, landPos.x, landPos.y - 26, '#FFF3B0', 1.18);
  } else {
    sfxLandSoft();
    triggerShake(3.5, 0.085);
    spawnParticles(landPos.x, seamY, '#FFFFFF', 10, 115);
    spawnFloatText(`+${gainedScore}`, landPos.x, landPos.y - 22, '#FFFFFF', 0.98);
  }

  updateTargetCameraY();
  updateHud();
  updateTowerSwayParams();

  if (state.phase !== 'COLLAPSING') {
    state.nextColorIdx = (state.nextColorIdx + 1) % 3;
    setTimeout(() => {
      if (isOpen && state.phase !== 'COLLAPSING' && state.phase !== 'GAMEOVER') {
        enterQuizPhase();
      }
    }, 340);
  }
}

function endGame(reason = 'lives') {
  if (state.phase === 'GAMEOVER') return;
  state.phase = 'GAMEOVER';

  if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
  if (dom.dropHint) dom.dropHint.classList.add('hidden');

  const theme = getActiveTheme();
  const recKey = getRecordKeyForTheme(theme);
  const personalBest = state.records?.[recKey]?.floors ?? state.floor;

  if (state.xpEarned > 0) {
    hooks.awardXp(state.xpEarned);
  }

  if (state.floor > 0) sfxComplete();

  if (dom.goFloors) dom.goFloors.textContent = `${state.floor} tầng`;
  if (dom.goRecord) dom.goRecord.textContent = `${personalBest} tầng`;
  if (dom.goXp) dom.goXp.textContent = `+${state.xpEarned} XP`;
  if (dom.goNewRecord) {
    dom.goNewRecord.classList.toggle('hidden', !state.newRecordAchieved);
  }
  if (dom.goSubtitle) {
    dom.goSubtitle.textContent = reason === 'collapse'
      ? 'Tháp nghiêng quá rồi — xây lại vững hơn nhé!'
      : (state.floor >= 10 ? 'Kỹ sư xây tháp siêu đỉnh!' : 'Hết lượt thả rồi — thử lại nào!');
  }
  if (dom.gameoverWrap) dom.gameoverWrap.classList.remove('hidden');
}

// ---- Physics Step (dt clamped to 0..0.05s) ----
function updatePhysics(dt) {
  state.cameraY = lerp(state.cameraY, state.targetCameraY, Math.min(1, dt * 5.2));

  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }

  if (state.stabilizeTimer > 0) {
    state.stabilizeTimer = Math.max(0, state.stabilizeTimer - dt);
    if (state.stabilizeTimer === 0) updateTowerSwayParams();
  }

  // Diagonal white rain streaks (subtle wind shift with altitude)
  const windX = -85 - Math.min(90, state.floor * 4);
  for (const r of rainDrops) {
    r.x += windX * dt;
    r.y += r.speed * dt;
    if (r.y > viewH + 30) {
      r.y = -25;
      r.x = Math.random() * (viewW + 120);
    }
    if (r.x < -40) r.x = viewW + 30;
  }

  // Pendulum harmonic motion
  const prevAngle = state.pendulumAngle;
  state.pendulumTime += dt;
  state.pendulumAngle = state.pendulumMaxAngle * Math.sin(state.pendulumTime * state.pendulumSpeed);
  state.pendulumAngVel = dt > 0 ? (state.pendulumAngle - prevAngle) / dt : 0;

  // Tower sway
  if (state.phase !== 'COLLAPSING' && state.phase !== 'GAMEOVER') {
    const swayFreq = clamp(1.35 + state.blocks.length * 0.04, 1.35, 2.3);
    state.swayPhase += dt * swayFreq;
    state.swayAngle = Math.sin(state.swayPhase) * state.swayAmp;
  }

  // Block squash & stretch spring + window resident animation
  for (const b of state.blocks) {
    if (!b.falling) {
      const k = 140;
      const damp = 12;
      const acc = -k * b.squash - damp * b.squashVel;
      b.squashVel += acc * dt;
      b.squash += b.squashVel * dt;
      if (Math.abs(b.squash) < 0.002 && Math.abs(b.squashVel) < 0.01) {
        b.squash = 0;
        b.squashVel = 0;
      }
      if (b.glow > 0) b.glow = Math.max(0, b.glow - dt * 1.15);
      if (b.resident) b.resident.phase += dt * 3.2;
    } else {
      b.vy += GRAVITY * 0.85 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vAngle * dt;
    }
  }

  if (state.phase === 'COLLAPSING') {
    state.collapseTimer += dt;
    if (state.collapseTimer >= 1.35) {
      endGame('collapse');
    }
  }

  // Active dropping block
  if (state.phase === 'DROPPING' && state.droppingBlock) {
    const d = state.droppingBlock;
    d.vy += GRAVITY * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.angle = lerp(d.angle, state.swayAngle, Math.min(1, dt * 8));

    const targetY = getTopOfTowerWorld().y - BLOCK_H * 0.5;
    if (d.y >= targetY) {
      d.y = targetY;
      handleBlockLanding(d);
    }
  }

  // Slipped debris
  for (let i = state.debris.length - 1; i >= 0; i--) {
    const db = state.debris[i];
    db.vy += GRAVITY * dt;
    db.x += db.vx * dt;
    db.y += db.vy * dt;
    db.angle += db.vAngle * dt;
    db.alpha = Math.max(0, db.alpha - dt * 0.75);
    if (db.alpha <= 0 || db.y > state.groundY + 320) {
      state.debris.splice(i, 1);
    }
  }

  // Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  // Seam flashes
  for (let i = state.seamFlashes.length - 1; i >= 0; i--) {
    const sf = state.seamFlashes[i];
    sf.life -= dt;
    if (sf.life <= 0) state.seamFlashes.splice(i, 1);
  }

  // Floating combo texts
  for (let i = state.floatTexts.length - 1; i >= 0; i--) {
    const ft = state.floatTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatTexts.splice(i, 1);
  }

  // Living mini-resident gliders
  for (let i = state.gliders.length - 1; i >= 0; i--) {
    const g = state.gliders[i];
    g.phase += dt * 5.2;
    g.x += g.vx * dt;
    g.y += (g.vy + Math.sin(g.phase) * 14) * dt;
    g.life -= dt;
    if (g.life <= 0 || g.x < -50 || g.x > viewW + 50 || g.y > state.groundY + 60) {
      state.gliders.splice(i, 1);
    }
  }

  // Red parachute mascot flyby on miss
  if (state.parachuteMascot && state.parachuteMascot.active) {
    const pm = state.parachuteMascot;
    pm.phase += dt * 4.5;
    pm.x += pm.vx * dt;
    pm.y += (pm.vy + Math.sin(pm.phase) * 20) * dt;
    if (pm.x < -90 || pm.x > viewW + 90 || pm.y > state.cameraY + viewH + 120) {
      pm.active = false;
    }
  }
}

// ---- Canvas Drawing Helpers ----
function drawRoundedRect(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

// Smooth altitude sky: City (0-6) -> Cloud Layer (7-14) -> Night / Space (15+)
function drawAltitudeSky(c, palette) {
  const alt = Math.max(0, -state.cameraY / BLOCK_H);
  let topCol, midCol, botCol;

  if (alt <= 7) {
    const t = clamp(alt / 7, 0, 1);
    topCol = lerpColor(palette.citySky[0], palette.cloudSky[0], t);
    midCol = lerpColor(palette.citySky[1], palette.cloudSky[1], t);
    botCol = lerpColor(palette.citySky[2], palette.cloudSky[2], t);
  } else {
    const t = clamp((alt - 7) / 10, 0, 1);
    topCol = lerpColor(palette.cloudSky[0], palette.spaceSky[0], t);
    midCol = lerpColor(palette.cloudSky[1], palette.spaceSky[1], t);
    botCol = lerpColor(palette.cloudSky[2], palette.spaceSky[2], t);
  }

  const grad = c.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.55, midCol);
  grad.addColorStop(1, botCol);
  c.fillStyle = grad;
  c.fillRect(0, 0, viewW, viewH);

  // Twinkling stars fade in above floor 10
  const starAlpha = clamp((alt - 9) / 6, 0, 1);
  if (starAlpha > 0.02) {
    c.save();
    for (const s of bgStars) {
      const twinkle = 0.55 + 0.45 * Math.sin(state.pendulumTime * 2.5 + s.phase);
      c.globalAlpha = starAlpha * twinkle;
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      c.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

function drawCitySkyline(c, palette) {
  const parallaxY = state.cameraY * 0.45;
  const baseLine = state.groundY - parallaxY;
  if (baseLine > viewH + 140) return;

  c.save();
  c.fillStyle = palette.citySilhouette;
  for (const b of cityBuildings) {
    c.fillRect(b.x, baseLine - b.h, b.w, b.h + 80);
  }
  c.restore();
}

function drawClouds(c) {
  const alt = Math.max(0, -state.cameraY / BLOCK_H);
  const cloudAlpha = clamp(1 - (alt - 13) / 6, 0.15, 0.86);
  const parallaxY = state.cameraY * 0.28;
  const clouds = [
    { x: viewW * 0.16, y: 140, s: 1.0 },
    { x: viewW * 0.82, y: 230, s: 0.88 },
    { x: viewW * 0.25, y: -60, s: 1.15 },
    { x: viewW * 0.76, y: -230, s: 0.95 },
    { x: viewW * 0.2, y: -420, s: 1.05 },
    { x: viewW * 0.8, y: -610, s: 0.92 }
  ];

  c.save();
  c.fillStyle = `rgba(255, 255, 255, ${cloudAlpha.toFixed(2)})`;
  for (const cl of clouds) {
    const sy = cl.y - parallaxY;
    if (sy < -80 || sy > viewH + 80) continue;
    c.save();
    c.translate(cl.x, sy);
    c.scale(cl.s, cl.s);
    c.beginPath();
    c.arc(0, 0, 20, 0, Math.PI * 2);
    c.arc(19, -5, 16, 0, Math.PI * 2);
    c.arc(-18, -3, 15, 0, Math.PI * 2);
    c.arc(33, 2, 13, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  c.restore();
}

function drawDiagonalRain(c) {
  const alt = Math.max(0, -state.cameraY / BLOCK_H);
  // Rain gently fades into cosmic space above floor 17
  const rainFade = clamp(1 - (alt - 16) / 5, 0.12, 1);
  const tiltX = -0.26 - Math.min(0.14, state.floor * 0.008);

  c.save();
  c.lineCap = 'round';
  c.lineWidth = 1.4;
  for (const r of rainDrops) {
    c.strokeStyle = `rgba(255, 255, 255, ${(r.alpha * rainFade).toFixed(2)})`;
    c.beginPath();
    c.moveTo(r.x, r.y);
    c.lineTo(r.x + r.len * tiltX, r.y + r.len);
    c.stroke();
  }
  c.restore();
}

// High-Contrast Vibrant House Block (bright top rim on landed floors, darker underside on dropping/hanging block)
function drawHouseBlock(c, x, y, angle, colorIdx, palette, opts = {}) {
  const style = palette.blocks[colorIdx % palette.blocks.length];
  const squash = opts.squash || 0;
  const scaleX = 1 + squash * 0.44;
  const scaleY = 1 - squash * 0.34;

  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scaleX, scaleY);

  const w = BLOCK_W;
  const h = BLOCK_H;
  const hw = w / 2;
  const hh = h / 2;

  // Golden / Fire glow for PERFECT or Combo x3+
  if (opts.fireBorder || (opts.glow && opts.glow > 0.05)) {
    c.save();
    c.shadowColor = opts.fireBorder ? '#FF9500' : '#FFE066';
    c.shadowBlur = opts.fireBorder ? 22 : 18 * (opts.glow || 1);
    drawRoundedRect(c, -hw - 2, -hh - 2, w + 4, h + 4, 8);
    c.strokeStyle = opts.fireBorder ? '#FFA94D' : '#FFF3B0';
    c.lineWidth = opts.fireBorder ? 3.5 : 2.6;
    c.stroke();
    c.restore();
  }

  // Main vibrant facade body
  drawRoundedRect(c, -hw, -hh, w, h, 7);
  c.fillStyle = style.body;
  c.fill();

  // Subtle right-side depth shade for crisp 3D-flat pop
  c.fillStyle = style.shade;
  c.fillRect(hw - 12, -hh + 6, 12, h - 10);

  // Outer crisp stroke
  drawRoundedRect(c, -hw, -hh, w, h, 7);
  c.lineWidth = 2;
  c.strokeStyle = style.bottomEdge;
  c.stroke();

  // HIGH-CONTRAST BOTTOM EDGE (darker shaded underside on hanging/dropping block for clear hitbox alignment)
  c.fillStyle = style.bottomEdge;
  c.fillRect(-hw + 1, hh - (opts.isUpper ? 7 : 4), w - 2, opts.isUpper ? 7 : 4);

  // HIGH-CONTRAST TOP CORNICE / BRIGHT LUMINOUS RIM (makes lower landing surface crystal clear!)
  drawRoundedRect(c, -hw - 3, -hh - 2, w + 6, 9, 4);
  c.fillStyle = style.frame;
  c.fill();
  // Bright luminous top highlight lip
  c.fillStyle = style.topLip;
  c.fillRect(-hw - 1, -hh - 2, w + 2, 3.2);

  // 3 Windows with warm brown/gold frames & diagonal light-blue glass reflection
  const winY = -hh + 15;
  const winW = 21;
  const winH = 26;
  const positions = [-35, -10.5, 14];

  positions.forEach((wx, idx) => {
    // Warm brown/gold outer frame
    drawRoundedRect(c, wx - 2, winY - 2, winW + 4, winH + 4, 4);
    c.fillStyle = style.frame;
    c.fill();

    // Light-blue glass pane
    c.save();
    drawRoundedRect(c, wx, winY, winW, winH, 3);
    c.fillStyle = style.glass;
    c.fill();
    c.clip();

    // Diagonal light reflection across window
    c.fillStyle = style.glassSheen;
    c.beginPath();
    c.moveTo(wx - 4, winY + winH);
    c.lineTo(wx + winW * 0.55, winY);
    c.lineTo(wx + winW * 0.92, winY);
    c.lineTo(wx + winW * 0.35, winY + winH);
    c.closePath();
    c.fill();

    // Optional living mini-resident peeking at window!
    if (opts.resident && opts.resident.windowIdx === idx) {
      const bob = Math.sin(opts.resident.phase) * 1.4;
      // Little shoulders/shirt
      c.fillStyle = opts.resident.shirt;
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH + 1 + bob, 6.5, Math.PI, 0);
      c.fill();
      // Little head
      c.fillStyle = '#FFE0BD';
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH - 7 + bob, 4.2, 0, Math.PI * 2);
      c.fill();
      // Cute dark hair cap
      c.fillStyle = '#2B2118';
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH - 8.5 + bob, 4.1, Math.PI, 0);
      c.fill();
    }
    c.restore();

    // Window mullion bars
    c.strokeStyle = style.frame;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(wx + winW / 2, winY);
    c.lineTo(wx + winW / 2, winY + winH);
    c.moveTo(wx, winY + winH * 0.52);
    c.lineTo(wx + winW, winY + winH * 0.52);
    c.stroke();
  });

  // Floor number stamp
  if (opts.floorNumber) {
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    c.font = '800 9.5px "Quicksand", sans-serif';
    c.textAlign = 'right';
    c.fillText(`T${opts.floorNumber}`, hw - 6, hh - 6);
  }

  c.restore();
}

// Draw living mini-resident gliding in with dark-blue umbrella or mini parachute
function drawResidentGlider(c, g) {
  c.save();
  c.translate(g.x, g.y);
  c.rotate(Math.sin(g.phase) * 0.14);

  if (g.hasUmbrella) {
    // Dark-blue umbrella canopy
    c.beginPath();
    c.arc(0, -14, 15, Math.PI, 0, false);
    c.closePath();
    c.fillStyle = '#1D3557';
    c.fill();
    c.strokeStyle = '#0F1F36';
    c.lineWidth = 1.5;
    c.stroke();
    // Handle
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(0, 2);
    c.strokeStyle = '#3D2B1F';
    c.lineWidth = 1.8;
    c.stroke();
  } else {
    // Mini pastel parachute
    c.beginPath();
    c.arc(0, -16, 14, Math.PI, 0, false);
    c.closePath();
    c.fillStyle = '#FFE066';
    c.fill();
    c.strokeStyle = '#D97706';
    c.lineWidth = 1.4;
    c.stroke();
    c.beginPath();
    c.moveTo(-12, -16); c.lineTo(-3, 0);
    c.moveTo(12, -16); c.lineTo(3, 0);
    c.strokeStyle = '#555';
    c.lineWidth = 1;
    c.stroke();
  }

  // Mini character head
  c.fillStyle = '#FFE0BD';
  c.beginPath();
  c.arc(0, 2, 4.5, 0, Math.PI * 2);
  c.fill();
  // Shirt (red / green / amber)
  c.fillStyle = g.shirt;
  drawRoundedRect(c, -4.5, 6, 9, 9, 3);
  c.fill();
  // Tiny dangling legs
  c.strokeStyle = '#1E293B';
  c.lineWidth = 1.8;
  c.beginPath();
  c.moveTo(-2, 15); c.lineTo(-3, 20);
  c.moveTo(2, 15); c.lineTo(3, 20);
  c.stroke();

  c.restore();
}

function drawParachuteMascot(c, pm, palette) {
  c.save();
  c.translate(pm.x, pm.y);
  c.rotate(Math.sin(pm.phase) * 0.16);

  // Cute little RED parachute
  c.beginPath();
  c.arc(0, -24, 24, Math.PI, 0, false);
  c.closePath();
  c.fillStyle = '#FF5C5C';
  c.fill();
  c.strokeStyle = '#C92A2A';
  c.lineWidth = 2;
  c.stroke();

  c.beginPath();
  c.moveTo(0, -48);
  c.quadraticCurveTo(-7, -36, -8, -24);
  c.lineTo(8, -24);
  c.quadraticCurveTo(7, -36, 0, -48);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fill();

  c.beginPath();
  c.moveTo(-20, -24); c.lineTo(-7, -2);
  c.moveTo(20, -24); c.lineTo(7, -2);
  c.moveTo(0, -24); c.lineTo(0, -2);
  c.strokeStyle = '#4B5563';
  c.lineWidth = 1.3;
  c.stroke();

  if (palette.mascotType === 'frog') {
    c.fillStyle = '#8CC665';
    c.beginPath(); c.arc(0, 6, 13, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3D6129'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(-6, -4, 5, 0, Math.PI * 2); c.arc(6, -4, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#24351B';
    c.beginPath(); c.arc(-6, -4, 2.2, 0, Math.PI * 2); c.arc(6, -4, 2.2, 0, Math.PI * 2); c.fill();
  } else if (palette.mascotType === 'kitty') {
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(0, 6, 13, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5A3A4A'; c.lineWidth = 1.8; c.stroke();
    c.beginPath();
    c.moveTo(-11, -1); c.lineTo(-10, -11); c.lineTo(-3, -5);
    c.moveTo(11, -1); c.lineTo(10, -11); c.lineTo(3, -5);
    c.fillStyle = '#FFFFFF'; c.fill(); c.stroke();
    c.fillStyle = '#FF75B5';
    c.beginPath(); c.arc(7, -6, 3.8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4C2E40';
    c.beginPath(); c.arc(-4.5, 5, 1.8, 0, Math.PI * 2); c.arc(4.5, 5, 1.8, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = '#FFE869';
    c.beginPath(); c.arc(0, 6, 13, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#4A3B1F'; c.lineWidth = 1.8; c.stroke();
    c.fillStyle = '#4A3B1F';
    c.beginPath(); c.arc(-4.5, 4, 1.9, 0, Math.PI * 2); c.arc(4.5, 4, 1.9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FF8A2B';
    c.beginPath(); c.moveTo(-3, 7); c.lineTo(3, 7); c.lineTo(0, 11); c.closePath(); c.fill();
  }

  c.restore();
}

function drawRecordFlags(c, palette) {
  if (!state.records) return;
  const entries = [
    { key: 'rio', ...state.records.rio, color: '#5E963D' },
    { key: 'bibi', ...state.records.bibi, color: '#2596FF' },
    { key: 'luna', ...state.records.luna, color: '#E85D9E' }
  ];

  c.save();
  for (const rec of entries) {
    if (!rec.floors || rec.floors <= 0) continue;
    const worldY = state.groundY - rec.floors * BLOCK_H;
    const screenY = worldY - state.cameraY;
    if (screenY < 86 || screenY > viewH + 30) continue;

    c.save();
    c.setLineDash([6, 6]);
    c.strokeStyle = palette.flagLine;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(viewW * 0.44, worldY);
    c.lineTo(viewW - 10, worldY);
    c.stroke();
    c.restore();

    const label = `🚩 ${rec.name}: ${rec.floors} tầng`;
    c.font = '700 11px "Quicksand", sans-serif';
    const tw = c.measureText(label).width;
    const pillW = tw + 16;
    const pillH = 22;
    const px = viewW - pillW - 8;
    const py = worldY - pillH - 3;

    drawRoundedRect(c, px, py, pillW, pillH, 11);
    c.fillStyle = rec.color;
    c.fill();

    c.fillStyle = '#FFFFFF';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, px + 8, py + pillH / 2 + 0.5);
  }
  c.restore();
}

function drawScene() {
  if (!ctx) return;
  const palette = THEME_PALETTES[getActiveTheme()];

  ctx.save();
  ctx.scale(dpr, dpr);

  // 1. Dynamic Altitude Sky (City -> Cloud Layer -> Night/Space)
  drawAltitudeSky(ctx, palette);

  // 2. Parallax City Skyline & Clouds
  drawCitySkyline(ctx, palette);
  drawClouds(ctx);

  // 3. Diagonal White Rain Streaks (screen space)
  drawDiagonalRain(ctx);

  // Apply screen shake + camera offset
  let shakeX = 0;
  let shakeY = 0;
  if (state.shakeTime > 0 && state.shakeDur > 0) {
    const ratio = state.shakeTime / state.shakeDur;
    shakeX = (Math.random() - 0.5) * 2 * state.shakeAmp * ratio;
    shakeY = (Math.random() - 0.5) * 2 * state.shakeAmp * ratio;
  }

  ctx.save();
  ctx.translate(shakeX, -state.cameraY + shakeY);

  // 4. Right-side dashed milestone record flags
  drawRecordFlags(ctx, palette);

  // 5. Ground & foundation plinth
  const groundGrad = ctx.createLinearGradient(0, state.groundY, 0, state.groundY + 160);
  groundGrad.addColorStop(0, palette.groundTop);
  groundGrad.addColorStop(1, palette.groundBot);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-40, state.groundY, viewW + 80, 280);

  // Foundation pad with bright top lip
  drawRoundedRect(ctx, state.baseX - BLOCK_W * 0.65, state.groundY - 7, BLOCK_W * 1.3, 14, 6);
  ctx.fillStyle = '#2B3A4A';
  ctx.fill();
  ctx.fillStyle = '#FFF9D6';
  ctx.fillRect(state.baseX - BLOCK_W * 0.62, state.groundY - 7, BLOCK_W * 1.24, 2.8);

  // 6. Stacked Tower Blocks
  for (let i = 0; i < state.blocks.length; i++) {
    const b = state.blocks[i];
    if (b.falling) {
      drawHouseBlock(ctx, b.x, b.y, b.angle, b.colorIdx, palette, { floorNumber: i + 1 });
    } else {
      const pos = getTowerBlockWorldPos(b.relX, b.yIndex);
      drawHouseBlock(ctx, pos.x, pos.y, state.swayAngle, b.colorIdx, palette, {
        squash: b.squash,
        glow: b.glow,
        fireBorder: b.fireBorder,
        resident: b.resident,
        floorNumber: i + 1
      });
    }
  }

  // 7. Slipped debris blocks
  for (const db of state.debris) {
    ctx.save();
    ctx.globalAlpha = db.alpha;
    drawHouseBlock(ctx, db.x, db.y, db.angle, db.colorIdx, palette, { isUpper: true });
    ctx.restore();
  }

  // 8. Twin Black Crane Cables from Top Edge + Swinging House Block
  if (state.phase === 'QUIZ' || state.phase === 'SWING') {
    const { pivotX, pivotY, bx, by } = getHangingBlockPos();
    const blockAngle = -state.pendulumAngle * 0.42;
    const cos = Math.cos(blockAngle);
    const sin = Math.sin(blockAngle);

    // Compute top-left & top-right cable attachment points on the block roof
    const hookOffsetX = BLOCK_W * 0.34;
    const hookOffsetY = -BLOCK_H * 0.5;
    const leftHookX = bx + (-hookOffsetX * cos - hookOffsetY * sin);
    const leftHookY = by + (-hookOffsetX * sin + hookOffsetY * cos);
    const rightHookX = bx + (hookOffsetX * cos - hookOffsetY * sin);
    const rightHookY = by + (hookOffsetX * sin + hookOffsetY * cos);

    // 2 crisp black cables anchored from top edge of screen
    ctx.save();
    ctx.strokeStyle = '#181C24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pivotX - 16, pivotY);
    ctx.lineTo(leftHookX, leftHookY);
    ctx.moveTo(pivotX + 16, pivotY);
    ctx.lineTo(rightHookX, rightHookY);
    ctx.stroke();

    // Small steel hook rings on block roof
    ctx.fillStyle = '#2B303A';
    ctx.beginPath();
    ctx.arc(leftHookX, leftHookY, 3.4, 0, Math.PI * 2);
    ctx.arc(rightHookX, rightHookY, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawHouseBlock(ctx, bx, by, blockAngle, state.nextColorIdx, palette, {
      isUpper: true,
      fireBorder: state.perfectCombo >= 3
    });
  }

  // 9. Actively dropping block
  if (state.droppingBlock) {
    const d = state.droppingBlock;
    drawHouseBlock(ctx, d.x, d.y, d.angle, d.colorIdx, palette, {
      isUpper: true,
      fireBorder: state.perfectCombo >= 3
    });
  }

  // 10. Perfect white-gold contact seam flash
  for (const sf of state.seamFlashes) {
    const t = clamp(sf.life / sf.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = t;
    const hw = (sf.width * (1.28 - 0.28 * t)) / 2;
    const flashGrad = ctx.createLinearGradient(sf.x - hw, sf.y, sf.x + hw, sf.y);
    flashGrad.addColorStop(0, 'rgba(255, 243, 176, 0)');
    flashGrad.addColorStop(0.25, 'rgba(255, 243, 176, 0.95)');
    flashGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1)');
    flashGrad.addColorStop(0.75, 'rgba(255, 243, 176, 0.95)');
    flashGrad.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = flashGrad;
    ctx.fillRect(sf.x - hw, sf.y - 4.5, hw * 2, 9);
    ctx.restore();
  }

  // 11. Living mini-resident gliders
  for (const g of state.gliders) {
    drawResidentGlider(ctx, g);
  }

  // 12. Parachute mascot flyby (on miss)
  if (state.parachuteMascot && state.parachuteMascot.active) {
    drawParachuteMascot(ctx, state.parachuteMascot, palette);
  }

  // 13. Particles
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 14. Fast-rising Combo / Score texts
  for (const ft of state.floatTexts) {
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(19 * ft.scale)}px "Baloo 2", "Quicksand", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = 'rgba(20, 26, 38, 0.8)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}

function loop(ts) {
  if (!isOpen) return;
  if (!lastTs) lastTs = ts;
  const rawDt = (ts - lastTs) / 1000;
  lastTs = ts;
  const dt = clamp(rawDt, 0, 0.05);

  updatePhysics(dt);
  drawScene();

  rafId = requestAnimationFrame(loop);
}

// ---- Lifecycle & Controls ----
function resetGameState() {
  state.lives = MAX_LIVES;
  state.floor = 0;
  state.score = 0;
  state.xpEarned = 0;
  state.perfectCombo = 0;
  state.stabilizeTimer = 0;
  state.records = loadTowerRecords();
  state.newRecordAchieved = false;

  state.cameraY = 0;
  state.targetCameraY = 0;
  state.shakeTime = 0;

  state.blocks = [];
  state.cumulativeOffset = 0;
  state.swayPhase = 0;
  state.swayAmp = 0.005;
  state.swayAngle = 0;

  state.pendulumTime = 0;
  state.pendulumAngle = 0;
  state.pendulumAngVel = 0;
  state.nextColorIdx = 0;

  state.droppingBlock = null;
  state.debris = [];
  state.particles = [];
  state.seamFlashes = [];
  state.floatTexts = [];
  state.gliders = [];
  state.parachuteMascot = null;
  state.quiz = null;
  state.quizLocked = false;

  updateHud();
}

function startNewRun() {
  resetGameState();
  resizeCanvas();
  enterQuizPhase();
}

export function isGodOfTowerOpen() {
  return isOpen;
}

export function openGodOfTower() {
  const list = hooks.getVocab();
  if (!Array.isArray(list) || list.length === 0) {
    hooks.showToast('Kho từ đang trống — hãy nạp từ vựng trước khi chơi God of Tower nhé!');
    return false;
  }

  cacheDom();
  if (!dom.overlay || !canvas || !ctx) return false;

  unlockAudio();
  sfxPop();

  isOpen = true;
  dom.overlay.classList.remove('hidden');
  document.body.classList.add('is-god-of-tower');

  startNewRun();
  lastTs = 0;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
  return true;
}

export function closeGodOfTower() {
  if (!isOpen) return;
  isOpen = false;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (dom.overlay) dom.overlay.classList.add('hidden');
  document.body.classList.remove('is-god-of-tower');
  sfxPop();
  hooks.onExit();
}

function bindEvents() {
  cacheDom();
  if (!dom.overlay) return;

  // Whole screen acts as tap-to-drop button during Phase B (excluding close button)
  const onScreenDrop = e => {
    if (state.phase !== 'SWING') return;
    if (e.target && e.target.closest && e.target.closest('#got-btn-close')) return;
    e.preventDefault();
    releaseHangingBlock();
  };
  dom.overlay.addEventListener('pointerdown', onScreenDrop, { passive: false });

  // Phase A Quiz buttons
  dom.quizTrueBtn?.addEventListener('click', () => handleQuizAnswer(true));
  dom.quizFalseBtn?.addEventListener('click', () => handleQuizAnswer(false));
  dom.quizSpeakBtn?.addEventListener('click', e => {
    e.stopPropagation();
    if (state.quiz?.wordObj) {
      unlockAudio();
      speak(state.quiz.wordObj.word, 1, state.quiz.wordObj.lang || 'en', false);
    }
  });

  // Game Over & Header buttons
  dom.btnReplay?.addEventListener('click', () => {
    sfxPop();
    startNewRun();
  });
  dom.btnHome?.addEventListener('click', () => closeGodOfTower());
  dom.btnClose?.addEventListener('click', () => closeGodOfTower());

  // Keyboard support: Space drops block during Phase B, Escape closes
  document.addEventListener('keydown', e => {
    if (!isOpen) return;
    if (e.code === 'Space') {
      if (state.phase === 'SWING') {
        e.preventDefault();
        releaseHangingBlock();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeGodOfTower();
    }
  });

  window.addEventListener('resize', () => {
    if (isOpen) resizeCanvas();
  });
}

let initialized = false;
export function initGodOfTower(config = {}) {
  hooks = { ...hooks, ...config };
  if (!initialized) {
    initialized = true;
    bindEvents();
  }
}
