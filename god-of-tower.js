// ---- God of Tower Mini-Game (Tower Bloxx Physics + Vocab Quick Quiz) ----
// Pure HTML5 <canvas> + vanilla JS 60fps physics, zero external libraries.
import { speak, sfxOk, sfxErr, sfxPop, sfxComplete, ensureAudioCtx, unlockAudio } from './audio.js';

const RECORDS_STORAGE_KEY = 'lvup_god_of_tower_records_v1';
const DEFAULT_RECORDS = {
  rio: { name: 'Rio', floors: 8 },
  bibi: { name: 'Bối', floors: 12 },
  luna: { name: 'Suri', floors: 15 }
};

// Theme palettes matching Default (LVUP Frog), Teacher BiBi (Yellow + Sky), Kitty Luna (Pastel Pink + Mint)
const THEME_PALETTES = {
  default: {
    skyTop: '#A8D87B',
    skyMid: '#C9E9A2',
    skyBot: '#EEF8DE',
    cloud: 'rgba(255, 255, 255, 0.78)',
    groundTop: '#6CA649',
    groundBot: '#508434',
    crane: '#3B5C28',
    rope: '#2E4720',
    blockPalette: [
      { body: '#FFF9DB', roof: '#7AB556', window: '#A6D8FF', trim: '#5E963D' },
      { body: '#E8F7E2', roof: '#5B9A42', window: '#FFF1A6', trim: '#447A30' },
      { body: '#F4FBE9', roof: '#8CC665', window: '#BCE3FF', trim: '#6AA147' }
    ],
    flagBg: '#3D6129',
    flagText: '#FFFDF0',
    flagLine: 'rgba(61, 97, 41, 0.42)',
    ink: '#24351B',
    mascotType: 'frog'
  },
  bibi: {
    skyTop: '#7BB6F4',
    skyMid: '#B5D9FA',
    skyBot: '#EAF5FF',
    cloud: 'rgba(255, 255, 255, 0.88)',
    groundTop: '#FFE77A',
    groundBot: '#F2C94C',
    crane: '#3B6CB7',
    rope: '#2C4E86',
    blockPalette: [
      { body: '#FFFDF0', roof: '#5FA2F2', window: '#FFE87C', trim: '#3B7DD8' },
      { body: '#FFF6C8', roof: '#4D90E8', window: '#D8EEFF', trim: '#2F6EC4' },
      { body: '#EDF6FF', roof: '#F5C443', window: '#7BB6F4', trim: '#D6A126' }
    ],
    flagBg: '#2C5AA0',
    flagText: '#FFFDF0',
    flagLine: 'rgba(44, 90, 160, 0.38)',
    ink: '#352A18',
    mascotType: 'chick'
  },
  luna: {
    skyTop: '#F8C5CC',
    skyMid: '#FCE0E6',
    skyBot: '#ECFDF5',
    cloud: 'rgba(255, 255, 255, 0.88)',
    groundTop: '#8BE2C4',
    groundBot: '#5CCBA5',
    crane: '#D96B98',
    rope: '#9C4268',
    blockPalette: [
      { body: '#FFF8FB', roof: '#FF9EC7', window: '#CCFBF1', trim: '#E574A4' },
      { body: '#ECFDF5', roof: '#F48FB1', window: '#FFEAF4', trim: '#D86A92' },
      { body: '#FFF0F6', roof: '#6EE7B7', window: '#FFFFFF', trim: '#34B88A' }
    ],
    flagBg: '#B84B78',
    flagText: '#FFF8FB',
    flagLine: 'rgba(184, 75, 120, 0.36)',
    ink: '#4C2E40',
    mascotType: 'kitty'
  }
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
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

// Custom WebAudio chimes for tower physics (ascending perfect ting, soft thud, slip whoosh, collapse)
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

const BLOCK_W = 104;
const BLOCK_H = 56;
const GRAVITY = 1580; // px/s^2
const ROPE_LEN = 98;
const PERFECT_TOLERANCE = 10; // px
const MAX_LAND_DIFF = 45; // px
const MAX_LIVES = 3;
const COLLAPSE_ANGLE_RAD = 0.26; // ~15 degrees

let isOpen = false;
let rafId = null;
let lastTs = 0;

let canvas = null;
let ctx = null;
let viewW = 390;
let viewH = 720;
let dpr = 1;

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
  blocks: [], // { relX, yIndex, colorIdx, squash, squashVel, glow, perfect, falling?, x, y, vx, vy, angle, vAngle }
  cumulativeOffset: 0,
  swayPhase: 0,
  swayAmp: 0.008, // radians
  swayAngle: 0,
  collapseDir: 1,
  collapseTimer: 0,

  // Crane pendulum
  pendulumTime: 0,
  pendulumAngle: 0,
  pendulumAngVel: 0,
  pendulumSpeed: 2.05,
  pendulumMaxAngle: 0.46,
  cranePivotY: 0,
  nextColorIdx: 0,

  // Active falling/slipping blocks
  droppingBlock: null, // { x, y, vx, vy, angle, vAngle, colorIdx, slipping }
  debris: [], // shattered pieces or slipped blocks
  particles: [], // sparks, stars, dust
  floatTexts: [], // { text, x, y, vy, life, maxLife, color, scale }
  parachuteMascot: null, // { x, y, vx, vy, phase, active }

  // Current Quiz
  quiz: null, // { wordObj, shownMeaning, isTrue }
  quizLocked: false
};

// Cached DOM elements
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

function resizeCanvas() {
  if (!canvas || !dom.overlay) return;
  const rect = canvas.getBoundingClientRect();
  viewW = Math.max(300, Math.round(rect.width || window.innerWidth));
  viewH = Math.max(460, Math.round(rect.height || window.innerHeight));
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  state.baseX = viewW * 0.5;
  state.groundY = viewH - Math.max(82, viewH * 0.13);
}

// Convert tower block index to world Y (groundY is bottom of block 0)
function blockTopY(yIndex) {
  return state.groundY - (yIndex + 1) * BLOCK_H;
}

// Compute world (x, y) of a block on the swaying tower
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

function getCranePivotWorldY() {
  // Always stays near top of screen in world space
  return state.cameraY + Math.max(58, viewH * 0.085);
}

function getHangingBlockPos() {
  const pivotX = state.baseX;
  const pivotY = getCranePivotWorldY();
  const bx = pivotX + Math.sin(state.pendulumAngle) * ROPE_LEN;
  const by = pivotY + Math.cos(state.pendulumAngle) * ROPE_LEN + BLOCK_H * 0.5;
  return { pivotX, pivotY, bx, by };
}

function updateHud() {
  if (dom.floorVal) dom.floorVal.textContent = String(state.floor);
  if (dom.scoreVal) dom.scoreVal.textContent = String(state.score);

  if (dom.comboBadge) {
    if (state.perfectCombo >= 2) {
      dom.comboBadge.classList.remove('hidden');
      dom.comboBadge.textContent = state.perfectCombo >= 3
        ? `🔥 x${state.perfectCombo} · 2X ĐIỂM`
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

function spawnParticles(x, y, color, count = 12, speed = 150) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = speed * (0.45 + Math.random() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      size: 3.5 + Math.random() * 4,
      color,
      life: 0.45 + Math.random() * 0.3,
      maxLife: 0.75
    });
  }
}

function spawnFloatText(text, x, y, color = '#FFD43B', scale = 1) {
  state.floatTexts.push({
    text,
    x,
    y,
    vy: -62,
    life: 0.95,
    maxLife: 0.95,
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
    y: state.cameraY + viewH * 0.24,
    vx: fromLeft ? 105 : -105,
    vy: 38,
    phase: 0,
    active: true
  };
}

// ---- Phase A: Quick Quiz (Load Block) ----
function generateQuizQuestion() {
  const list = hooks.getVocab();
  if (!Array.isArray(list) || list.length === 0) return null;

  const picked = list[Math.floor(Math.random() * list.length)];
  const trueMeaning = String(picked.meaning || 'Chưa có nghĩa').trim();

  let isTrue = Math.random() < 0.5;
  let shownMeaning = trueMeaning;

  // Build candidate wrong meanings from other words in mochinook_vocab_v2
  const otherMeanings = list
    .filter(v => v !== picked && String(v.meaning || '').trim() && String(v.meaning || '').trim().toLowerCase() !== trueMeaning.toLowerCase())
    .map(v => String(v.meaning).trim());

  if (!isTrue && otherMeanings.length > 0) {
    shownMeaning = otherMeanings[Math.floor(Math.random() * otherMeanings.length)];
  } else if (!isTrue && otherMeanings.length === 0) {
    // Only 1 word in vocab: create a clearly distinct fallback decoy meaning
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

  // Auto-speak gently if audio enabled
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
    // Wrong answer: shake card, crane block drops away, reset combo, -1 life
    if (dom.quizCard) {
      dom.quizCard.classList.remove('is-shake');
      void dom.quizCard.offsetWidth;
      dom.quizCard.classList.add('is-shake');
    }
    sfxSlipFall();
    state.perfectCombo = 0;
    state.lives = Math.max(0, state.lives - 1);

    // Visual block slips off crane
    const { bx, by } = getHangingBlockPos();
    state.debris.push({
      x: bx,
      y: by,
      vx: (Math.random() < 0.5 ? -1 : 1) * 110,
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
    }, 520);
  }
}

// ---- Phase B: Swing & Drop ----
function enterSwingPhase() {
  state.phase = 'SWING';
  // Gently ramp pendulum speed & amplitude with floor
  state.pendulumSpeed = clamp(2.05 + state.floor * 0.085, 2.05, 4.35);
  state.pendulumMaxAngle = clamp(0.45 + state.floor * 0.015, 0.45, 0.72);
  if (dom.dropHint) dom.dropHint.classList.remove('hidden');
}

function releaseHangingBlock() {
  if (state.phase !== 'SWING') return;
  unlockAudio();
  sfxDropCut();

  const { bx, by } = getHangingBlockPos();
  // Retain horizontal momentum from pendulum angular velocity
  const damping = 0.42;
  const vx = state.pendulumAngVel * ROPE_LEN * Math.cos(state.pendulumAngle) * damping;

  state.droppingBlock = {
    x: bx,
    y: by,
    vx,
    vy: 60,
    angle: state.pendulumAngle * 0.6,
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
  // Compute center-of-mass horizontal offset
  let sumX = 0;
  for (const b of state.blocks) sumX += b.relX;
  const comOffset = sumX / n;
  state.cumulativeOffset = comOffset;

  // Higher floor + larger CoM offset = stronger sway
  const heightFactor = Math.max(0, n - 1) * 0.0055;
  const offsetFactor = Math.abs(comOffset) * 0.0022;
  let targetAmp = heightFactor + offsetFactor;

  // Perfect x3+ combo temporarily stabilizes tower
  if (state.stabilizeTimer > 0) {
    targetAmp *= 0.32;
  }

  state.swayAmp = clamp(targetAmp, 0.005, 0.34);

  // Check collapse threshold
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

  // Convert blocks into tumbling physics objects from top to bottom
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
    // Miss / slip off tower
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
    spawnParticles(drop.x, drop.y + BLOCK_H * 0.4, '#FF6B6B', 14, 170);
    spawnFloatText('TRƯỢT RỒI!', drop.x, drop.y - 20, '#FF6B6B', 1.05);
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
      }, 580);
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
    // Auto-snap cleanly to center
    placedRelX = prevRelX;
  } else {
    placedRelX = prevRelX + (drop.x - prevX);
  }

  const wasFireBoost = state.perfectCombo >= 3;
  if (isPerfect) {
    state.perfectCombo += 1;
    if (state.perfectCombo >= 3) {
      // Stabilize tower sway temporarily
      state.stabilizeTimer = 6.5;
    }
  } else {
    state.perfectCombo = 0;
  }

  const yIndex = state.blocks.length;
  state.blocks.push({
    relX: placedRelX,
    yIndex,
    colorIdx: drop.colorIdx,
    squash: 0.22, // squash & stretch spring impulse
    squashVel: 0,
    glow: isPerfect ? 1.0 : 0,
    perfect: isPerfect,
    fireBorder: isPerfect && state.perfectCombo >= 3,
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
    spawnFloatText('KỶ LỤC MỚI! 🏆', state.baseX, topWorld.y - 68, '#FFD43B', 1.15);
  }

  // Juice: squash, camera shake (80-120ms), particles, SFX
  const landPos = getTowerBlockWorldPos(placedRelX, yIndex);
  if (isPerfect) {
    sfxPerfect(state.perfectCombo);
    triggerShake(4.5, 0.09);
    spawnParticles(landPos.x, landPos.y + BLOCK_H * 0.45, '#FFD43B', 18, 195);
    const label = state.perfectCombo >= 3
      ? `PERFECT x${state.perfectCombo}! 🔥`
      : (state.perfectCombo === 2 ? 'PERFECT x2! ✨' : 'PERFECT! ✨');
    spawnFloatText(label, landPos.x, landPos.y - 26, '#FFB703', 1.15);
  } else {
    sfxLandSoft();
    triggerShake(3.5, 0.085);
    spawnParticles(landPos.x, landPos.y + BLOCK_H * 0.45, '#FFFFFF', 10, 115);
    spawnFloatText(`+${gainedScore}`, landPos.x, landPos.y - 22, '#FFFFFF', 0.95);
  }

  // Smooth camera follow from floor 3+
  if (state.floor >= 3) {
    state.targetCameraY = -(state.floor - 2) * BLOCK_H;
  }

  updateHud();
  updateTowerSwayParams();

  // If tower did not collapse, proceed to next floor's Phase A quiz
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

  // Award XP to main LVUP profile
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
  // Smooth camera follow (lerp)
  state.cameraY = lerp(state.cameraY, state.targetCameraY, Math.min(1, dt * 5.2));

  // Screen shake decay
  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }

  // Stabilize buff countdown
  if (state.stabilizeTimer > 0) {
    state.stabilizeTimer = Math.max(0, state.stabilizeTimer - dt);
    if (state.stabilizeTimer === 0) updateTowerSwayParams();
  }

  // Pendulum harmonic motion: theta = maxAngle * Math.sin(t * speed)
  const prevAngle = state.pendulumAngle;
  state.pendulumTime += dt;
  state.pendulumAngle = state.pendulumMaxAngle * Math.sin(state.pendulumTime * state.pendulumSpeed);
  state.pendulumAngVel = dt > 0 ? (state.pendulumAngle - prevAngle) / dt : 0;

  // Tower sway (damped harmonic / inverted pendulum feel)
  if (state.phase !== 'COLLAPSING' && state.phase !== 'GAMEOVER') {
    const swayFreq = clamp(1.35 + state.blocks.length * 0.04, 1.35, 2.3);
    state.swayPhase += dt * swayFreq;
    state.swayAngle = Math.sin(state.swayPhase) * state.swayAmp;
  }

  // Block squash & stretch spring animation
  for (const b of state.blocks) {
    if (!b.falling) {
      // Damped spring back to 0
      const k = 140;
      const damp = 12;
      const acc = -k * b.squash - damp * b.squashVel;
      b.squashVel += acc * dt;
      b.squash += b.squashVel * dt;
      if (Math.abs(b.squash) < 0.002 && Math.abs(b.squashVel) < 0.01) {
        b.squash = 0;
        b.squashVel = 0;
      }
      if (b.glow > 0) b.glow = Math.max(0, b.glow - dt * 1.1);
    } else {
      // Collapsing block physics
      b.vy += GRAVITY * 0.85 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vAngle * dt;
    }
  }

  // Collapsing sequence timer -> Game Over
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

  // Floating feedback texts
  for (let i = state.floatTexts.length - 1; i >= 0; i--) {
    const ft = state.floatTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatTexts.splice(i, 1);
  }

  // Parachute mascot flyby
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

function drawHouseBlock(c, x, y, angle, colorIdx, palette, opts = {}) {
  const style = palette.blockPalette[colorIdx % palette.blockPalette.length];
  const squash = opts.squash || 0;
  const scaleX = 1 + squash * 0.45;
  const scaleY = 1 - squash * 0.35;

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
    c.shadowColor = opts.fireBorder ? '#FF8C00' : '#FFD43B';
    c.shadowBlur = opts.fireBorder ? 20 : 16 * (opts.glow || 1);
    drawRoundedRect(c, -hw - 2, -hh - 2, w + 4, h + 4, 11);
    c.strokeStyle = opts.fireBorder ? '#FF9F1C' : '#FFD43B';
    c.lineWidth = opts.fireBorder ? 3.5 : 2.5;
    c.stroke();
    c.restore();
  }

  // Main flat pastel body
  drawRoundedRect(c, -hw, -hh, w, h, 9);
  c.fillStyle = style.body;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = style.trim;
  c.stroke();

  // Top roof / cornice strip
  drawRoundedRect(c, -hw - 3, -hh - 2, w + 6, 12, 6);
  c.fillStyle = style.roof;
  c.fill();

  // Cute windows (2 side windows + center balcony/window)
  const winY = -hh + 18;
  const winW = 19;
  const winH = 22;
  const positions = [-32, -9.5, 13];
  for (const wx of positions) {
    drawRoundedRect(c, wx, winY, winW, winH, 5);
    c.fillStyle = style.window;
    c.fill();
    c.strokeStyle = style.trim;
    c.lineWidth = 1.4;
    c.stroke();
    // Window cross-bar
    c.beginPath();
    c.moveTo(wx + winW / 2, winY + 2);
    c.lineTo(wx + winW / 2, winY + winH - 2);
    c.moveTo(wx + 2, winY + winH * 0.52);
    c.lineTo(wx + winW - 2, winY + winH * 0.52);
    c.strokeStyle = 'rgba(255,255,255,0.65)';
    c.lineWidth = 1.2;
    c.stroke();
  }

  // Subtle floor number badge on bottom-right
  if (opts.floorNumber) {
    c.fillStyle = style.trim;
    c.font = '700 10px "Quicksand", sans-serif';
    c.textAlign = 'right';
    c.fillText(`T${opts.floorNumber}`, hw - 6, hh - 4);
  }

  c.restore();
}

function drawParachuteMascot(c, pm, palette) {
  c.save();
  c.translate(pm.x, pm.y);
  const swing = Math.sin(pm.phase) * 0.16;
  c.rotate(swing);

  // Cute little RED parachute canopy
  c.beginPath();
  c.arc(0, -24, 24, Math.PI, 0, false);
  c.closePath();
  c.fillStyle = '#FF5C5C';
  c.fill();
  c.strokeStyle = '#C92A2A';
  c.lineWidth = 2;
  c.stroke();

  // White stripe on red parachute
  c.beginPath();
  c.moveTo(0, -48);
  c.quadraticCurveTo(-7, -36, -8, -24);
  c.lineTo(8, -24);
  c.quadraticCurveTo(7, -36, 0, -48);
  c.fillStyle = 'rgba(255,255,255,0.75)';
  c.fill();

  // Parachute strings
  c.beginPath();
  c.moveTo(-20, -24);
  c.lineTo(-7, -2);
  c.moveTo(20, -24);
  c.lineTo(7, -2);
  c.moveTo(0, -24);
  c.lineTo(0, -2);
  c.strokeStyle = '#6B7280';
  c.lineWidth = 1.3;
  c.stroke();

  // Theme mascot head
  if (palette.mascotType === 'frog') {
    // Frog on tiny lotus collar
    c.fillStyle = '#8CC665';
    c.beginPath();
    c.arc(0, 6, 13, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#3D6129';
    c.lineWidth = 1.8;
    c.stroke();
    // Eyes
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(-6, -4, 5, 0, Math.PI * 2);
    c.arc(6, -4, 5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#24351B';
    c.beginPath();
    c.arc(-6, -4, 2.2, 0, Math.PI * 2);
    c.arc(6, -4, 2.2, 0, Math.PI * 2);
    c.fill();
  } else if (palette.mascotType === 'kitty') {
    // Kitty Luna
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.arc(0, 6, 13, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#5A3A4A';
    c.lineWidth = 1.8;
    c.stroke();
    // Ears
    c.beginPath();
    c.moveTo(-11, -1); c.lineTo(-10, -11); c.lineTo(-3, -5);
    c.moveTo(11, -1); c.lineTo(10, -11); c.lineTo(3, -5);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.stroke();
    // Pink bow
    c.fillStyle = '#FF75B5';
    c.beginPath();
    c.arc(7, -6, 3.8, 0, Math.PI * 2);
    c.fill();
    // Eyes
    c.fillStyle = '#4C2E40';
    c.beginPath();
    c.arc(-4.5, 5, 1.8, 0, Math.PI * 2);
    c.arc(4.5, 5, 1.8, 0, Math.PI * 2);
    c.fill();
  } else {
    // Teacher BiBi Chick
    c.fillStyle = '#FFE869';
    c.beginPath();
    c.arc(0, 6, 13, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#4A3B1F';
    c.lineWidth = 1.8;
    c.stroke();
    // Eyes
    c.fillStyle = '#4A3B1F';
    c.beginPath();
    c.arc(-4.5, 4, 1.9, 0, Math.PI * 2);
    c.arc(4.5, 4, 1.9, 0, Math.PI * 2);
    c.fill();
    // Beak
    c.fillStyle = '#FF8A2B';
    c.beginPath();
    c.moveTo(-3, 7); c.lineTo(3, 7); c.lineTo(0, 11); c.closePath();
    c.fill();
  }

  c.restore();
}

function drawClouds(c, palette) {
  c.fillStyle = palette.cloud;
  const parallaxY = state.cameraY * 0.25;
  const clouds = [
    { x: viewW * 0.18, y: 120, s: 1.0 },
    { x: viewW * 0.78, y: 210, s: 0.85 },
    { x: viewW * 0.28, y: -40, s: 1.1 },
    { x: viewW * 0.74, y: -220, s: 0.9 },
    { x: viewW * 0.22, y: -420, s: 1.0 },
    { x: viewW * 0.8, y: -620, s: 0.95 }
  ];
  for (const cl of clouds) {
    const sy = cl.y - parallaxY;
    if (sy < -80 || sy > viewH + 80) continue;
    c.save();
    c.translate(cl.x, sy);
    c.scale(cl.s, cl.s);
    c.beginPath();
    c.arc(0, 0, 20, 0, Math.PI * 2);
    c.arc(18, -5, 16, 0, Math.PI * 2);
    c.arc(-18, -3, 15, 0, Math.PI * 2);
    c.arc(32, 2, 13, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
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

    // Dashed horizontal milestone line on right side
    c.save();
    c.setLineDash([6, 6]);
    c.strokeStyle = palette.flagLine;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(viewW * 0.44, worldY);
    c.lineTo(viewW - 10, worldY);
    c.stroke();
    c.restore();

    // Flag pill on right edge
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

  // 1. Sky gradient background (shifts subtly brighter/deeper as tower climbs)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(0.55, palette.skyMid);
  skyGrad.addColorStop(1, palette.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Clouds in parallax
  drawClouds(ctx, palette);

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

  // 2. Right-side dashed milestone record flags (Rio / Bối / Suri)
  drawRecordFlags(ctx, palette);

  // 3. Ground & foundation pad
  const groundGrad = ctx.createLinearGradient(0, state.groundY, 0, state.groundY + 140);
  groundGrad.addColorStop(0, palette.groundTop);
  groundGrad.addColorStop(1, palette.groundBot);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-40, state.groundY, viewW + 80, 260);

  // Foundation plinth under tower
  drawRoundedRect(ctx, state.baseX - BLOCK_W * 0.68, state.groundY - 6, BLOCK_W * 1.36, 14, 7);
  ctx.fillStyle = palette.crane;
  ctx.fill();

  // 4. Stacked Tower Blocks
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
        floorNumber: i + 1
      });
    }
  }

  // 5. Slipped debris blocks
  for (const db of state.debris) {
    ctx.save();
    ctx.globalAlpha = db.alpha;
    drawHouseBlock(ctx, db.x, db.y, db.angle, db.colorIdx, palette);
    ctx.restore();
  }

  // 6. Crane cable + hanging block (visible in QUIZ and SWING)
  if (state.phase === 'QUIZ' || state.phase === 'SWING') {
    const { pivotX, pivotY, bx, by } = getHangingBlockPos();

    // Crane overhead beam
    ctx.fillStyle = palette.crane;
    ctx.fillRect(pivotX - 24, pivotY - 22, 48, 12);
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 7, 0, Math.PI * 2);
    ctx.fill();

    // Rope line
    const hookX = pivotX + Math.sin(state.pendulumAngle) * ROPE_LEN;
    const hookY = pivotY + Math.cos(state.pendulumAngle) * ROPE_LEN;
    ctx.beginPath();
    ctx.moveTo(pivotX, pivotY);
    ctx.lineTo(hookX, hookY);
    ctx.strokeStyle = palette.rope;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Hook circle
    ctx.beginPath();
    ctx.arc(hookX, hookY, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = palette.crane;
    ctx.fill();

    // Hanging house block tilted by rope angle
    drawHouseBlock(ctx, bx, by, -state.pendulumAngle * 0.45, state.nextColorIdx, palette, {
      fireBorder: state.perfectCombo >= 3
    });
  }

  // 7. Actively dropping block
  if (state.droppingBlock) {
    const d = state.droppingBlock;
    drawHouseBlock(ctx, d.x, d.y, d.angle, d.colorIdx, palette, {
      fireBorder: state.perfectCombo >= 3
    });
  }

  // 8. Parachute mascot flyby
  if (state.parachuteMascot && state.parachuteMascot.active) {
    drawParachuteMascot(ctx, state.parachuteMascot, palette);
  }

  // 9. Particles
  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Floating feedback texts
  for (const ft of state.floatTexts) {
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(18 * ft.scale)}px "Baloo 2", "Quicksand", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(35, 31, 24, 0.72)';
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
  state.floatTexts = [];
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

  // Tap anywhere on canvas during Phase B to drop block
  if (canvas) {
    const onCanvasDrop = e => {
      if (state.phase !== 'SWING') return;
      e.preventDefault();
      releaseHangingBlock();
    };
    canvas.addEventListener('pointerdown', onCanvasDrop, { passive: false });
  }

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
