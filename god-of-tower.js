// ---- God of Tower Mini-Game (True Tower Bloxx Physics + Living Mascots + History) ----
// Pure HTML5 <canvas> + vanilla JS 60fps physics, zero external libraries.
import { speak, sfxOk, sfxErr, sfxPop, sfxComplete, ensureAudioCtx, unlockAudio } from './audio.js';
import { ICONS, drawCanvasCrown, drawCanvasSparkle, drawCanvasFlag } from './icons.js';

const RECORDS_STORAGE_KEY = 'lvup_god_of_tower_records_v1';
const HISTORY_STORAGE_KEY = 'lvup_god_of_tower_history_v1';
const CHICK_ENERGY_STORAGE_KEY = 'lvup_chick_energy_v1';
const PLAYS_PER_CHICK = 3;
const MAX_HISTORY_ITEMS = 15;

const DEFAULT_RECORDS = {
  bo: { name: 'Bo', floors: 6 },
  rio: { name: 'Rio', floors: 8 },
  bibi: { name: 'Bối', floors: 12 },
  luna: { name: 'Suri', floors: 15 }
};

// Theme palettes blended with vibrant high-contrast Tower Bloxx blocks
const THEME_PALETTES = {
  default: {
    citySky: ['#7EC850', '#B6E589', '#E9F8D4'],
    cloudSky: ['#4DA3E8', '#89C8F5', '#D6EEFF'],
    sunsetSky: ['#3D3B7A', '#C86D8A', '#F7B277'],
    spaceSky: ['#090F24', '#16244A', '#2B3E73'],
    groundTop: '#64A142',
    groundBot: '#46762C',
    treeColor: '#488230',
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
    sunsetSky: ['#3A3E7D', '#C9728C', '#FAD089'],
    spaceSky: ['#091029', '#172852', '#304982'],
    groundTop: '#FFE36E',
    groundBot: '#EAB938',
    treeColor: '#5DA646',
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
    cloudSky: ['#B685E0', '#E0B2EC', '#FCE4F0'],
    sunsetSky: ['#4B2E6B', '#D46C9B', '#FCC3A3'],
    spaceSky: ['#0E0B24', '#231A4A', '#472E69'],
    groundTop: '#7EDEC0',
    groundBot: '#4FC09C',
    treeColor: '#4BA886',
    citySilhouette: 'rgba(130, 64, 96, 0.18)',
    flagLine: 'rgba(255, 255, 255, 0.54)',
    mascotType: 'kitty',
    blocks: [
      { body: '#3699F6', shade: '#2176CC', topLip: '#FFF6FB', bottomEdge: '#18375E', frame: '#D99B43', glass: '#A4E4FF', glassSheen: '#E6F9FF' },
      { body: '#F071A8', shade: '#CC4E86', topLip: '#FFF8FC', bottomEdge: '#661F40', frame: '#E8B04B', glass: '#B4ECFF', glassSheen: '#EEF9FF' },
      { body: '#4AA8F7', shade: '#2983D4', topLip: '#FFFDF4', bottomEdge: '#193C66', frame: '#D9963D', glass: '#AEE8FF', glassSheen: '#EBF9FF' }
    ]
  },
  paimon: {
    citySky: ['#EE964B', '#F4D35E', '#EBEBD3'],
    cloudSky: ['#86C5FF', '#EBEBD3', '#F4D35E'],
    sunsetSky: ['#083D77', '#EE964B', '#F4D35E'],
    spaceSky: ['#06274D', '#083D77', '#265B96'],
    groundTop: '#F4D35E',
    groundBot: '#EE964B',
    treeColor: '#083D77',
    citySilhouette: 'rgba(8, 61, 119, 0.18)',
    flagLine: 'rgba(8, 61, 119, 0.45)',
    mascotType: 'paimon',
    blocks: [
      { body: '#4BA3FF', shade: '#083D77', topLip: '#EBEBD3', bottomEdge: '#083D77', frame: '#F4D35E', glass: '#EBEBD3', glassSheen: '#FFFFFF' },
      { body: '#083D77', shade: '#052A54', topLip: '#F4D35E', bottomEdge: '#041D3B', frame: '#EE964B', glass: '#86C5FF', glassSheen: '#E3F4FF' },
      { body: '#5FB4FF', shade: '#2464A8', topLip: '#EBEBD3', bottomEdge: '#083D77', frame: '#F4D35E', glass: '#EBEBD3', glassSheen: '#FFFFFF' }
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
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

function formatDateTime(date = new Date()) {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const mo = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${hh}:${mm} - ${dd}/${mo}/${yyyy}`;
}

function getActiveTheme() {
  const th = document.documentElement.getAttribute('data-theme');
  return THEME_PALETTES[th] ? th : 'bibi';
}

function getRecordKeyForTheme(theme) {
  if (theme === 'bibi') return 'bibi';
  if (theme === 'luna') return 'luna';
  if (theme === 'paimon') return 'rio';
  return 'bo';
}

export function loadTowerRecords() {
  const base = {
    bo: { ...DEFAULT_RECORDS.bo },
    rio: { ...DEFAULT_RECORDS.rio },
    bibi: { ...DEFAULT_RECORDS.bibi },
    luna: { ...DEFAULT_RECORDS.luna },
    floors: 0,
    score: 0,
    population: 0,
    achievedAt: ''
  };
  try {
    const raw = localStorage.getItem(RECORDS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const k of ['bo', 'rio', 'bibi', 'luna']) {
        if (parsed[k] && Number.isFinite(Number(parsed[k].floors))) {
          base[k].floors = Math.max(0, Math.floor(Number(parsed[k].floors)));
          if (parsed[k].name) base[k].name = String(parsed[k].name);
        }
      }
      if (Number.isFinite(Number(parsed.floors))) base.floors = Math.max(0, Math.floor(Number(parsed.floors)));
      if (Number.isFinite(Number(parsed.score))) base.score = Math.max(0, Math.floor(Number(parsed.score)));
      if (Number.isFinite(Number(parsed.population))) base.population = Math.max(0, Math.floor(Number(parsed.population)));
      if (parsed.achievedAt) base.achievedAt = String(parsed.achievedAt);
    }
  } catch (_) {}
  return base;
}

function saveTowerRecords(records) {
  try {
    const prev = loadTowerRecords();
    const merged = {
      ...prev,
      ...records,
      floors: Math.max(prev.floors || 0, Number(records?.floors) || 0),
      score: Math.max(prev.score || 0, Number(records?.score) || 0),
      population: Math.max(prev.population || 0, Number(records?.population) || 0),
      achievedAt: records?.achievedAt || prev.achievedAt || ''
    };
    localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(merged));
  } catch (_) {}
}

// Unified Single-Device Play History (lvup_god_of_tower_history_v1 — shared across all mascot themes)
function loadUnifiedHistory() {
  const fallback = { bestRecord: null, history: [] };
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    // Already unified shape
    if (Array.isArray(parsed.history)) {
      return {
        bestRecord: parsed.bestRecord && typeof parsed.bestRecord === 'object' ? parsed.bestRecord : null,
        history: parsed.history.slice(0, MAX_HISTORY_ITEMS)
      };
    }

    // Safe one-time merge from legacy per-profile keys (bo/rio/bibi/luna) so zero history is lost
    let mergedBest = null;
    const mergedHist = [];
    for (const k of ['bo', 'rio', 'bibi', 'luna']) {
      const slot = parsed[k];
      if (!slot || typeof slot !== 'object') continue;
      if (slot.bestRecord && (!mergedBest || (slot.bestRecord.floors || 0) > (mergedBest.floors || 0))) {
        mergedBest = slot.bestRecord;
      }
      if (Array.isArray(slot.history)) mergedHist.push(...slot.history);
    }
    return { bestRecord: mergedBest, history: mergedHist.slice(0, MAX_HISTORY_ITEMS) };
  } catch (_) {
    return fallback;
  }
}

function getProfileHistory() {
  return loadUnifiedHistory();
}

function recordGameRunToHistory(_recKey, run) {
  const prev = loadUnifiedHistory();
  const nowStr = formatDateTime(new Date());

  const item = {
    floors: run.floors,
    score: run.score,
    population: run.population,
    perfectCount: run.perfectCount,
    playedAt: nowStr
  };

  let bestRecord = prev.bestRecord;
  let isNewBest = false;
  if (!bestRecord || run.floors > bestRecord.floors || (run.floors === bestRecord.floors && run.score > (bestRecord.score || 0))) {
    bestRecord = {
      floors: run.floors,
      score: run.score,
      population: run.population,
      achievedAt: nowStr
    };
    isNewBest = run.floors > 0;
  }

  const nextHistory = [item, ...prev.history].slice(0, MAX_HISTORY_ITEMS);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ bestRecord, history: nextHistory }));
  } catch (_) {}

  // Sync unified best record into lvup_god_of_tower_records_v1 immediately
  if (bestRecord && bestRecord.floors > 0) {
    const recs = loadTowerRecords();
    recs.floors = Math.max(recs.floors || 0, bestRecord.floors);
    recs.score = Math.max(recs.score || 0, bestRecord.score || 0);
    recs.population = Math.max(recs.population || 0, bestRecord.population || 0);
    recs.achievedAt = bestRecord.achievedAt || recs.achievedAt || nowStr;
    saveTowerRecords(recs);
  }

  return { bestRecord, history: nextHistory, isNewBest };
}

// ---- Unified Single-Device Chick Energy System (lvup_chick_energy_v1 · 1 Chick = 3 Plays) ----
export function getChickEnergy() {
  try {
    const raw = localStorage.getItem(CHICK_ENERGY_STORAGE_KEY);
    if (!raw) {
      return { plays: PLAYS_PER_CHICK, chickPlaysLeft: PLAYS_PER_CHICK, chicks: 1, currentChickPlays: PLAYS_PER_CHICK };
    }
    const parsed = JSON.parse(raw);
    let plays = PLAYS_PER_CHICK;
    if (typeof parsed === 'number' && Number.isFinite(parsed)) {
      plays = Math.max(0, Math.floor(parsed));
    } else if (parsed && typeof parsed === 'object') {
      if (parsed.chickPlaysLeft !== undefined && Number.isFinite(Number(parsed.chickPlaysLeft))) {
        plays = Math.max(0, Math.floor(Number(parsed.chickPlaysLeft)));
      } else {
        // Safe merge from legacy per-profile keys (never reset to 0)
        const vals = ['bo', 'rio', 'bibi', 'luna']
          .map(k => Number(parsed[k]))
          .filter(v => Number.isFinite(v) && v >= 0);
        plays = vals.length ? Math.max(...vals) : PLAYS_PER_CHICK;
      }
    }
    const chicks = Math.ceil(plays / PLAYS_PER_CHICK);
    const currentChickPlays = plays === 0 ? 0 : (((plays - 1) % PLAYS_PER_CHICK) + 1);
    return { plays, chickPlaysLeft: plays, chicks, currentChickPlays };
  } catch (_) {
    return { plays: PLAYS_PER_CHICK, chickPlaysLeft: PLAYS_PER_CHICK, chicks: 1, currentChickPlays: PLAYS_PER_CHICK };
  }
}

function saveChickPlaysLeft(plays) {
  const safe = Math.max(0, Math.floor(Number(plays) || 0));
  try {
    localStorage.setItem(CHICK_ENERGY_STORAGE_KEY, JSON.stringify({ chickPlaysLeft: safe }));
  } catch (_) {}
  return getChickEnergy();
}

export function addChickEnergy(_recKey = null, chicksCount = 1) {
  const cur = getChickEnergy().plays;
  return saveChickPlaysLeft(cur + Math.max(1, Math.floor(chicksCount)) * PLAYS_PER_CHICK);
}

function consumeChickPlay() {
  const cur = getChickEnergy().plays;
  if (cur <= 0) return false;
  saveChickPlaysLeft(cur - 1);
  return true;
}

export function formatChickBadgeText() {
  const { plays, chicks, currentChickPlays } = getChickEnergy();
  if (plays <= 0) return '0/3';
  return chicks > 1 ? `${currentChickPlays}/3 (+${chicks - 1})` : `${currentChickPlays}/3`;
}

export function formatChickBadgeHtml() {
  return `<span class="inline-flex items-center gap-1">${ICONS.chick(15)}<span>${formatChickBadgeText()}</span></span>`;
}

// ---- Altitude-Scaled Pure WebAudio Weather Ambience (Rain, Wind, Thunder) ----
let weatherNodes = null;
let weatherNoiseBuffer = null;
let thunderCooldown = 14;

function getWeatherNoiseBuffer(ctx) {
  if (weatherNoiseBuffer && weatherNoiseBuffer.sampleRate === ctx.sampleRate) return weatherNoiseBuffer;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Soft pink-ish noise (lightweight 3-pole approximation) for natural gentle rain/wind
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = clamp((b0 + b1 + b2 + white * 0.14) * 0.55, -1, 1);
  }
  weatherNoiseBuffer = buf;
  return buf;
}

function startWeatherAmbience() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  if (weatherNodes && weatherNodes.ctx === ctx) return;
  stopWeatherAmbience(true);
  try {
    const now = ctx.currentTime;
    const noiseBuf = getWeatherNoiseBuffer(ctx);

    // Master weather bus (strictly capped <= 0.32 so drop/combo SFX stay crisp)
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(1.0, now + 0.5);
    masterGain.connect(ctx.destination);

    // 1. Rain Layer: Bandpass-filtered soft noise
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(1250, now);
    rainFilter.Q.setValueAtTime(0.75, now);
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0.02, now);
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);

    // 2. Wind Layer: Resonant bandpass swept slowly by a 0.18Hz LFO
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(340, now);
    windFilter.Q.setValueAtTime(3.0, now);
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.18, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(135, now);
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.015, now);
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);

    rainSrc.start(now);
    windSrc.start(now);
    lfo.start(now);

    thunderCooldown = 12 + Math.random() * 6;
    weatherNodes = { ctx, masterGain, rainSrc, rainFilter, rainGain, windSrc, windFilter, windGain, lfo, lfoGain };
  } catch (_) {
    weatherNodes = null;
  }
}

function stopWeatherAmbience(immediate = false) {
  if (!weatherNodes) return;
  const n = weatherNodes;
  weatherNodes = null;
  try {
    const now = n.ctx.currentTime;
    const fadeSec = immediate ? 0.04 : 0.35;
    n.masterGain.gain.cancelScheduledValues(now);
    n.masterGain.gain.setValueAtTime(Math.max(0.0001, n.masterGain.gain.value || 0.001), now);
    n.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
    setTimeout(() => {
      try { n.rainSrc.stop(); } catch (_) {}
      try { n.windSrc.stop(); } catch (_) {}
      try { n.lfo.stop(); } catch (_) {}
      try { n.masterGain.disconnect(); } catch (_) {}
    }, Math.round((fadeSec + 0.08) * 1000));
  } catch (_) {}
}

function triggerWeatherThunder(intensity = 0.6) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 1.9 + Math.random() * 1.0;
    const src = ctx.createBufferSource();
    src.buffer = getWeatherNoiseBuffer(ctx);
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210 + intensity * 70, now);
    lp.frequency.exponentialRampToValueAtTime(58, now + dur);

    const g = ctx.createGain();
    const peak = Math.min(0.24, (0.11 + intensity * 0.13) * getGotSpeechDuck());
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.14);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, now + dur * 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    src.onended = () => {
      try { src.disconnect(); } catch (_) {}
      try { lp.disconnect(); } catch (_) {}
      try { g.disconnect(); } catch (_) {}
    };
    src.start(now);
    src.stop(now + dur + 0.08);

    // Subtle non-glaring sky lightning pulse
    state.lightningFlash = Math.min(0.24, 0.12 + intensity * 0.11);
  } catch (_) {}
}

function updateWeatherAmbience(dt) {
  const isPlaying = isOpen && state.phase !== 'LOBBY' && state.phase !== 'GAMEOVER';
  const ctx = isPlaying ? ensureAudioCtx() : null;
  if (!ctx) {
    if (weatherNodes) stopWeatherAmbience(false);
    return;
  }
  if (!weatherNodes) return;

  const fl = state.floor || 0;
  let targetRain = 0.025;
  let targetWind = 0.018;
  let windCenter = 310;

  if (fl <= 4) {
    const t = fl / 4;
    targetRain = lerp(0.02, 0.048, t);
    targetWind = lerp(0.015, 0.038, t);
    windCenter = lerp(280, 340, t);
  } else if (fl <= 12) {
    const t = (fl - 5) / 7;
    targetRain = lerp(0.08, 0.16, t);
    targetWind = lerp(0.055, 0.11, t);
    windCenter = lerp(350, 460, t);
  } else {
    const t = clamp((fl - 13) / 14, 0, 1);
    targetRain = lerp(0.17, 0.21, t);
    targetWind = lerp(0.11, 0.11, t); // Rain + Wind combined stays <= 0.32
    windCenter = lerp(470, 580, t);
  }

  const duck = getGotSpeechDuck();
  const now = ctx.currentTime;
  try {
    weatherNodes.rainGain.gain.setTargetAtTime(targetRain * duck, now, 0.35);
    weatherNodes.windGain.gain.setTargetAtTime(targetWind * duck, now, 0.35);
    weatherNodes.windFilter.frequency.setTargetAtTime(windCenter, now, 0.5);
  } catch (_) {}

  // Occasional altitude-scaled thunder (floors 5+: distant; floors 13+: deeper & more frequent)
  if (fl >= 5) {
    thunderCooldown -= dt;
    if (thunderCooldown <= 0) {
      const intensity = fl >= 13 ? clamp(0.65 + (fl - 13) * 0.03, 0.65, 1) : 0.38;
      triggerWeatherThunder(intensity);
      thunderCooldown = fl >= 13 ? (8.5 + Math.random() * 6.5) : (14 + Math.random() * 9);
    }
  }
}

// ---- Gentle Cute WebAudio Synthesis SFX (Lowpass + Speech-Ducking, gain <= 0.18) ----
function getGotSpeechDuck() {
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.speaking) return 0.4;
  } catch (_) {}
  return 1.0;
}

function playTowerTone({ freq = 480, endFreq = null, dur = 0.13, peak = 0.12, type = 'sine', offset = 0, lpf = 1750 }) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const safePeak = Math.min(0.18, peak) * getGotSpeechDuck();
    const now = ctx.currentTime + offset;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lpf, now);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type === 'triangle' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(45, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(safePeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try { osc.disconnect(); } catch (_) {}
      try { filter.disconnect(); } catch (_) {}
      try { gain.disconnect(); } catch (_) {}
    };
    osc.start(now);
    osc.stop(now + dur + 0.02);
  } catch (_) {}
}

// Ultra-soft airy "phụt" when cutting cables — reuses cached noise buffer (zero allocation on tap!)
function sfxDropCut() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.11;
    const src = ctx.createBufferSource();
    src.buffer = getWeatherNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + dur);
    filter.Q.setValueAtTime(1.2, now);
    const gain = ctx.createGain();
    const peak = 0.08 * getGotSpeechDuck();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.onended = () => {
      try { src.disconnect(); } catch (_) {}
      try { filter.disconnect(); } catch (_) {}
      try { gain.disconnect(); } catch (_) {}
    };
    src.start(now, 0, dur + 0.02);
  } catch (_) {}
  playTowerTone({ freq: 410, endFreq: 210, dur: 0.09, peak: 0.06, type: 'sine', lpf: 1200 });
}

// Warm wooden "cộp!" on landing
function sfxLandSoft() {
  playTowerTone({ freq: 150, endFreq: 62, dur: 0.12, peak: 0.16, type: 'sine', lpf: 560 });
  playTowerTone({ freq: 230, endFreq: 110, dur: 0.065, peak: 0.09, type: 'triangle', lpf: 780 });
}

// Warm 2-note kalimba dyad on True/False correct
function sfxQuizOk() {
  playTowerTone({ freq: 440, dur: 0.1, peak: 0.105, type: 'sine', offset: 0, lpf: 1500 });
  playTowerTone({ freq: 659.25, dur: 0.13, peak: 0.115, type: 'sine', offset: 0.05, lpf: 1600 });
}

// Gentle soft bell "ting!" ascending with combo, capped at 987.77Hz (never shrill)
function sfxPerfect(combo) {
  const scale = [0, 2, 4, 7, 9, 12];
  const semis = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
  const baseFreq = Math.min(987.77, 493.88 * Math.pow(2, semis / 12));
  playTowerTone({ freq: baseFreq, dur: 0.2, peak: 0.125, type: 'sine', offset: 0, lpf: 1850 });
  playTowerTone({ freq: Math.min(1318.5, baseFreq * 1.5), dur: 0.22, peak: 0.075, type: 'sine', offset: 0.04, lpf: 1900 });
  playTowerTone({ freq: 145, endFreq: 65, dur: 0.09, peak: 0.12, type: 'sine', offset: 0, lpf: 520 });
}

// Cute soft low "bụp" on miss (no harsh buzzer)
function sfxSlipFall() {
  playTowerTone({ freq: 210, endFreq: 135, dur: 0.16, peak: 0.115, type: 'sine', lpf: 520 });
  playTowerTone({ freq: 145, endFreq: 105, dur: 0.15, peak: 0.095, type: 'triangle', offset: 0.06, lpf: 440 });
}

function sfxCollapse() {
  playTowerTone({ freq: 190, endFreq: 78, dur: 0.28, peak: 0.13, type: 'triangle', offset: 0, lpf: 540 });
  playTowerTone({ freq: 140, endFreq: 64, dur: 0.32, peak: 0.11, type: 'sine', offset: 0.12, lpf: 460 });
}

// Soft 4-note music-box celebration for milestones & record breaks
function sfxMilestone() {
  [440, 554.37, 659.25, 880].forEach((f, idx) => {
    playTowerTone({ freq: f, dur: 0.2, peak: 0.11, type: 'sine', offset: idx * 0.065, lpf: 1850 });
  });
}

// Delicate cute "chíp chíp!" double chirp
export function sfxChirp() {
  playTowerTone({ freq: 920, endFreq: 1280, dur: 0.06, peak: 0.095, type: 'sine', offset: 0, lpf: 2100 });
  playTowerTone({ freq: 1020, endFreq: 1360, dur: 0.07, peak: 0.095, type: 'sine', offset: 0.085, lpf: 2100 });
}

// Disabled navigator.vibrate on landing to avoid main-thread stalls on mobile devices
function pulseHaptic() {}

// ---- Main Game Controller ----
let hooks = {
  getVocab: () => [],
  getStudentName: () => 'Bối',
  awardXp: () => {},
  onExit: () => {},
  onGoStudy: () => {},
  showToast: () => {}
};

const BLOCK_W = 108;
const BLOCK_H = 58;
const GRAVITY = 1660;
const ROPE_LEN = 96;
const PERFECT_TOLERANCE = 10;
const MAX_LAND_DIFF = 45;
const MAX_LIVES = 3;
const COLLAPSE_ANGLE_RAD = 0.27;
const HIT_STOP_DURATION = 0.05; // 50ms crunchy impact freeze

let isOpen = false;
let rafId = null;
let lastTs = 0;
const activeTimers = new Set();

function scheduleGotTimer(fn, ms) {
  const id = setTimeout(() => {
    activeTimers.delete(id);
    fn();
  }, ms);
  activeTimers.add(id);
  return id;
}

function clearAllGotTimers() {
  for (const id of activeTimers) clearTimeout(id);
  activeTimers.clear();
}

let canvas = null;
let ctx = null;
let viewW = 390;
let viewH = 720;
let dpr = 1;

let rainDrops = [];
let bgStars = [];
let cityBuildings = [];
let groundTrees = [];

let state = {
  phase: 'LOBBY', // 'LOBBY' | 'QUIZ' | 'SWING' | 'DROPPING' | 'COLLAPSING' | 'GAMEOVER'
  lives: MAX_LIVES,
  floor: 0,
  score: 0,
  population: 0,
  perfectCount: 0,
  xpEarned: 0,
  perfectCombo: 0,
  swayRescueFactor: 1.0, // drops to 0.38 on Perfect, slowly recovers so clutch Perfect steadies tower
  hitStopTimer: 0,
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
  blocks: [],
  cumulativeOffset: 0,
  swayPhase: 0,
  swayAmp: 0.006,
  swayAngle: 0,
  collapseDir: 1,
  collapseTimer: 0,

  // True Pendulum Arc
  pendulumTime: 0,
  pendulumAngle: 0,
  pendulumAngVel: 0,
  pendulumSpeed: 2.05,
  pendulumMaxAngle: 0.46,
  nextColorIdx: 0,

  // Falling blocks & living FX
  droppingBlock: null,
  debris: [],
  particles: [],
  seamFlashes: [],
  floatTexts: [],
  parachuteMascot: null,
  gliders: [], // soulful mini-mascots parachuting into floor windows
  fallingResidents: [], // startled mini-characters slipping out when drop is dangerously off-center
  feverEmbers: [], // rising golden sparkles during Perfect x3+ Fever streak
  passedRivals: new Set(),
  mascotMoodTimer: 0,
  mascotMood: 'idle', // 'idle' | 'cheer' | 'sweat' | 'record'
  lightningFlash: 0,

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
    lobbyWrap: document.getElementById('got-lobby-wrap'),
    lobbyBest: document.getElementById('got-lobby-best'),
    lobbyEnergy: document.getElementById('got-lobby-energy'),
    lobbyNoChick: document.getElementById('got-lobby-no-chick'),
    btnGoStudy: document.getElementById('got-btn-go-study'),
    lobbyHistoryBtn: document.getElementById('got-btn-lobby-history'),
    lobbyHistoryList: document.getElementById('got-lobby-history-list'),
    btnStart: document.getElementById('got-btn-start'),
    gameoverWrap: document.getElementById('got-gameover-wrap'),
    goBestBanner: document.getElementById('got-go-best-banner'),
    goFloors: document.getElementById('got-go-floors'),
    goPop: document.getElementById('got-go-pop'),
    goXp: document.getElementById('got-go-xp'),
    goNewRecord: document.getElementById('got-go-new-record'),
    goSubtitle: document.getElementById('got-go-subtitle'),
    goHistoryBtn: document.getElementById('got-btn-go-history'),
    goHistoryList: document.getElementById('got-go-history-list'),
    btnReplay: document.getElementById('got-btn-replay'),
    btnHome: document.getElementById('got-btn-home'),
    btnClose: document.getElementById('got-btn-close')
  };
  canvas = dom.canvas;
  ctx = canvas
    ? (canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d'))
    : null;
}

function renderBestAndHistoryUI(bestEl, listEl) {
  const { bestRecord, history } = getProfileHistory();
  const recs = loadTowerRecords();
  const bestFloors = Math.max(bestRecord?.floors || 0, recs.floors || 0);

  if (bestEl) {
    bestEl.innerHTML = `<span class="inline-flex items-center justify-center gap-1.5">${ICONS.trophy(16)}<span>Best: <strong>${bestFloors} floors</strong></span></span><span class="bilingual-sub">Kỷ lục</span>`;
  }

  if (listEl) {
    if (!history.length) {
      listEl.innerHTML = `<div class="got-history-item"><span class="got-history-meta">Chưa có lượt chơi nào.</span></div>`;
      return;
    }
    const maxFloors = Math.max(...history.map(h => h.floors));
    listEl.innerHTML = history.map(h => {
      const isCrown = h.floors === maxFloors && h.floors > 0;
      const safeDate = String(h.playedAt || '').replace(/•/g, '-');
      return `
        <div class="got-history-item ${isCrown ? 'is-best' : ''}">
          <div>
            <div class="inline-flex items-center gap-1.5 flex-wrap">${isCrown ? ICONS.crown(14) : ''}<span>${h.floors} floors</span>${ICONS.dot(4)}<span>${h.score} pts</span>${ICONS.dot(4)}${ICONS.people(14)}<span>${h.population || 0}</span></div>
            <div class="got-history-meta">${safeDate}</div>
          </div>
          <div class="got-history-meta inline-flex items-center gap-1">${ICONS.sparkle(13)}<span>${h.perfectCount || 0}</span></div>
        </div>
      `;
    }).join('');
  }
}

function isCompactMobileView() {
  return viewW <= 768 || Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

function initAmbientEnvironment() {
  const mobile = isCompactMobileView();
  const rainCount = mobile ? 22 : 38;
  const starCount = mobile ? 28 : 48;

  rainDrops = [];
  for (let i = 0; i < rainCount; i++) {
    rainDrops.push({
      x: Math.random() * viewW,
      y: Math.random() * viewH,
      len: 14 + Math.random() * 18,
      speed: 350 + Math.random() * 210,
      alpha: 0.2 + Math.random() * 0.3
    });
  }

  bgStars = [];
  for (let i = 0; i < starCount; i++) {
    bgStars.push({
      x: Math.random() * viewW,
      y: Math.random() * viewH * 0.86,
      r: 0.9 + Math.random() * 2,
      phase: Math.random() * Math.PI * 2
    });
  }

  cityBuildings = [];
  let cx = -10;
  while (cx < viewW + 40) {
    const bw = 28 + Math.random() * 34;
    const bh = 42 + Math.random() * 88;
    cityBuildings.push({ x: cx, w: bw, h: bh });
    cx += bw + 4 + Math.random() * 10;
  }

  groundTrees = [];
  const treeXs = [26, 68, viewW - 72, viewW - 28];
  for (const tx of treeXs) {
    groundTrees.push({ x: tx, r: 15 + Math.random() * 7 });
  }
}

let skyGradCache = { key: '', grad: null };
let groundGradCache = { key: '', grad: null };
let feverGradCache = { key: '', grad: null };
let hudCache = { floor: -1, pop: -1, combo: -1, lives: -1 };

function invalidateGradientCaches() {
  skyGradCache.key = '';
  groundGradCache.key = '';
  feverGradCache.key = '';
}

function resizeCanvas() {
  if (!canvas || !dom.overlay) return;
  const rect = canvas.getBoundingClientRect();
  viewW = Math.max(300, Math.round(rect.width || window.innerWidth));
  viewH = Math.max(460, Math.round(rect.height || window.innerHeight));
  // Cap DPR at 1.15 on mobile/touch devices to slash GPU fill-rate by 65-85% on iOS Safari
  dpr = isCompactMobileView() ? Math.min(window.devicePixelRatio || 1, 1.15) : Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  state.baseX = viewW * 0.5;
  state.groundY = viewH - Math.max(88, viewH * 0.14);
  invalidateGradientCaches();
  initAmbientEnvironment();
  updateTargetCameraY();
}

function updateTargetCameraY() {
  if (state.blocks.length <= 2) {
    state.targetCameraY = 0;
    return;
  }
  const desiredTopScreenY = viewH * 0.72;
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
  if (dom.floorVal && hudCache.floor !== state.floor) {
    hudCache.floor = state.floor;
    dom.floorVal.textContent = String(state.floor);
  }
  if (dom.scoreVal && hudCache.pop !== state.population) {
    hudCache.pop = state.population;
    dom.scoreVal.textContent = String(state.population);
  }

  if (dom.comboBadge && hudCache.combo !== state.perfectCombo) {
    hudCache.combo = state.perfectCombo;
    if (state.perfectCombo >= 2) {
      dom.comboBadge.classList.remove('hidden');
      dom.comboBadge.innerHTML = state.perfectCombo >= 3
        ? `<span class="inline-flex items-center gap-1">${ICONS.flame(15)}<span>Perfect! x${state.perfectCombo}</span></span>`
        : `<span class="inline-flex items-center gap-1">${ICONS.sparkle(14)}<span>Perfect! x${state.perfectCombo}</span></span>`;
      dom.comboBadge.classList.toggle('is-fire', state.perfectCombo >= 3);
    } else {
      dom.comboBadge.classList.add('hidden');
      dom.comboBadge.classList.remove('is-fire');
    }
  }

  if (dom.livesBar && hudCache.lives !== state.lives) {
    hudCache.lives = state.lives;
    const hearts = dom.livesBar.querySelectorAll('.got-life-pip');
    hearts.forEach((pip, idx) => {
      pip.classList.toggle('is-lost', idx >= state.lives);
    });
  }
}

function spawnParticles(x, y, color, count = 14, speed = 165) {
  const mobile = isCompactMobileView();
  const maxParticles = mobile ? 20 : 60;
  const actualCount = mobile ? Math.max(4, Math.min(8, Math.round(count * 0.55))) : count;
  for (let i = 0; i < actualCount; i++) {
    if (state.particles.length >= maxParticles) break;
    const ang = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.5;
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

function spawnMilestoneFireworks(cx, cy) {
  const colors = ['#FFE066', '#FF6B9D', '#66E3FF', '#A9E6B8', '#FFFFFF'];
  for (let b = 0; b < 3; b++) {
    const bx = cx + (b - 1) * 78;
    const by = cy - 40 - b * 24;
    const col = colors[b % colors.length];
    spawnParticles(bx, by, col, 18, 220);
  }
}

function spawnSeamFlash(x, y, width = BLOCK_W) {
  state.seamFlashes.push({ x, y, width, life: 0.36, maxLife: 0.36 });
}

function spawnFloatText(text, x, y, color = '#FFF3B0', scale = 1) {
  state.floatTexts.push({
    text,
    x,
    y,
    vy: -108,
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

// Spawn soulful theme-matched mini-mascots parachuting from both sides into the landed floor
function spawnMascotResidents(targetX, targetY, count = 2) {
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0 ? Math.random() < 0.7 : Math.random() < 0.3;
    const startX = fromLeft ? -18 - i * 18 : viewW + 18 + i * 18;
    const startY = targetY - 110 - Math.random() * 65;
    state.gliders.push({
      x: startX,
      y: startY,
      targetX: targetX + (Math.random() - 0.5) * (BLOCK_W * 0.55),
      targetY: targetY + (Math.random() - 0.5) * 10,
      phase: Math.random() * Math.PI * 2,
      speed: 2.1 + Math.random() * 0.9,
      alpha: 1
    });
  }
}

// Funny consequence when landing dangerously off-center: 1-2 startled mini characters slip out of window
function spawnStartledWindowSlip(x, y, side = 1, count = 2) {
  const shirts = ['#E5484D', '#2F9E44'];
  for (let i = 0; i < count; i++) {
    state.fallingResidents.push({
      x: x + side * (22 + i * 12),
      y: y + (Math.random() - 0.5) * 10,
      vx: side * (55 + Math.random() * 55),
      vy: -120 - Math.random() * 50,
      angle: 0,
      vAngle: side * (5 + Math.random() * 4),
      shirt: shirts[i % shirts.length],
      life: 1.3
    });
  }
}

// ---- Phase A: Zero-Friction Quick Quiz ----
function generateQuizQuestion() {
  const list = hooks.getVocab();
  if (!Array.isArray(list) || list.length === 0) return null;

  const picked = list[Math.floor(Math.random() * list.length)];
  const trueMeaning = String(picked.meaning || 'Chưa có nghĩa').trim();

  let isTrue = Math.random() < 0.5;
  let shownMeaning = trueMeaning;

  const trueNorm = trueMeaning.toLowerCase().replace(/\s+/g, ' ');
  const otherMeanings = list
    .filter(v => {
      if (v === picked) return false;
      const m = String(v.meaning || '').trim();
      if (!m || m.includes('...') || m.includes('…')) return false;
      const mn = m.toLowerCase().replace(/\s+/g, ' ');
      if (mn === trueNorm || mn === 'chưa có nghĩa') return false;
      if (mn.length >= 3 && trueNorm.length >= 3 && (mn.includes(trueNorm) || trueNorm.includes(mn))) return false;
      return true;
    })
    .map(v => String(v.meaning).trim());

  if (!isTrue && otherMeanings.length > 0) {
    shownMeaning = otherMeanings[Math.floor(Math.random() * otherMeanings.length)];
  } else if (!isTrue) {
    // Only 1 distinct word in vocab: show True meaning instead of inventing fake decoys
    isTrue = true;
    shownMeaning = trueMeaning;
  }

  return { wordObj: picked, shownMeaning, isTrue };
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
  if (dom.lobbyWrap) dom.lobbyWrap.classList.add('hidden');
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
    // Zero-friction: snappy 2-note dyad & immediately jump into swinging drop!
    sfxQuizOk();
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
    hudCache = { floor: -1, pop: -1, combo: -1, lives: -1 };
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
    }, 460);
  }
}

// ---- Phase B: True Pendulum Arc & Drop ----
function enterSwingPhase() {
  state.phase = 'SWING';
  state.pendulumSpeed = clamp(2.05 + state.floor * 0.085, 2.05, 4.35);
  state.pendulumMaxAngle = clamp(0.46 + state.floor * 0.015, 0.46, 0.74);
  if (dom.dropHint) dom.dropHint.classList.remove('hidden');
}

function releaseHangingBlock() {
  if (state.phase !== 'SWING') return;
  // AudioContext is already unlocked on Play; avoid synchronous unlock overhead on drop tap
  sfxDropCut();

  const { bx, by, cableLen } = getHangingBlockPos();
  // True pendulum horizontal velocity component: slowest at edges, fastest at center
  const damping = 0.4;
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

  const heightFactor = Math.max(0, n - 1) * 0.0058;
  const offsetFactor = Math.abs(comOffset) * 0.0024;
  const targetAmp = (heightFactor + offsetFactor) * state.swayRescueFactor;

  state.swayAmp = clamp(targetAmp, 0.004, 0.34);

  if (n >= 3 && (Math.abs(comOffset) > 49 || state.swayAmp >= COLLAPSE_ANGLE_RAD)) {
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
    const side = drop.x >= prevX ? 1 : -1;
    state.debris.push({
      x: drop.x,
      y: drop.y,
      vx: side * 145,
      vy: -90,
      angle: drop.angle,
      vAngle: side * 5.2,
      colorIdx: drop.colorIdx,
      alpha: 1
    });
    state.droppingBlock = null;

    sfxSlipFall();
    triggerShake(7, 0.12);
    spawnParticles(drop.x, drop.y + BLOCK_H * 0.4, '#FF6B6B', 10, 175);
    spawnFloatText('MISS!', drop.x, drop.y - 18, '#FF6B6B', 1.05);
    spawnParachuteMascot();

    state.perfectCombo = 0;
    state.lives = Math.max(0, state.lives - 1);
    updateHud();

    if (state.lives <= 0) {
      setTimeout(() => { if (isOpen) endGame('lives'); }, 650);
    } else {
      state.nextColorIdx = (state.nextColorIdx + 1) % 3;
      setTimeout(() => {
        if (isOpen && state.phase !== 'GAMEOVER' && state.phase !== 'COLLAPSING') enterQuizPhase();
      }, 540);
    }
    return;
  }

  // Trigger 50ms Hit-Stop for crunchy "cộp!" weight feel!
  state.hitStopTimer = HIT_STOP_DURATION;

  const isFirstBlock = state.blocks.length === 0;
  const isPerfect = isFirstBlock ? diff < 22 : diff < PERFECT_TOLERANCE;
  const isNearMiss = !isFirstBlock && !isPerfect && diff >= 26;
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
    state.perfectCount += 1;
    // "Sway Rescue": immediately slash tower sway by 60%!
    state.swayRescueFactor = clamp(state.swayRescueFactor * 0.4, 0.25, 0.42);
    state.swayAngle *= 0.45;
  } else {
    state.perfectCombo = 0;
    // Off-center drop restores wobble intensity
    state.swayRescueFactor = Math.min(1.0, state.swayRescueFactor + 0.35);
  }

  const nextFloorNum = state.blocks.length + 1;
  const isMilestone = nextFloorNum % 10 === 0;

  const resident = Math.random() < 0.72 ? {
    windowIdx: Math.floor(Math.random() * 3),
    shirt: Math.random() < 0.5 ? '#E5484D' : '#2F9E44',
    phase: Math.random() * Math.PI * 2
  } : null;

  const yIndex = state.blocks.length;
  state.blocks.push({
    relX: placedRelX,
    yIndex,
    colorIdx: drop.colorIdx,
    squash: 0.25,
    squashVel: 0,
    glow: isPerfect ? 1.0 : 0,
    perfect: isPerfect,
    fireBorder: isPerfect && state.perfectCombo >= 3,
    isMilestone,
    resident,
    falling: false
  });
  state.droppingBlock = null;

  state.floor = nextFloorNum;
  const basePoints = isPerfect ? 20 : 10;
  const multiplier = wasFireBoost ? 2 : 1;
  const gainedScore = basePoints * multiplier;
  state.score += gainedScore;

  // Population growth: Perfect attracts more mini-mascots (3-5) vs normal (1-2)
  const newResidents = isPerfect ? Math.min(6, 2 + state.perfectCombo) : (isNearMiss ? 1 : 2);
  state.population += newResidents;
  state.xpEarned += isPerfect ? (wasFireBoost ? 8 : 5) : 3;

  // Update live milestone flags record & celebrate rival overtakes (Rio / Bối / Suri)
  const theme = getActiveTheme();
  const recKey = getRecordKeyForTheme(theme);
  if (state.records) {
    for (const key of ['rio', 'bibi', 'luna']) {
      if (key === recKey) continue;
      const rival = state.records[key];
      if (!rival || !rival.floors) continue;
      if (state.floor === rival.floors) {
        spawnFloatText(`Còn 1 tầng vượt ${rival.name}!`, state.baseX, topWorld.y - 54, '#FFD8A8', 1.02);
      } else if (state.floor === rival.floors + 1 && !state.passedRivals.has(key)) {
        state.passedRivals.add(key);
        sfxMilestone();
        pulseHaptic([16, 22, 24]);
        spawnMilestoneFireworks(state.baseX, topWorld.y - 36);
        spawnFloatText(`VƯỢT ${rival.name.toUpperCase()} RỒI!`, state.baseX, topWorld.y - 82, '#FFE066', 1.22);
      }
    }
    if (state.records && state.floor > (state.records.floors || 0)) {
      state.records.floors = state.floor;
      state.records.score = Math.max(state.records.score || 0, state.score);
      state.records.population = Math.max(state.records.population || 0, state.population);
      state.records.achievedAt = formatDateTime(new Date());
      if (state.records[recKey] && state.floor > state.records[recKey].floors) {
        state.records[recKey].floors = state.floor;
      }
      state.newRecordAchieved = true;
      // Defer localStorage write off the landing frame to prevent synchronous I/O stutter
      const recSnapshot = state.records;
      setTimeout(() => { saveTowerRecords(recSnapshot); }, 90);
      sfxMilestone();
      spawnMilestoneFireworks(state.baseX, topWorld.y - 42);
      spawnFloatText('KỶ LỤC MỚI!', state.baseX, topWorld.y - 76, '#FFE066', 1.15);
    }
  }

  const landPos = getTowerBlockWorldPos(placedRelX, yIndex);
  const seamY = landPos.y + BLOCK_H * 0.5;

  // Soulful mascots parachuting into the newly placed floor!
  spawnMascotResidents(landPos.x, landPos.y, Math.min(5, newResidents));

  // Funny startled slip if dangerously off-center
  if (isNearMiss) {
    const slipSide = drop.x >= prevX ? 1 : -1;
    spawnStartledWindowSlip(landPos.x, landPos.y + BLOCK_H * 0.3, slipSide, 2);
    spawnFloatText('SUÝT RƠI!', landPos.x, landPos.y - 24, '#FFD8A8', 0.98);
  }

  if (isPerfect) {
    sfxPerfect(state.perfectCombo);
    triggerShake(5.2, 0.095);
    state.mascotMood = state.newRecordAchieved ? 'record' : 'cheer';
    state.mascotMoodTimer = 1.6;
    spawnSeamFlash(landPos.x, seamY, BLOCK_W + 16);
    // Lightweight 12-particle burst (4 left + 4 right + 4 center) for instant 60fps landing
    spawnParticles(landPos.x - BLOCK_W * 0.45, seamY, '#FFF3B0', 4, 190);
    spawnParticles(landPos.x + BLOCK_W * 0.45, seamY, '#FFF3B0', 4, 190);
    spawnParticles(landPos.x, seamY, '#FFFFFF', 4, 150);
    const label = state.perfectCombo >= 2 ? `x${state.perfectCombo} PERFECT!` : '+1 PERFECT!';
    spawnFloatText(label, landPos.x, landPos.y - 28, '#FFF3B0', 1.18);
  } else {
    sfxLandSoft();
    triggerShake(4, 0.085);
    if (isNearMiss) {
      state.mascotMood = 'sweat';
      state.mascotMoodTimer = 1.5;
    }
    // Lightweight 8-particle dust puff (4 left + 4 right)
    spawnParticles(landPos.x - BLOCK_W * 0.42, seamY, 'rgba(255,255,255,0.85)', 4, 95);
    spawnParticles(landPos.x + BLOCK_W * 0.42, seamY, 'rgba(255,255,255,0.85)', 4, 95);
    if (!isNearMiss) {
      spawnFloatText(`+${newResidents}`, landPos.x, landPos.y - 22, '#FFFFFF', 0.98);
    }
  }

  // Every 10 / 20 / 30 floors: milestone spire + fireworks celebration while continuing!
  if (isMilestone) {
    sfxMilestone();
    spawnMilestoneFireworks(landPos.x, landPos.y - 30);
    spawnFloatText(`MỐC ${state.floor} TẦNG!`, state.baseX, landPos.y - 68, '#FFE066', 1.25);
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
    }, 300);
  }
}

function endGame(reason = 'lives') {
  if (state.phase === 'GAMEOVER') return;
  state.phase = 'GAMEOVER';
  stopWeatherAmbience(false);

  if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
  if (dom.dropHint) dom.dropHint.classList.add('hidden');
  if (dom.lobbyWrap) dom.lobbyWrap.classList.add('hidden');

  const theme = getActiveTheme();
  const recKey = getRecordKeyForTheme(theme);

  // Persist run history & timestamped best record
  const saved = recordGameRunToHistory(recKey, {
    floors: state.floor,
    score: state.score,
    population: state.population,
    perfectCount: state.perfectCount
  });
  if (saved.isNewBest) state.newRecordAchieved = true;

  if (state.xpEarned > 0) {
    hooks.awardXp(state.xpEarned);
  }

  if (state.floor > 0) sfxComplete();

  if (dom.goFloors) dom.goFloors.textContent = `${state.floor}`;
  if (dom.goPop) dom.goPop.textContent = `${state.population}`;
  if (dom.goXp) dom.goXp.textContent = `+${state.xpEarned} XP`;
  if (dom.goNewRecord) {
    dom.goNewRecord.classList.toggle('hidden', !state.newRecordAchieved);
  }
  if (dom.goSubtitle) {
    dom.goSubtitle.innerHTML = reason === 'collapse'
      ? 'Tower tilted too far!<span class="bilingual-sub">Tháp nghiêng quá rồi — canh Perfect để cứu lắc nhé!</span>'
      : (state.floor >= 10
        ? 'Awesome Tower Master!<span class="bilingual-sub">Kỹ sư xây tháp siêu đỉnh!</span>'
        : 'Out of drops — try again!<span class="bilingual-sub">Hết lượt thả rồi — thử lại nào!</span>');
  }

  renderBestAndHistoryUI(dom.goBestBanner, dom.goHistoryList);
  if (dom.goHistoryList) dom.goHistoryList.classList.add('hidden');
  if (dom.gameoverWrap) dom.gameoverWrap.classList.remove('hidden');
}

// ---- Physics Step (dt clamped to 0..0.05s + Hit-Stop) ----
function updatePhysics(dt) {
  if (state.shakeTime > 0) {
    state.shakeTime = Math.max(0, state.shakeTime - dt);
  }

  // Hit-Stop freeze (40-60ms) pauses block/world motion for weighty impact feel
  if (state.hitStopTimer > 0) {
    state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
    return;
  }

  state.cameraY = lerp(state.cameraY, state.targetCameraY, Math.min(1, dt * 5.2));

  // Sway rescue gradually eases back toward normal over time
  if (state.swayRescueFactor < 1.0) {
    state.swayRescueFactor = Math.min(1.0, state.swayRescueFactor + dt * 0.045);
    updateTowerSwayParams();
  }

  // Rain streaks active in mid-altitude (floors 8-15)
  if (state.floor >= 8 && state.floor <= 17) {
    const windX = -95 - Math.min(80, (state.floor - 7) * 6);
    for (const r of rainDrops) {
      r.x += windX * dt;
      r.y += r.speed * dt;
      if (r.y > viewH + 30) {
        r.y = -25;
        r.x = Math.random() * (viewW + 120);
      }
      if (r.x < -40) r.x = viewW + 30;
    }
  }

  // True Pendulum Arc: theta = maxAngle * sin(t * speed), angular vel = maxAngle * speed * cos(t * speed)
  state.pendulumTime += dt;
  state.pendulumAngle = state.pendulumMaxAngle * Math.sin(state.pendulumTime * state.pendulumSpeed);
  state.pendulumAngVel = state.pendulumMaxAngle * state.pendulumSpeed * Math.cos(state.pendulumTime * state.pendulumSpeed);

  // Tower sway
  if (state.phase !== 'COLLAPSING' && state.phase !== 'GAMEOVER') {
    const swayFreq = clamp(1.35 + state.blocks.length * 0.04, 1.35, 2.3);
    state.swayPhase += dt * swayFreq;
    state.swayAngle = Math.sin(state.swayPhase) * state.swayAmp;
  }

  // Block squash & stretch spring
  for (const b of state.blocks) {
    if (!b.falling) {
      const acc = -145 * b.squash - 12.5 * b.squashVel;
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
    if (state.collapseTimer >= 1.35) endGame('collapse');
  }

  // Dropping block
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
    if (db.alpha <= 0 || db.y > state.groundY + 320) state.debris.splice(i, 1);
  }

  // Particles & seam flashes (cull off-screen immediately)
  const particleFloorY = state.cameraY + viewH + 40;
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.vy += 420 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0 || p.y > particleFloorY) state.particles.splice(i, 1);
  }
  for (let i = state.seamFlashes.length - 1; i >= 0; i--) {
    state.seamFlashes[i].life -= dt;
    if (state.seamFlashes[i].life <= 0) state.seamFlashes.splice(i, 1);
  }

  // Floating texts
  for (let i = state.floatTexts.length - 1; i >= 0; i--) {
    const ft = state.floatTexts[i];
    ft.y += ft.vy * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatTexts.splice(i, 1);
  }

  // Soulful parachuting mascots gliding smoothly into the floor windows
  for (let i = state.gliders.length - 1; i >= 0; i--) {
    const g = state.gliders[i];
    g.phase += dt * 5.2;
    g.x = lerp(g.x, g.targetX, Math.min(1, dt * g.speed));
    g.y = lerp(g.y, g.targetY, Math.min(1, dt * g.speed * 0.9));
    const dist = Math.hypot(g.targetX - g.x, g.targetY - g.y);
    if (dist < 14) {
      g.alpha -= dt * 3.5;
    }
    if (g.alpha <= 0) state.gliders.splice(i, 1);
  }

  // Startled mini-characters tumbling down on near-miss
  for (let i = state.fallingResidents.length - 1; i >= 0; i--) {
    const fr = state.fallingResidents[i];
    fr.vy += 680 * dt;
    fr.x += fr.vx * dt;
    fr.y += fr.vy * dt;
    fr.angle += fr.vAngle * dt;
    fr.life -= dt;
    if (fr.life <= 0) state.fallingResidents.splice(i, 1);
  }

  // Altitude-scaled weather ambience & subtle lightning flash decay
  updateWeatherAmbience(dt);
  if (state.lightningFlash > 0) {
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 0.72);
  }

  // Fever Embers rising along screen edges during Perfect x3+ streak
  const maxEmbers = isCompactMobileView() ? 10 : 18;
  if (state.perfectCombo >= 3 && state.feverEmbers.length < maxEmbers && Math.random() < dt * 14) {
    const onLeft = Math.random() < 0.5;
    state.feverEmbers.push({
      x: onLeft ? 8 + Math.random() * (viewW * 0.22) : viewW - 8 - Math.random() * (viewW * 0.22),
      y: viewH + 10,
      vy: -85 - Math.random() * 85,
      vx: (Math.random() - 0.5) * 24,
      r: 2.2 + Math.random() * 3.2,
      life: 1.4 + Math.random() * 0.9,
      maxLife: 2.3
    });
  }
  for (let i = state.feverEmbers.length - 1; i >= 0; i--) {
    const em = state.feverEmbers[i];
    em.x += em.vx * dt;
    em.y += em.vy * dt;
    em.life -= dt;
    if (em.life <= 0 || em.y < -20) state.feverEmbers.splice(i, 1);
  }

  // Corner mascot mood decay
  if (state.mascotMoodTimer > 0) {
    state.mascotMoodTimer = Math.max(0, state.mascotMoodTimer - dt);
    if (state.mascotMoodTimer === 0) state.mascotMood = 'idle';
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

// 3-Tier Altitude Sky: Floors 1-7 (City) -> 8-15 (Clouds & Rain) -> 16+ (Sunset -> Starry Night -> Space)
function drawAltitudeSky(c, palette) {
  const alt = Math.max(0, state.floor);
  const themeKey = getActiveTheme();
  const skyKey = `${themeKey}:${viewH}:${Math.min(24, alt)}`;
  if (skyGradCache.key !== skyKey || !skyGradCache.grad) {
    let topCol, midCol, botCol;
    if (alt <= 7) {
      const t = clamp(alt / 7, 0, 1);
      topCol = lerpColor(palette.citySky[0], palette.cloudSky[0], t * 0.45);
      midCol = lerpColor(palette.citySky[1], palette.cloudSky[1], t * 0.45);
      botCol = lerpColor(palette.citySky[2], palette.cloudSky[2], t * 0.45);
    } else if (alt <= 15) {
      const t = clamp((alt - 7) / 8, 0, 1);
      topCol = lerpColor(palette.cloudSky[0], palette.sunsetSky[0], t);
      midCol = lerpColor(palette.cloudSky[1], palette.sunsetSky[1], t);
      botCol = lerpColor(palette.cloudSky[2], palette.sunsetSky[2], t);
    } else {
      const t = clamp((alt - 15) / 8, 0, 1);
      topCol = lerpColor(palette.sunsetSky[0], palette.spaceSky[0], t);
      midCol = lerpColor(palette.sunsetSky[1], palette.spaceSky[1], t);
      botCol = lerpColor(palette.sunsetSky[2], palette.spaceSky[2], t);
    }
    const grad = c.createLinearGradient(0, 0, 0, viewH);
    grad.addColorStop(0, topCol);
    grad.addColorStop(0.55, midCol);
    grad.addColorStop(1, botCol);
    skyGradCache = { key: skyKey, grad };
  }
  c.fillStyle = skyGradCache.grad;
  c.fillRect(0, 0, viewW, viewH);

  // Twinkling stars fade in from floor 15+
  const starAlpha = clamp((alt - 14) / 5, 0, 1);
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

function drawCityAndTrees(c, palette) {
  const parallaxY = state.cameraY * 0.45;
  const baseLine = state.groundY - parallaxY;
  if (baseLine > viewH + 140) return;

  c.save();
  c.fillStyle = palette.citySilhouette;
  for (const b of cityBuildings) {
    c.fillRect(b.x, baseLine - b.h, b.w, b.h + 80);
  }
  c.restore();

  // Cute trees near ground level
  const groundScreenY = state.groundY - state.cameraY;
  if (groundScreenY < viewH + 50) {
    c.save();
    for (const tr of groundTrees) {
      c.fillStyle = '#7C5438';
      c.fillRect(tr.x - 3, groundScreenY - 14, 6, 16);
      c.fillStyle = palette.treeColor;
      c.beginPath();
      c.arc(tr.x, groundScreenY - 22, tr.r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }
}

function drawClouds(c) {
  const cloudAlpha = clamp(1 - (state.floor - 15) / 6, 0.14, 0.85);
  const parallaxY = state.cameraY * 0.28;
  const drift = (state.pendulumTime * 10) % (viewW + 120);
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
  for (let i = 0; i < clouds.length; i++) {
    const cl = clouds[i];
    const sy = cl.y - parallaxY;
    if (sy < -80 || sy > viewH + 80) continue;
    const sx = ((cl.x + drift * (i % 2 === 0 ? 0.4 : -0.3) + viewW + 120) % (viewW + 120)) - 60;
    c.save();
    c.translate(sx, sy);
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
  // Floors 8-17: single batched stroke() call for all rain streaks (60fps iOS friendly!)
  if (state.floor < 8 || state.floor > 17) return;
  const fadeIn = clamp((state.floor - 7) / 2, 0, 1);
  const fadeOut = clamp((18 - state.floor) / 2, 0, 1);
  const rainAlpha = fadeIn * fadeOut;
  const tiltX = -0.28 - Math.min(0.14, (state.floor - 7) * 0.012);

  c.save();
  c.lineCap = 'round';
  c.lineWidth = 1.4;
  c.strokeStyle = `rgba(255, 255, 255, ${(0.36 * rainAlpha).toFixed(2)})`;
  c.beginPath();
  for (let i = 0; i < rainDrops.length; i++) {
    const r = rainDrops[i];
    c.moveTo(r.x, r.y);
    c.lineTo(r.x + r.len * tiltX, r.y + r.len);
  }
  c.stroke();
  c.restore();
}

function drawMiniMascotHead(c, palette, scale = 1) {
  c.save();
  c.scale(scale, scale);
  if (palette.mascotType === 'frog') {
    c.fillStyle = '#8CC665';
    c.beginPath(); c.arc(0, 4, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3D6129'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(-5, -4, 4.2, 0, Math.PI * 2); c.arc(5, -4, 4.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#24351B';
    c.beginPath(); c.arc(-5, -4, 1.9, 0, Math.PI * 2); c.arc(5, -4, 1.9, 0, Math.PI * 2); c.fill();
  } else if (palette.mascotType === 'kitty') {
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(0, 4, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5A3A4A'; c.lineWidth = 1.6; c.stroke();
    c.beginPath();
    c.moveTo(-9, -2); c.lineTo(-8, -10); c.lineTo(-2, -5);
    c.moveTo(9, -2); c.lineTo(8, -10); c.lineTo(2, -5);
    c.fillStyle = '#FFFFFF'; c.fill(); c.stroke();
    c.fillStyle = '#FF75B5';
    c.beginPath(); c.arc(6, -6, 3.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4C2E40';
    c.beginPath(); c.arc(-3.8, 3.5, 1.6, 0, Math.PI * 2); c.arc(3.8, 3.5, 1.6, 0, Math.PI * 2); c.fill();
  } else if (palette.mascotType === 'paimon') {
    c.fillStyle = '#4BA3FF';
    c.beginPath(); c.arc(-10, 2, 4.5, 0, Math.PI * 2); c.arc(10, 2, 4.5, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, 4, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#083D77'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#FFFDF5';
    c.beginPath(); c.arc(0, 5.5, 7.5, 0, Math.PI * 2); c.fill();
    // Sporty tilted red baseball cap
    c.save();
    c.translate(0, -5);
    c.rotate(-0.16);
    c.fillStyle = '#E63946';
    c.beginPath(); c.arc(0, 2, 8.5, Math.PI, 0, false); c.closePath(); c.fill();
    c.strokeStyle = '#083D77'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#B91C1C';
    c.beginPath(); c.ellipse(4, 2.5, 8.5, 2.4, 0.08, 0, Math.PI * 2); c.fill();
    c.stroke();
    c.restore();
    c.fillStyle = '#083D77';
    c.beginPath(); c.arc(-3.5, 4, 1.7, 0, Math.PI * 2); c.arc(3.5, 4, 1.7, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#083D77'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, 6.5, 3, 0.2, Math.PI - 0.2); c.stroke();
  } else {
    c.fillStyle = '#FFE869';
    c.beginPath(); c.arc(0, 4, 11, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#4A3B1F'; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = '#4A3B1F';
    c.beginPath(); c.arc(-3.8, 2.5, 1.7, 0, Math.PI * 2); c.arc(3.8, 2.5, 1.7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#FF8A2B';
    c.beginPath(); c.moveTo(-2.6, 5.5); c.lineTo(2.6, 5.5); c.lineTo(0, 9); c.closePath(); c.fill();
  }
  c.restore();
}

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

  if (opts.fireBorder || (opts.glow && opts.glow > 0.05)) {
    // Zero shadowBlur in 60fps loop: crisp double-stroke glow halo on all devices
    drawRoundedRect(c, -hw - 4, -hh - 4, w + 8, h + 8, 10);
    c.strokeStyle = opts.fireBorder ? 'rgba(255, 149, 0, 0.38)' : 'rgba(255, 224, 102, 0.44)';
    c.lineWidth = 4;
    c.stroke();
    drawRoundedRect(c, -hw - 2, -hh - 2, w + 4, h + 4, 8);
    c.strokeStyle = opts.fireBorder ? '#FFA94D' : '#FFF3B0';
    c.lineWidth = opts.fireBorder ? 3.2 : 2.5;
    c.stroke();
  }

  // Main vibrant facade
  drawRoundedRect(c, -hw, -hh, w, h, 7);
  c.fillStyle = style.body;
  c.fill();
  c.fillStyle = style.shade;
  c.fillRect(hw - 12, -hh + 6, 12, h - 10);

  drawRoundedRect(c, -hw, -hh, w, h, 7);
  c.lineWidth = 2;
  c.strokeStyle = style.bottomEdge;
  c.stroke();

  // High-contrast bottom edge (darker on upper block)
  c.fillStyle = style.bottomEdge;
  c.fillRect(-hw + 1, hh - (opts.isUpper ? 7 : 4), w - 2, opts.isUpper ? 7 : 4);

  // High-contrast top cornice + bright luminous rim
  drawRoundedRect(c, -hw - 3, -hh - 2, w + 6, 9, 4);
  c.fillStyle = opts.isMilestone ? '#F59F00' : style.frame;
  c.fill();
  c.fillStyle = style.topLip;
  c.fillRect(-hw - 1, -hh - 2, w + 2, 3.2);

  // Milestone 10 / 20 / 30 golden spire flag on left corner
  if (opts.isMilestone) {
    c.fillStyle = '#FFE066';
    c.strokeStyle = '#92400E';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-hw + 6, -hh - 2);
    c.lineTo(-hw + 13, -hh - 15);
    c.lineTo(-hw + 20, -hh - 2);
    c.closePath();
    c.fill();
    c.stroke();
  }

  // 3 Windows with warm frame + light-blue glass + diagonal reflection
  const winY = -hh + 15;
  const winW = 21;
  const winH = 26;
  const positions = [-35, -10.5, 14];

  positions.forEach((wx, idx) => {
    drawRoundedRect(c, wx - 2, winY - 2, winW + 4, winH + 4, 4);
    c.fillStyle = style.frame;
    c.fill();

    c.save();
    drawRoundedRect(c, wx, winY, winW, winH, 3);
    c.fillStyle = style.glass;
    c.fill();
    c.clip();

    c.fillStyle = style.glassSheen;
    c.beginPath();
    c.moveTo(wx - 4, winY + winH);
    c.lineTo(wx + winW * 0.55, winY);
    c.lineTo(wx + winW * 0.92, winY);
    c.lineTo(wx + winW * 0.35, winY + winH);
    c.closePath();
    c.fill();

    if (opts.resident && opts.resident.windowIdx === idx) {
      const bob = Math.sin(opts.resident.phase) * 1.4;
      c.fillStyle = opts.resident.shirt;
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH + 1 + bob, 6.5, Math.PI, 0);
      c.fill();
      c.fillStyle = '#FFE0BD';
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH - 7 + bob, 4.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#2B2118';
      c.beginPath();
      c.arc(wx + winW * 0.5, winY + winH - 8.5 + bob, 4.1, Math.PI, 0);
      c.fill();
    }
    c.restore();

    c.strokeStyle = style.frame;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(wx + winW / 2, winY);
    c.lineTo(wx + winW / 2, winY + winH);
    c.moveTo(wx, winY + winH * 0.52);
    c.lineTo(wx + winW, winY + winH * 0.52);
    c.stroke();
  });

  if (opts.floorNumber) {
    c.fillStyle = 'rgba(255, 255, 255, 0.88)';
    c.font = '700 10px "Quicksand", "Be Vietnam Pro", sans-serif';
    c.textAlign = 'right';
    c.fillText(`T${opts.floorNumber}`, hw - 6, hh - 6);
  }

  c.restore();
}

function drawMascotGlider(c, g, palette) {
  c.save();
  c.globalAlpha = clamp(g.alpha, 0, 1);
  c.translate(g.x, g.y);
  c.rotate(Math.sin(g.phase) * 0.16);

  // Cute mini parachute canopy
  c.beginPath();
  c.arc(0, -14, 13, Math.PI, 0, false);
  c.closePath();
  c.fillStyle = '#1D3557';
  c.fill();
  c.strokeStyle = '#FFFFFF';
  c.lineWidth = 1.2;
  c.stroke();

  c.beginPath();
  c.moveTo(-11, -14); c.lineTo(-4, -2);
  c.moveTo(11, -14); c.lineTo(4, -2);
  c.strokeStyle = '#475569';
  c.lineWidth = 1;
  c.stroke();

  drawMiniMascotHead(c, palette, 0.65);
  c.restore();
}

function drawFallingResident(c, fr) {
  c.save();
  c.globalAlpha = clamp(fr.life, 0, 1);
  c.translate(fr.x, fr.y);
  c.rotate(fr.angle);
  c.fillStyle = '#FFE0BD';
  c.beginPath(); c.arc(0, -4, 4.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = fr.shirt;
  drawRoundedRect(c, -4.5, 0, 9, 9, 3);
  c.fill();
  c.restore();
}

function drawParachuteMascot(c, pm, palette) {
  c.save();
  c.translate(pm.x, pm.y);
  c.rotate(Math.sin(pm.phase) * 0.16);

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

  drawMiniMascotHead(c, palette, 1.15);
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

    const label = `${rec.name}: ${rec.floors} tầng`;
    c.font = '700 11px "Quicksand", "Be Vietnam Pro", sans-serif';
    const tw = c.measureText(label).width;
    const pillW = tw + 30;
    const pillH = 22;
    const px = viewW - pillW - 8;
    const py = worldY - pillH - 3;

    drawRoundedRect(c, px, py, pillW, pillH, 11);
    c.fillStyle = rec.color;
    c.fill();

    drawCanvasFlag(c, px + 11, py + pillH / 2, 11, '#FFE87C', '#FFFFFF');
    c.fillStyle = '#FFFFFF';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(label, px + 21, py + pillH / 2 + 0.5);
  }
  c.restore();
}

function drawScene() {
  if (!ctx) return;
  const palette = THEME_PALETTES[getActiveTheme()];

  ctx.save();
  ctx.scale(dpr, dpr);

  drawAltitudeSky(ctx, palette);
  if (state.lightningFlash > 0.005) {
    ctx.fillStyle = `rgba(255, 253, 240, ${state.lightningFlash.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
  }
  drawCityAndTrees(ctx, palette);
  drawClouds(ctx);
  drawDiagonalRain(ctx);

  let shakeX = 0;
  let shakeY = 0;
  if (state.shakeTime > 0 && state.shakeDur > 0) {
    const ratio = state.shakeTime / state.shakeDur;
    shakeX = (Math.random() - 0.5) * 2 * state.shakeAmp * ratio;
    shakeY = (Math.random() - 0.5) * 2 * state.shakeAmp * ratio;
  }

  ctx.save();
  ctx.translate(shakeX, -state.cameraY + shakeY);

  drawRecordFlags(ctx, palette);

  if (state.groundY - state.cameraY <= viewH + 20) {
    const gKey = `${getActiveTheme()}:${state.groundY}`;
    if (groundGradCache.key !== gKey || !groundGradCache.grad) {
      const gg = ctx.createLinearGradient(0, state.groundY, 0, state.groundY + 160);
      gg.addColorStop(0, palette.groundTop);
      gg.addColorStop(1, palette.groundBot);
      groundGradCache = { key: gKey, grad: gg };
    }
    ctx.fillStyle = groundGradCache.grad;
    ctx.fillRect(-40, state.groundY, viewW + 80, 280);

    drawRoundedRect(ctx, state.baseX - BLOCK_W * 0.65, state.groundY - 7, BLOCK_W * 1.3, 14, 6);
    ctx.fillStyle = '#2B3A4A';
    ctx.fill();
    ctx.fillStyle = '#FFF9D6';
    ctx.fillRect(state.baseX - BLOCK_W * 0.62, state.groundY - 7, BLOCK_W * 1.24, 2.8);
  }

  // Strict Viewport Culling: only render blocks inside visible frame + 2-block safety buffer
  const cullBottomY = state.cameraY + viewH + BLOCK_H * 2;
  const cullTopY = state.cameraY - BLOCK_H * 2;
  for (let i = 0; i < state.blocks.length; i++) {
    const b = state.blocks[i];
    if (b.falling) {
      if (b.y > cullBottomY || b.y < cullTopY) continue;
      drawHouseBlock(ctx, b.x, b.y, b.angle, b.colorIdx, palette, { floorNumber: i + 1, isMilestone: b.isMilestone });
    } else {
      const pos = getTowerBlockWorldPos(b.relX, b.yIndex);
      if (pos.y > cullBottomY || pos.y < cullTopY) continue;
      drawHouseBlock(ctx, pos.x, pos.y, state.swayAngle, b.colorIdx, palette, {
        squash: b.squash,
        glow: b.glow,
        fireBorder: b.fireBorder,
        isMilestone: b.isMilestone,
        resident: b.resident,
        floorNumber: i + 1
      });
    }
  }

  for (const db of state.debris) {
    ctx.save();
    ctx.globalAlpha = db.alpha;
    drawHouseBlock(ctx, db.x, db.y, db.angle, db.colorIdx, palette, { isUpper: true });
    ctx.restore();
  }

  if (state.phase === 'LOBBY' || state.phase === 'QUIZ' || state.phase === 'SWING') {
    const { pivotX, pivotY, bx, by } = getHangingBlockPos();
    const blockAngle = -state.pendulumAngle * 0.42;
    const cos = Math.cos(blockAngle);
    const sin = Math.sin(blockAngle);

    const hookOffsetX = BLOCK_W * 0.34;
    const hookOffsetY = -BLOCK_H * 0.5;
    const leftHookX = bx + (-hookOffsetX * cos - hookOffsetY * sin);
    const leftHookY = by + (-hookOffsetX * sin + hookOffsetY * cos);
    const rightHookX = bx + (hookOffsetX * cos - hookOffsetY * sin);
    const rightHookY = by + (hookOffsetX * sin + hookOffsetY * cos);

    ctx.save();
    ctx.strokeStyle = '#181C24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(pivotX - 16, pivotY);
    ctx.lineTo(leftHookX, leftHookY);
    ctx.moveTo(pivotX + 16, pivotY);
    ctx.lineTo(rightHookX, rightHookY);
    ctx.stroke();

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

  if (state.droppingBlock) {
    const d = state.droppingBlock;
    drawHouseBlock(ctx, d.x, d.y, d.angle, d.colorIdx, palette, {
      isUpper: true,
      fireBorder: state.perfectCombo >= 3
    });
  }

  for (const sf of state.seamFlashes) {
    const t = clamp(sf.life / sf.maxLife, 0, 1);
    const hw = (sf.width * (1.28 - 0.28 * t)) / 2;
    ctx.save();
    ctx.globalAlpha = t * 0.85;
    ctx.fillStyle = '#FFF3B0';
    ctx.fillRect(sf.x - hw, sf.y - 4.5, hw * 2, 9);
    ctx.globalAlpha = t;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sf.x - hw * 0.55, sf.y - 2.5, hw * 1.1, 5);
    ctx.restore();
  }

  for (const g of state.gliders) {
    drawMascotGlider(ctx, g, palette);
  }

  for (const fr of state.fallingResidents) {
    drawFallingResident(ctx, fr);
  }

  if (state.parachuteMascot && state.parachuteMascot.active) {
    drawParachuteMascot(ctx, state.parachuteMascot, palette);
  }

  if (state.particles.length > 0) {
    ctx.save();
    for (let i = 0; i < state.particles.length; i++) {
      const p = state.particles[i];
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      const sz = p.size * 1.6;
      ctx.fillRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }
    ctx.restore();
  }

  for (const ft of state.floatTexts) {
    const alpha = clamp(ft.life / ft.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${Math.round(19 * ft.scale)}px "Baloo 2", "Quicksand", "Be Vietnam Pro", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = 'rgba(20, 26, 38, 0.8)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // Screen-space Golden Fever Aura & Embers at Perfect x3+ (cached radial gradient!)
  if (state.perfectCombo >= 3 || state.feverEmbers.length > 0) {
    ctx.save();
    if (state.perfectCombo >= 3) {
      const fKey = `${viewW}:${viewH}`;
      if (feverGradCache.key !== fKey || !feverGradCache.grad) {
        const fg = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, viewW * 0.34, viewW * 0.5, viewH * 0.5, viewH * 0.72);
        fg.addColorStop(0, 'rgba(255, 224, 102, 0)');
        fg.addColorStop(1, 'rgba(255, 196, 54, 1)');
        feverGradCache = { key: fKey, grad: fg };
      }
      ctx.globalAlpha = 0.14 + 0.06 * Math.sin(state.pendulumTime * 6);
      ctx.fillStyle = feverGradCache.grad;
      ctx.fillRect(0, 0, viewW, viewH);
    }
    for (const em of state.feverEmbers) {
      ctx.globalAlpha = clamp(em.life / em.maxLife, 0, 1) * 0.9;
      ctx.fillStyle = '#FFF3B0';
      ctx.beginPath();
      ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Live Reactive Corner Mascot (bottom-left: cheers on Perfect/Record, sweats when tower sways hard!)
  if (state.phase === 'SWING' || state.phase === 'DROPPING' || state.phase === 'QUIZ') {
    const reactiveMood = state.mascotMoodTimer > 0
      ? state.mascotMood
      : (state.swayAmp >= 0.085 ? 'sweat' : 'idle');
    const mx = 36;
    const my = viewH - 52;
    const t = state.pendulumTime;
    const bounceY = reactiveMood === 'cheer' || reactiveMood === 'record'
      ? -Math.abs(Math.sin(t * 11)) * 10
      : (reactiveMood === 'sweat' ? Math.sin(t * 28) * 1.6 : Math.sin(t * 3.2) * 2.5);
    const shakeX2 = reactiveMood === 'sweat' ? Math.sin(t * 34) * 2.2 : 0;

    ctx.save();
    ctx.translate(mx + shakeX2, my + bounceY);
    // Soft badge backing so mascot pops against any sky/ground
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(0, 4, 21, 0, Math.PI * 2);
    ctx.fill();
    drawMiniMascotHead(ctx, palette, 1.15);

    // Sweat drop when tower wobbles hard or near-miss
    if (reactiveMood === 'sweat') {
      const dropY = -10 + ((t * 16) % 9);
      ctx.fillStyle = '#4DABF7';
      ctx.beginPath();
      ctx.moveTo(14, dropY - 5);
      ctx.quadraticCurveTo(18, dropY + 1, 14, dropY + 3);
      ctx.quadraticCurveTo(10, dropY + 1, 14, dropY - 5);
      ctx.fill();
    } else if (reactiveMood === 'cheer' || reactiveMood === 'record') {
      // Celebratory pure-vector crown or sparkle above head
      if (reactiveMood === 'record') {
        drawCanvasCrown(ctx, 0, -22, 18, '#2E3440');
      } else {
        drawCanvasSparkle(ctx, 0, -22, 9, '#FFE066', '#2E3440');
      }
    }
    ctx.restore();
  }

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
  state.population = 0;
  state.perfectCount = 0;
  state.xpEarned = 0;
  state.perfectCombo = 0;
  state.swayRescueFactor = 1.0;
  state.hitStopTimer = 0;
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
  state.fallingResidents = [];
  state.feverEmbers = [];
  state.passedRivals = new Set();
  state.mascotMoodTimer = 0;
  state.mascotMood = 'idle';
  state.lightningFlash = 0;
  state.parachuteMascot = null;
  state.quiz = null;
  state.quizLocked = false;

  hudCache = { floor: -1, pop: -1, combo: -1, lives: -1 };
  updateHud();
}

function syncEnergyUI() {
  const recKey = getRecordKeyForTheme(getActiveTheme());
  const { plays } = getChickEnergy(recKey);
  if (dom.lobbyEnergy) {
    dom.lobbyEnergy.innerHTML = formatChickBadgeHtml();
  }
  if (dom.lobbyNoChick) {
    dom.lobbyNoChick.classList.toggle('hidden', plays > 0);
  }
  if (dom.btnStart) {
    dom.btnStart.classList.toggle('hidden', plays <= 0);
  }
}

function openLobbyScreen() {
  stopWeatherAmbience(false);
  resetGameState();
  resizeCanvas();
  state.phase = 'LOBBY';
  if (dom.quizWrap) dom.quizWrap.classList.add('hidden');
  if (dom.dropHint) dom.dropHint.classList.add('hidden');
  if (dom.gameoverWrap) dom.gameoverWrap.classList.add('hidden');
  renderBestAndHistoryUI(dom.lobbyBest, dom.lobbyHistoryList);
  syncEnergyUI();
  if (dom.lobbyHistoryList) dom.lobbyHistoryList.classList.add('hidden');
  if (dom.lobbyWrap) dom.lobbyWrap.classList.remove('hidden');
}

function startNewRun() {
  const recKey = getRecordKeyForTheme(getActiveTheme());
  if (!consumeChickPlay(recKey)) {
    sfxSlipFall();
    openLobbyScreen();
    return;
  }
  sfxChirp();
  resetGameState();
  resizeCanvas();
  startWeatherAmbience();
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

  openLobbyScreen();
  lastTs = 0;
  if (rafId) cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(loop);
  return true;
}

export function closeGodOfTower() {
  if (!isOpen) return;
  if (state.newRecordAchieved && state.records) {
    saveTowerRecords(state.records);
  }
  isOpen = false;
  stopWeatherAmbience(true);
  clearAllGotTimers();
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

  // Whole screen acts as instant passive pointerdown tap-to-drop button during Phase B
  const onScreenDrop = e => {
    if (state.phase !== 'SWING') return;
    if (e.target && e.target.closest && e.target.closest('#got-btn-close')) return;
    releaseHangingBlock();
  };
  dom.overlay.addEventListener('pointerdown', onScreenDrop, { passive: true });

  // Lobby buttons
  dom.btnStart?.addEventListener('click', () => {
    unlockAudio();
    startNewRun();
  });
  dom.btnGoStudy?.addEventListener('click', () => {
    closeGodOfTower();
    hooks.onGoStudy();
  });
  dom.lobbyHistoryBtn?.addEventListener('click', () => {
    sfxPop();
    dom.lobbyHistoryList?.classList.toggle('hidden');
  });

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
  dom.goHistoryBtn?.addEventListener('click', () => {
    sfxPop();
    dom.goHistoryList?.classList.toggle('hidden');
  });
  dom.btnHome?.addEventListener('click', () => closeGodOfTower());
  dom.btnClose?.addEventListener('click', () => closeGodOfTower());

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
