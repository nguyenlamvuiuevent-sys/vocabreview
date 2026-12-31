// ---- LVUP! (Lam Vu's English Lab) — Main ES Module Entrypoint & View/Quiz Coordinator ----
import {
  KEYS,
  SVG_ICONS,
  DEFAULT_PROFILE,
  MAX_RETRIES_PER_WORD,
  isCjk
} from './data-default.js';

import {
  initGodOfTower,
  openGodOfTower,
  isGodOfTowerOpen,
  loadTowerRecords,
  getChickEnergy,
  addChickEnergy,
  formatChickBadgeHtml,
  sfxChirp
} from './god-of-tower.js';

import { ICONS } from './icons.js';

import {
  initPhotoBooth,
  openPhotoBooth
} from './photo-booth.js';

import {
  cleanRawWord,
  fallbackEx,
  isValidExample,
  formatDueLabel,
  applySm2Rating,
  normalizeVocabItem,
  saveProfileStorage,
  ensureDailyRollover,
  loadProfileStorage,
  loadStreakStorage,
  recordFirstSessionStreak,
  recordStudyActivity,
  getLevelInfo,
  loadVocabStorage,
  saveVocabStorage,
  isDueToday,
  isWeakWord,
  getFilteredBaseVocab,
  getDueWords,
  getWeakWords,
  loadAutoNextStorage,
  saveAutoNextStorage,
  clearActiveSessionStorage,
  saveActiveSessionStorage,
  loadActiveSessionStorage,
  exportVocabJSONFile,
  copyVocabJSONToClipboard,
  parseImportVocabJSON,
  applyImportedVocab,
  loadRewardsStorage,
  saveRewardsStorage,
  loadTrophyCollection,
  saveTrophyCollection,
  incrementCumulativeChicks
} from './storage.js';

import {
  configureAudio,
  isIosDevice,
  ensureAudioCtx,
  unlockAudio,
  initAudioUnlock,
  sfxPop,
  sfxFlip,
  sfxOk,
  sfxKidDing,
  sfxErr,
  sfxComplete,
  sfxUnlockBadge,
  sfxRibbit,
  stopSplashAudio,
  playSplashCue1,
  playSplashCue2,
  playSplashCue3,
  playSplashJingle3Track,
  playSplashCue5,
  getPreferredAccent,
  initHybridTts,
  stopAllSpeech,
  prefetchDictionaryAudio,
  prefetchUpcomingWords,
  speak,
  CHARACTER_GREETING_LINES,
  POST_SELECT_WELCOME_LINES,
  playGateIntroVoice,
  playIntroVoiceGreeting
} from './audio.js';

import {
  configureMascot,
  isLateNightHour,
  pickMascotLine,
  formatBilingualLineHtml,
  getRestMascotState,
  renderFrogMascot,
  _legacyRenderFrogMascot,
  clearMascotLipSyncTimers,
  triggerMascotLipSync,
  isMobileMascotDocked,
  setMascotMode,
  syncMascotFeedbackClearance,
  showMascotBubble,
  hideMascotBubble,
  launchMascotBurst,
  mascotGreetBounce,
  resetMascotIdleWatch,
  initFrogMascots,
  setMascotState,
  setMascotTheme,
  getMascotTheme,
  pulseMascotSinging
} from './mascot.js';

import {
  renderBibiMascot,
  renderLunaMascot,
  renderPaimonMascot,
  renderBrandIconSvg,
  renderGiftBoxSvg,
  renderMedalSvg
} from './mascots-kids.js';

import {
  CHARACTERS,
  getCharacterById,
  getCharacterByTab,
  getCharacterByTheme,
  isSheetsSyncConfigured,
  readTabCache,
  writeTabCache,
  getTabCachedCount,
  readPendingQueue,
  enqueueTabSync,
  vocabItemToSheetPayload,
  formatSheetProgress,
  syncCharacterTab,
  flushPendingSync,
  appendTabVocab,
  deleteTabVocab,
  getCharacterLevelInfo,
  awardCharacterXp,
  parseSmartVocabInput
} from './sheetsApi.js';

import { launchFireworks } from './fireworks.js';

// ---- Application Runtime State ----
let vocab = [];
let profile = { ...DEFAULT_PROFILE };
let rewards = { chicksCollected: 0, trophiesCount: 0, selectedTheme: 'bibi' };
let pendingGiftBox = null; // { opened: boolean, wonChick: boolean }
let importLevel = 'KIDS';
let importLang = 'en';
let drawerFilter = 'ALL';
let drawerLangFilter = 'ALL';
let drawerTagFilter = 'ALL';
let queueMode = 'ALL'; // 'ALL' | 'TODAY' | 'WEAK'
let editingWordId = null;
let vocabDirtyInDrawer = false;
let pendingImportItems = null;
let lastAnswerSnapshot = null;

const openModalIds = new Set();
let isSubmittingChoice = false, isAdvancingQ = false, answeredCurrentQ = false, lastNavAt = 0;
let autoNextEnabled = true, autoNextTimerId = null, feedbackShownAt = 0, lastSwipeAt = 0;

let questions = [], qIdx = 0, score = 0, elapsed = 0, timerId = null, records = [];
let combo = 0, maxCombo = 0, hearts = 5, sessionStartRankLv = 1;
let usedHintThisQ = false, hintRevealCount = 0, progHintStep = 0;
let sessionXpAwardedIds = new Set(), sessionRetryCounts = {}, sessionLeveledUpWordIds = new Set();
let recorder = null, activeMediaStream = null, chunks = [];
let hasRecordedThisQ = false, speakWarnedThisQ = false;
let spellPick = [], spellHist = [], sentPick = [], gridPick = null, gridMatched = 0, gridTargetCount = 4, cardFlipped = false;

let isAddingWords = false;
let splashActive = false;
let autoSpeakTimer = null;
let splashTimers = [];
let splashRafIds = [];
let splashKeyHandler = null;
const SPLASH_STAGE_CLASSES = ['is-b1', 'is-b2', 'is-landed', 'is-b3', 'is-b3-bubble', 'is-b3-bow', 'is-cam-impact', 'is-b4', 'is-exiting', 'is-fading'];

function clearAutoSpeakTimer() {
  if (autoSpeakTimer) {
    clearTimeout(autoSpeakTimer);
    autoSpeakTimer = null;
  }
}

let activeCharacter = null;
let characterGateOpen = false;
let gateHeroIdx = 3; // Default highlight: Bối (BiBi), cycles cleanly through Bo -> Rio -> Suri -> Bối
let gateInteractionsBound = false;
let petFlashActive = false;
let petFlashTimers = [];
let petFlashKeyHandler = null;
let sheetsSyncInFlight = false;
let sheetsSyncSeq = 0;
let sheetsSyncStatus = 'local'; // 'local' | 'syncing' | 'synced' | 'offline' | 'error'

function getActiveLevelInfo() {
  if (activeCharacter) {
    return getCharacterLevelInfo(activeCharacter.tab);
  }
  return getLevelInfo(profile, vocab);
}

function grantActiveCharacterXp(deltaXp, { masteredBonus = false } = {}) {
  const totalDelta = Math.max(0, Math.floor(Number(deltaXp) || 0)) + (masteredBonus ? 15 : 0);
  if (totalDelta <= 0) {
    const cur = getActiveLevelInfo();
    return { leveledUp: false, level: cur.lv, xp: cur.totalPoints };
  }
  profile.xp = (Number(profile.xp) || 0) + totalDelta;
  if (!activeCharacter) {
    const info = getLevelInfo(profile, vocab);
    return { leveledUp: false, level: info.lv, xp: info.totalPoints };
  }
  const res = awardCharacterXp(activeCharacter.tab, totalDelta);
  if (res.leveledUp) {
    showToast(`Tuyệt vời! ${activeCharacter.name} đã lên Lv. ${res.level}!`);
  }
  if (isSheetsSyncConfigured() && navigator.onLine !== false) {
    flushPendingSync(activeCharacter.tab).catch(() => {});
  }
  return res;
}

function renderCharacterPortraitSvg(char, state = 'ready', prefix = 'gate-', variant = 'idle') {
  const th = char?.theme || 'bibi';
  if (th === 'default') return _legacyRenderFrogMascot(state, prefix, variant);
  if (th === 'paimon') return renderPaimonMascot(state, prefix, variant);
  if (th === 'luna') return renderLunaMascot(state, prefix, variant);
  return renderBibiMascot(state, prefix, variant);
}

function updateSheetsSyncUI() {
  const dot = document.getElementById('hub-sheets-sync-dot');
  const lbl = document.getElementById('hub-sheets-sync-label');
  const btn = document.getElementById('hub-sheets-sync-btn');
  if (!dot || !lbl) return;
  const pending = activeCharacter ? readPendingQueue(activeCharacter.tab).length : 0;
  dot.classList.remove('is-synced', 'is-syncing', 'is-offline', 'is-local');

  if (sheetsSyncStatus === 'syncing') {
    dot.classList.add('is-syncing');
    lbl.textContent = 'Đang đồng bộ...';
  } else if (sheetsSyncStatus === 'synced' && pending === 0) {
    dot.classList.add('is-synced');
    lbl.textContent = 'Đã lưu';
  } else if (sheetsSyncStatus === 'offline' || sheetsSyncStatus === 'error') {
    dot.classList.add('is-offline');
    lbl.textContent = pending > 0 ? 'Chờ mạng...' : 'Đã lưu';
  } else {
    dot.classList.add('is-local');
    lbl.textContent = 'Đã lưu';
  }
  if (btn) {
    btn.title = 'Cập nhật kho từ';
  }
}

function renderHeroCharacterStage(direction = 'none', { speakIntro = false } = {}) {
  const gate = document.getElementById('character-gate');
  const char = CHARACTERS[gateHeroIdx] || CHARACTERS[0];
  if (!gate || !char) return;

  gate.style.setProperty('--gate-bg', char.softBg || '#EDF5FF');
  gate.style.setProperty('--gate-accent', char.accent || '#5F9EF4');

  const introViEl = document.getElementById('char-hero-intro-vi');
  const introEnEl = document.getElementById('char-hero-intro-en');
  const bubbleEl = document.getElementById('char-hero-bubble');
  const mascotSlot = document.getElementById('char-hero-mascot-slot');
  const nameEl = document.getElementById('char-hero-name');
  const lvEl = document.getElementById('char-hero-level');
  const petEl = document.getElementById('char-hero-pet');
  const ctaTxt = document.getElementById('char-hero-cta-txt');
  const mascotBtn = document.getElementById('char-hero-mascot-btn');
  const pillsEl = document.getElementById('char-gate-pills');

  const charLv = getCharacterLevelInfo(char.tab);
  if (introViEl) introViEl.textContent = char.introVi || `Xin chào! Mình là ${char.name}!`;
  if (introEnEl) introEnEl.textContent = char.introEn || "Hi! Let's learn English together!";
  if (nameEl) nameEl.textContent = char.name;
  if (lvEl) lvEl.textContent = `Lv. ${charLv.level}`;
  if (petEl) petEl.textContent = `cùng ${char.petName}`;
  if (ctaTxt) ctaTxt.textContent = `Học cùng ${char.petName}`;
  if (mascotBtn) mascotBtn.setAttribute('aria-label', `Học cùng ${char.petName}`);

  if (mascotSlot) {
    mascotSlot.classList.remove('is-hop-from-right', 'is-hop-from-left');
    mascotSlot.innerHTML = renderCharacterPortraitSvg(char, 'ready', `hero-${char.id}-`, 'wave');
    if (direction === 'right' || direction === 'left') {
      void mascotSlot.offsetWidth;
      mascotSlot.classList.add(direction === 'right' ? 'is-hop-from-right' : 'is-hop-from-left');
    }
  }

  if (bubbleEl && direction !== 'none') {
    bubbleEl.classList.remove('is-bubble-pop');
    void bubbleEl.offsetWidth;
    bubbleEl.classList.add('is-bubble-pop');
  }

  if (pillsEl) {
    pillsEl.innerHTML = CHARACTERS.map((c, idx) => `
      <button type="button"
        role="tab"
        aria-selected="${idx === gateHeroIdx ? 'true' : 'false'}"
        data-action="gate-jump"
        data-gate-idx="${idx}"
        class="char-pill-btn ${idx === gateHeroIdx ? 'is-active' : ''}">
        ${c.name}
      </button>
    `).join('');
  }

  if (speakIntro && profile && profile.soundEnabled !== false) {
    try {
      playGateIntroVoice(char.theme, true);
    } catch (_) {}
  }
}

function stepCharacterGate(delta) {
  if (!characterGateOpen) return;
  unlockAudio();
  sfxPop();
  const len = CHARACTERS.length;
  gateHeroIdx = (gateHeroIdx + delta + len) % len;
  renderHeroCharacterStage(delta >= 0 ? 'right' : 'left', { speakIntro: true });
}

function jumpCharacterGate(nextIdx) {
  if (!characterGateOpen) return;
  const idx = Number(nextIdx);
  if (!Number.isInteger(idx) || idx < 0 || idx >= CHARACTERS.length) return;
  if (idx === gateHeroIdx) return;
  unlockAudio();
  sfxPop();
  const dir = idx > gateHeroIdx ? 'right' : 'left';
  gateHeroIdx = idx;
  renderHeroCharacterStage(dir, { speakIntro: true });
}

function confirmActiveGateCharacter() {
  const char = CHARACTERS[gateHeroIdx] || CHARACTERS[0];
  if (!char) return;
  try { stopAllSpeech(); } catch (_) {}
  selectCharacter(char.id, { playFlash: true });
}

function initCharacterGateInteractions() {
  if (gateInteractionsBound) return;
  gateInteractionsBound = true;

  const gate = document.getElementById('character-gate');
  if (gate) {
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeActive = false;

    gate.addEventListener('touchstart', e => {
      if (!characterGateOpen || !e.touches || e.touches.length !== 1) return;
      swipeStartX = e.touches[0].clientX;
      swipeStartY = e.touches[0].clientY;
      swipeActive = true;
    }, { passive: true });

    gate.addEventListener('touchend', e => {
      if (!swipeActive || !characterGateOpen || !e.changedTouches || !e.changedTouches.length) return;
      swipeActive = false;
      const dx = e.changedTouches[0].clientX - swipeStartX;
      const dy = e.changedTouches[0].clientY - swipeStartY;
      if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepCharacterGate(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
  }

  window.addEventListener('keydown', e => {
    if (!characterGateOpen || petFlashActive) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) {
      return;
    }
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCharacterGate(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCharacterGate(-1);
    } else if (e.key === 'Enter' || e.code === 'Space') {
      if (t && t.closest && t.closest('button')) return;
      e.preventDefault();
      confirmActiveGateCharacter();
    }
  });
}

function clearPetFlashTimers() {
  petFlashTimers.forEach(id => clearTimeout(id));
  petFlashTimers = [];
  if (petFlashKeyHandler) {
    window.removeEventListener('keydown', petFlashKeyHandler, true);
    petFlashKeyHandler = null;
  }
}

function playPetFlashIntro(char, onComplete) {
  const overlay = document.getElementById('pet-flash-intro');
  const badge = document.getElementById('pet-flash-badge');
  const mascotSlot = document.getElementById('pet-flash-mascot');
  const label = document.getElementById('pet-flash-label');
  let finished = false;

  const done = () => {
    if (finished) return;
    finished = true;
    petFlashActive = false;
    clearPetFlashTimers();
    if (overlay) {
      overlay.classList.remove('is-enter', 'is-exit');
      overlay.classList.add('is-hidden');
      overlay.onclick = null;
    }
    if (typeof onComplete === 'function') onComplete();
  };

  if (!overlay || !char) {
    done();
    return;
  }

  clearPetFlashTimers();
  petFlashActive = true;
  overlay.style.setProperty('--flash-bg', char.softBg || '#EDF5FF');
  overlay.style.setProperty('--flash-accent', char.accent || '#5F9EF4');
  if (badge) badge.textContent = char.greeting || `HI ${char.name.toUpperCase()}!`;
  if (mascotSlot) mascotSlot.innerHTML = renderCharacterPortraitSvg(char, 'combo', 'flash-', 'wink');
  if (label) label.textContent = `Đang mở trang học của ${char.name}...`;

  overlay.classList.remove('is-hidden', 'is-enter', 'is-exit');
  void overlay.offsetWidth;
  overlay.classList.add('is-enter');

  const skipNow = () => {
    if (!petFlashActive) return;
    overlay.classList.add('is-exit');
    petFlashTimers.push(setTimeout(done, 120));
  };

  overlay.onclick = skipNow;
  petFlashKeyHandler = e => {
    if (!petFlashActive) return;
    if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      e.stopPropagation();
      skipNow();
    }
  };
  window.addEventListener('keydown', petFlashKeyHandler, true);

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const exitAt = reducedMotion ? 220 : 720;
  const doneAt = reducedMotion ? 320 : 900;

  petFlashTimers.push(setTimeout(() => {
    if (!petFlashActive) return;
    overlay.classList.add('is-exit');
  }, exitAt));
  petFlashTimers.push(setTimeout(done, doneAt));
  // Safety timeout so flash intro can NEVER block
  petFlashTimers.push(setTimeout(done, 2200));
}

function openCharacterGate() {
  clearAutoSpeakTimer();
  cancelAutoNextTimer();
  stopSplashAudio();
  clearSplashTimers();
  clearPetFlashTimers();
  try { stopAllSpeech(); } catch (_) {}
  stopRecordingCleanup();
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }

  // Ensure legacy splash overlay is hidden while character gate is open
  splashActive = false;
  document.documentElement.classList.remove('splash-pending');
  const legacySplash = document.getElementById('splash-intro');
  if (legacySplash) {
    legacySplash.classList.add('is-hidden');
    legacySplash.style.display = 'none';
    legacySplash.style.pointerEvents = 'none';
  }

  characterGateOpen = true;
  // Clear transient quiz/SRS session state on gate entry so switching characters never bleeds state
  questions = [];
  qIdx = 0;
  records = [];
  sessionXpAwardedIds.clear();
  sessionLeveledUpWordIds.clear();
  clearActiveSessionStorage();
  document.body.classList.remove('is-study-active', 'home-drawer-open', 'kb-active');
  document.body.classList.add('is-character-gate');

  const gate = document.getElementById('character-gate');
  if (gate) {
    if (activeCharacter) {
      const idx = CHARACTERS.findIndex(c => c.id === activeCharacter.id);
      if (idx >= 0) gateHeroIdx = idx;
    }
    initCharacterGateInteractions();
    renderHeroCharacterStage('none', { speakIntro: false });
    gate.classList.remove('is-hidden');
  }
}

function closeCharacterGate() {
  characterGateOpen = false;
  document.body.classList.remove('is-character-gate');
  const gate = document.getElementById('character-gate');
  if (gate) gate.classList.add('is-hidden');
}

function loadVocabForCharacter(char) {
  if (!char) return [];
  const cached = readTabCache(char.tab);
  if (cached && Array.isArray(cached.items)) {
    return cached.items.map((raw, idx) => {
      const norm = normalizeVocabItem(raw, idx);
      if (!norm) return null;
      return {
        ...norm,
        sheetNo: raw.sheetNo ?? '',
        sheetRow: raw.sheetRow || null,
        wordFamily: String(raw.wordFamily || ''),
        dictionary: String(raw.dictionary || ''),
        note: String(raw.note || ''),
        originEvidence: String(raw.originEvidence || ''),
        progressRaw: String(raw.progressRaw || '')
      };
    }).filter(Boolean);
  }
  // Never copy another character's legacy mochinook_vocab_v2 into a fresh pet tab;
  // start cleanly empty until this character's own tab finishes loading
  return [];
}

async function triggerCharacterSync(tab, { silent = true } = {}) {
  const ch = getCharacterByTab(tab);
  if (!ch) return;

  if (!isSheetsSyncConfigured()) {
    sheetsSyncStatus = 'local';
    updateSheetsSyncUI();
    if (!silent) {
      showToast(`Kho từ của ${ch.name} đã sẵn sàng trên máy!`);
    }
    return;
  }

  const reqSeq = ++sheetsSyncSeq;
  sheetsSyncInFlight = true;
  sheetsSyncStatus = 'syncing';
  updateSheetsSyncUI();

  try {
    const localForTab = activeCharacter && activeCharacter.tab === ch.tab ? vocab : loadVocabForCharacter(ch);
    const res = await syncCharacterTab(ch.tab, localForTab);
    // Ignore stale responses if the user switched to another character while this request was in flight
    if (reqSeq !== sheetsSyncSeq) return;

    if (res.ok) {
      sheetsSyncStatus = 'synced';
      if (activeCharacter && activeCharacter.tab === ch.tab) {
        vocab = Array.isArray(res.items) ? res.items : [];
        saveVocab(false);
        renderProfile();
      }
      if (!silent) {
        showToast(`Đã cập nhật kho từ của ${ch.name} (${vocab.length} từ)!`);
      }
    } else {
      sheetsSyncStatus = res.offline ? 'offline' : 'error';
      if (!silent) {
        showToast(res.offline ? 'Đang lưu tạm trên máy, sẽ tự cập nhật khi có mạng nhé!' : 'Chưa cập nhật được, chạm lại sau nhé!');
      }
    }
  } finally {
    if (reqSeq === sheetsSyncSeq) {
      sheetsSyncInFlight = false;
      updateSheetsSyncUI();
    }
  }
}

function flushAllPendingSyncs() {
  if (!isSheetsSyncConfigured() || navigator.onLine === false) return;
  for (const ch of CHARACTERS) {
    if (readPendingQueue(ch.tab).length > 0) {
      flushPendingSync(ch.tab).then(r => {
        if (activeCharacter && activeCharacter.tab === ch.tab) {
          if (r.ok && r.flushed > 0) sheetsSyncStatus = 'synced';
          updateSheetsSyncUI();
        }
      }).catch(() => {});
    }
  }
}

function queueWordAppendForActivePet(items) {
  const activeCh = activeCharacter ? getCharacterByTab(activeCharacter.tab) : null;
  if (!activeCh) return;
  const activeTab = activeCh.tab;
  const list = Array.isArray(items) ? items : [items];
  const payloads = list.map(it => vocabItemToSheetPayload(it)).filter(Boolean);
  if (!payloads.length) return;

  if (!isSheetsSyncConfigured()) return;

  const enqueueAll = () => {
    for (const payload of payloads) {
      enqueueTabSync(activeTab, 'append', payload);
    }
    sheetsSyncStatus = 'offline';
    updateSheetsSyncUI();
    showToast('Đang chờ mạng — tự đồng bộ');
  };

  if (navigator.onLine === false) {
    enqueueAll();
    return;
  }

  sheetsSyncStatus = 'syncing';
  updateSheetsSyncUI();
  appendTabVocab(activeTab, payloads).then(res => {
    if (res && res.ok) {
      sheetsSyncStatus = 'synced';
      updateSheetsSyncUI();
      showToast(`Đã thêm vào ${activeTab}`);
    } else {
      enqueueAll();
    }
  }).catch(() => {
    enqueueAll();
  });
}

function queueWordDeleteForActivePet(words) {
  const activeCh = activeCharacter ? getCharacterByTab(activeCharacter.tab) : null;
  if (!activeCh) return;
  const activeTab = activeCh.tab;
  const list = (Array.isArray(words) ? words : [words])
    .map(w => (typeof w === 'string' ? w.trim() : String(w?.word || w?.keywords || '').trim()))
    .filter(Boolean);
  if (!list.length) return;

  if (!isSheetsSyncConfigured()) return;

  const enqueueAll = () => {
    for (const word of list) {
      enqueueTabSync(activeTab, 'delete', { word, keywords: word });
    }
    sheetsSyncStatus = 'offline';
    updateSheetsSyncUI();
    showToast('Đang chờ mạng — tự đồng bộ');
  };

  if (navigator.onLine === false) {
    enqueueAll();
    return;
  }

  sheetsSyncStatus = 'syncing';
  updateSheetsSyncUI();
  deleteTabVocab(activeTab, list).then(res => {
    if (res && res.ok) {
      sheetsSyncStatus = 'synced';
      updateSheetsSyncUI();
      showToast(`Đã xóa khỏi ${activeTab}`);
    } else {
      enqueueAll();
    }
  }).catch(() => {
    enqueueAll();
  });
}

function queueWordUpsertForActivePet(items) {
  if (!activeCharacter) return;
  const list = Array.isArray(items) ? items : [items];
  for (const it of list) {
    const payload = vocabItemToSheetPayload(it);
    if (payload) enqueueTabSync(activeCharacter.tab, 'upsertWord', payload);
  }
  updateSheetsSyncUI();
  if (isSheetsSyncConfigured() && navigator.onLine !== false) {
    flushPendingSync(activeCharacter.tab).then(r => {
      if (r.ok && r.flushed > 0) sheetsSyncStatus = 'synced';
      updateSheetsSyncUI();
    }).catch(() => {});
  }
}

function queueProgressForActivePet(item) {
  if (!activeCharacter || !item || !item.word) return;
  enqueueTabSync(activeCharacter.tab, 'updateProgress', {
    keywords: item.word,
    progress: formatSheetProgress(item),
    note: item.note || ''
  });
  updateSheetsSyncUI();
  if (isSheetsSyncConfigured() && navigator.onLine !== false) {
    flushPendingSync(activeCharacter.tab).then(r => {
      if (r.ok && r.flushed > 0) sheetsSyncStatus = 'synced';
      updateSheetsSyncUI();
    }).catch(() => {});
  }
}

function selectCharacter(charIdOrTab, { playFlash = true } = {}) {
  const char = getCharacterByTab(charIdOrTab) || getCharacterById(charIdOrTab);
  if (!char) return;

  unlockAudio();
  sfxPop();

  activeCharacter = char;
  try {
    const nextHash = `#pet=${encodeURIComponent(char.tab)}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  } catch (_) {}

  // Clear active vocabulary, quiz, and SRS session state BEFORE loading the selected character's tab
  vocab = [];
  questions = [];
  qIdx = 0;
  records = [];
  editingWordId = null;
  sessionXpAwardedIds.clear();
  sessionLeveledUpWordIds.clear();
  clearActiveSessionStorage();

  applyKidsTheme(char.theme, true, { skipSplash: true });
  vocab = loadVocabForCharacter(char);
  saveVocab(false);
  sheetsSyncStatus = isSheetsSyncConfigured() ? 'syncing' : 'local';
  updateSheetsSyncUI();

  const enterPetHome = () => {
    closeCharacterGate();
    document.body.classList.remove('is-study-active', 'home-drawer-open', 'kb-active');
    document.body.classList.add('is-home-hub');
    renderHomeHubUI();
    updateSheetsSyncUI();
    window.scrollTo({ top: 0, behavior: 'instant' });
    // Restore original full greeting/welcome intro animation with speech/dialogue
    playSplashIntro(true, { quickThemeSwitch: true });
  };

  // Ensure any secondary flash overlay is completely dismissed so only ONE intro ever mounts
  petFlashActive = false;
  clearPetFlashTimers();
  const flashEl = document.getElementById('pet-flash-intro');
  if (flashEl) {
    flashEl.classList.remove('is-enter', 'is-exit');
    flashEl.classList.add('is-hidden');
    flashEl.onclick = null;
  }

  // Flush any queued offline syncs across profiles on profile switch and sync this pet's tab only
  flushAllPendingSyncs();
  triggerCharacterSync(char.tab, { silent: true });

  // Single unified intro flow: Character Gate -> Original Spoken Greeting Intro -> Pet Home Hub
  enterPetHome();
}

// Wire runtime hooks into audio & mascot modules (zero circular imports)
configureAudio({
  isSoundEnabled: () => !(profile && profile.soundEnabled === false),
  getPreferredAccent: () => (profile && profile.ttsAccent === 'UK' ? 'UK' : 'US'),
  isIntroActive: () => splashActive || characterGateOpen || petFlashActive
});

configureMascot({
  getContext: () => ({
    questions,
    combo,
    streakCount: Number(profile.streakCount) || 0,
    splashActive: splashActive || characterGateOpen || petFlashActive,
    queueMode,
    hearts,
    heartsMode: Boolean(profile.heartsMode),
    currentMod: Number(questions[qIdx]?.mod) || 1,
    currentIsRetry: Boolean(questions[qIdx]?.isRetry)
  })
});

// ---- Helpers & Escaping ----
const escHtml = (s = '') => String(s)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function escapeRegExp(s = '') {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Flexible boundary regex supporting hyphens, apostrophes, and Chinese CJK characters
function buildWordBoundaryRegex(word, flags = 'gi') {
  const clean = String(word || '').trim();
  if (!clean) return null;
  const escaped = escapeRegExp(clean);
  if (isCjk(clean)) {
    return new RegExp(`()(${escaped})`, flags);
  }
  return new RegExp(`(^|[^A-Za-z0-9'’\\-])(${escaped})(?=$|[^A-Za-z0-9'’\\-])`, flags);
}

function transformSentenceWithWord(sentence, word, renderMatch) {
  const raw = String(sentence || '');
  const re = buildWordBoundaryRegex(word, 'gi');
  if (!re) return { html: escHtml(raw), matched: false };
  let matched = false;
  let out = '';
  let lastIdx = 0;
  let m;
  while ((m = re.exec(raw)) !== null) {
    matched = true;
    const prefix = m[1] || '';
    const found = m[2] || '';
    const matchStart = m.index + prefix.length;
    out += escHtml(raw.slice(lastIdx, matchStart));
    out += renderMatch(found);
    lastIdx = matchStart + found.length;
  }
  out += escHtml(raw.slice(lastIdx));
  return { html: out, matched };
}

function highlightWordHTML(sentence, word) {
  return transformSentenceWithWord(
    sentence,
    word,
    found => `<mark class="px-1.5 py-0.5 rounded-md bg-[#D2FF52] text-[#131313] font-extrabold not-italic border border-[#131313]/30">${escHtml(found)}</mark>`
  ).html;
}

function blankWordInSentence(sentence, word) {
  const res = transformSentenceWithWord(
    sentence,
    word,
    () => `<span class="inline-block px-3 py-0.5 mx-0.5 rounded-lg bg-[#D2FF52] border border-[#131313] font-mono font-bold text-[#131313]">_____</span>`
  );
  return res.matched
    ? res.html
    : `${res.html} <span class="inline-block px-3 py-0.5 rounded-lg bg-[#D2FF52] border border-[#131313] font-mono font-bold text-[#131313]">_____</span>`;
}

// Unicode-safe normalization helpers (supports both EN and ZH)
const normLetters = (s = '') => String(s).toLowerCase().replace(/[^a-z0-9\u3400-\u9fff\uf900-\ufaff]/g, '');
const normWord = (s = '') => String(s)
  .toLowerCase()
  .replace(/[’‘`]/g, "'")
  .replace(/[^a-z0-9\u3400-\u9fff\uf900-\ufaff\s'-]/g, '')
  .replace(/\s+/g, ' ')
  .trim();
const normSentence = (s = '') => {
  const raw = String(s).toLowerCase().replace(/[’‘`]/g, "'");
  if (isCjk(raw)) {
    return raw.replace(/[^a-z0-9\u3400-\u9fff\uf900-\ufaff]/g, '');
  }
  return raw
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

function showToast(msg) {
  const region = document.getElementById('toast-region');
  if (!region) return;
  const el = document.createElement('div');
  el.className = 'toast-item pointer-events-auto rounded-2xl bg-[#131313] text-white border-[1.5px] border-[#D2FF52] px-3.5 py-2 text-xs font-bold leading-snug shadow-lg stage-swap';
  el.textContent = msg;
  region.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 2800);
}

function shouldShowIpa(item) {
  if (!item || !item.ipa) return false;
  if (profile.kidMode) return false;
  return String(item.level || '').toUpperCase() === 'ADULT';
}

function renderItemIcon(icon, sizeClass = 'text-xl', showFallback = false) {
  const val = String(icon || '').trim();
  const fallbackHtml = `<span class="w-8 h-8 rounded-xl bg-white border border-[#131313]/30 text-[#131313] inline-flex items-center justify-center shrink-0" aria-hidden="true">${SVG_ICONS.fallbackWord}</span>`;
  if (!val) return showFallback ? fallbackHtml : '';
  if (/^https?:\/\//i.test(val)) {
    return `<span class="inline-flex items-center justify-center shrink-0"><img src="${escHtml(val)}" alt="" loading="lazy" class="w-8 h-8 rounded-lg object-cover border border-[#131313]/25" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='inline-flex';" /><span style="display:none" class="w-8 h-8 rounded-xl bg-white border border-[#131313]/30 text-[#131313] items-center justify-center" aria-hidden="true">${SVG_ICONS.fallbackWord}</span></span>`;
  }
  return `<span class="${sizeClass} leading-none shrink-0" aria-hidden="true">${escHtml(val.slice(0, 6))}</span>`;
}

// Single Clean Smart Speaker Button (1 tap = 1.0x, double-tap or long-press = 0.75x)
function renderSpeakerPair(text, lang = 'en', stopProp = false) {
  const l = lang === 'zh' ? 'zh' : 'en';
  return `
    <button type="button" data-smart-audio="custom" data-audio-text="${escHtml(text)}" data-audio-lang="${l}" data-audio-stop="${stopProp ? '1' : '0'}" data-no-tap-next="true"
      aria-label="Nghe (chạm 2 lần hoặc giữ để nghe chậm 0.75x)" title="Chạm: 1x · Chạm đúp/Giữ: 0.75x"
      class="smart-audio-trigger neo-btn-sm w-10 rounded-full bg-white border-[1.5px] border-[#131313] text-[#131313] inline-flex items-center justify-center cursor-pointer hover:bg-[#D2FF52]">
      ${SVG_ICONS.speaker(15)}
    </button>`;
}

// ---- Auto-Next Toggle & Persistence (Default ON, saved in localStorage) ----
function loadAutoNextSetting() {
  autoNextEnabled = loadAutoNextStorage();
  renderAutoNextButton();
}

function renderAutoNextButton() {
  const btn = document.getElementById('btn-auto-next');
  if (!btn) return;
  btn.setAttribute('aria-pressed', autoNextEnabled ? 'true' : 'false');
  btn.title = autoNextEnabled ? 'Auto-Next: BẬT' : 'Auto-Next: TẮT';
  btn.className = autoNextEnabled
    ? 'neo-btn-sm w-11 sm:w-9 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] flex items-center justify-center cursor-pointer transition-colors'
    : 'neo-btn-sm w-11 sm:w-9 rounded-full bg-[#F7F7F7] border-[1.5px] border-[#131313]/45 text-[#737373] flex items-center justify-center cursor-pointer transition-colors';
}

function toggleAutoNext() {
  sfxPop();
  autoNextEnabled = !autoNextEnabled;
  saveAutoNextStorage(autoNextEnabled);
  renderAutoNextButton();
  if (!autoNextEnabled) cancelAutoNextTimer();
  showToast(autoNextEnabled ? 'Auto-Next: BẬT' : 'Auto-Next: TẮT');
}

function cancelAutoNextTimer() {
  if (autoNextTimerId) {
    clearTimeout(autoNextTimerId);
    autoNextTimerId = null;
  }
  const track = document.getElementById('fb-auto-track');
  const bar = document.getElementById('fb-auto-bar');
  if (track) track.classList.add('hidden');
  if (bar) bar.classList.remove('is-running');
}

function flashSlowAudioBadge(el) {
  if (!el) return;
  el.querySelectorAll('.smart-audio-badge').forEach(b => b.remove());
  const badge = document.createElement('span');
  badge.className = 'smart-audio-badge';
  badge.textContent = '0.75x';
  el.appendChild(badge);
  setTimeout(() => badge.remove(), 860);
}

function resolveSmartAudioPayload(el) {
  const kind = el.getAttribute('data-smart-audio');
  const q = questions[qIdx];
  if (kind === 'custom') {
    return {
      text: el.getAttribute('data-audio-text') || '',
      lang: el.getAttribute('data-audio-lang') || 'en'
    };
  }
  if (!q || !q.item) return { text: '', lang: 'en' };
  const lang = q.item.lang || 'en';
  if (kind === 'example') return { text: q.item.example || q.item.word, lang };
  if (kind === 'word') return { text: q.item.word, lang };
  return { text: q.item.word, lang };
}

function initSmartAudioDelegation() {
  let holdTimer = null;
  let holdTarget = null;
  let holdFired = false;
  let startX = 0, startY = 0;
  let lastTapTarget = null;
  let lastTapTime = 0;

  const clearHold = () => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    holdTarget = null;
  };

  document.addEventListener('pointerdown', e => {
    const trg = e.target && e.target.closest ? e.target.closest('[data-smart-audio]') : null;
    if (!trg) return;
    holdFired = false;
    holdTarget = trg;
    startX = e.clientX;
    startY = e.clientY;
    clearTimeout(holdTimer);
    holdTimer = setTimeout(() => {
      if (holdTarget !== trg) return;
      holdFired = true;
      const payload = resolveSmartAudioPayload(trg);
      if (payload.text) {
        speak(payload.text, 0.75, payload.lang);
        flashSlowAudioBadge(trg);
      }
    }, 420);
  }, { passive: true });

  document.addEventListener('pointermove', e => {
    if (!holdTarget) return;
    if (Math.hypot(e.clientX - startX, e.clientY - startY) > 12) clearHold();
  }, { passive: true });

  document.addEventListener('pointerup', clearHold, { passive: true });
  document.addEventListener('pointercancel', clearHold, { passive: true });

  document.addEventListener('click', e => {
    const trg = e.target && e.target.closest ? e.target.closest('[data-smart-audio]') : null;
    if (!trg) return;
    if (trg.getAttribute('data-audio-stop') === '1') {
      e.stopPropagation();
    }
    if (holdFired) {
      holdFired = false;
      e.preventDefault();
      return;
    }
    const payload = resolveSmartAudioPayload(trg);
    if (!payload.text) return;
    const now = Date.now();
    if (lastTapTarget === trg && now - lastTapTime <= 340) {
      lastTapTime = 0;
      lastTapTarget = null;
      speak(payload.text, 0.75, payload.lang);
      pulseMascotSinging(1600);
      flashSlowAudioBadge(trg);
    } else {
      lastTapTarget = trg;
      lastTapTime = now;
      speak(payload.text, 1, payload.lang);
      pulseMascotSinging(1350);
    }
  });
}

// Kid Mode lightweight CSS Confetti burst inside #stage-card (60fps GPU only)
function launchKidStageConfetti() {
  const layer = document.getElementById('stage-confetti-layer');
  if (!layer) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  layer.innerHTML = '';
  const colors = ['#FFD84D', '#4D96FF', '#FF6FAE', '#FFEAF3', '#FFFFFF'];
  const frag = Array.from({ length: 18 }, (_, i) => {
    const dx = Math.round((Math.random() - 0.5) * 260);
    const dy = Math.round(-45 - Math.random() * 80);
    const rot = Math.round((Math.random() - 0.5) * 420);
    const dur = Math.round(720 + Math.random() * 340);
    const delay = Math.round(Math.random() * 90);
    const bg = colors[i % colors.length];
    const round = i % 2 === 0 ? '999px' : '3px';
    return `<span class="kid-confetti-dot" style="background:${bg};border-radius:${round};--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--dur:${dur}ms;animation-delay:${delay}ms"></span>`;
  }).join('');
  layer.innerHTML = frag;
  setTimeout(() => { if (layer) layer.innerHTML = ''; }, 1250);
}

// ---- AAA 3D-Depth 5-Beat Splash Intro: "Quản gia Ếch Đón VIP" (~3.05s, Runs on EVERY Load/Reload, Multi-Track Audio + 60fps FLIP) ----
function clearSplashTimers() {
  splashTimers.forEach(id => clearTimeout(id));
  splashTimers = [];
  splashRafIds.forEach(id => cancelAnimationFrame(id));
  splashRafIds = [];
  clearMascotLipSyncTimers();
  if (splashKeyHandler) {
    window.removeEventListener('keydown', splashKeyHandler, true);
    splashKeyHandler = null;
  }
}

function launchSplashConfetti(theme = 'default', extraHearts = false) {
  const layer = document.getElementById('splash-confetti-layer');
  if (!layer) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const palettes = {
    bibi: ['#FFF789', '#5F9EF4', '#B6D6FF', '#FFFFFF'],
    luna: ['#FFC9C9', '#FBC5C5', '#D3E281', '#E3F0B5', '#A5C858'],
    default: ['#B9C255', '#5798D7', '#FFFFFF', '#E6F1FA']
  };
  const colors = palettes[theme] || palettes.default;
  const ink = theme === 'luna' ? '#4A3B3C' : '#2E3440';
  const count = 20;
  layer.innerHTML = Array.from({ length: count }, (_, i) => {
    // Launch strictly along an outer ring (left/right & outer diagonals) so pieces NEVER cover mascot face or speech bubble
    const side = i % 2 === 0 ? 1 : -1;
    const spread = ((Math.floor(i / 2) / (count / 2 - 1)) - 0.5) * 1.65; // -0.82 rad to +0.82 rad around horizontal
    const angle = (side === 1 ? 0 : Math.PI) + spread * side + (Math.random() - 0.5) * 0.14;
    const startR = 66 + (i % 3) * 12;
    const endR = 138 + (i % 5) * 20;
    const sx = Math.round(Math.cos(angle) * startR);
    const sy = Math.round(Math.sin(angle) * startR * 0.72);
    const cx = Math.round(Math.cos(angle) * endR);
    const cy = Math.round(Math.sin(angle) * endR * 0.76);
    const cr = Math.round(side * (140 + (i % 4) * 45));
    const dur = 960 + (i % 4) * 100;
    const del = (i % 5) * 28;
    const bg = colors[i % colors.length];
    const kind = (theme === 'luna' || extraHearts) && i % 3 === 0
      ? 'heart'
      : i % 3 === 1
      ? 'star'
      : 'paper';

    const style = `--sx:${sx}px;--sy:${sy}px;--cx:${cx}px;--cy:${cy}px;--cr:${cr}deg;--cdur:${dur}ms;--cdel:${del}ms`;
    if (kind === 'heart') {
      return `<svg class="splash-conf-svg" width="17" height="17" viewBox="0 0 20 20" fill="none" style="${style}"><path d="M10 17 C10 17 3 12.2 3 7.5 C3 5 4.9 3.2 7.2 3.2 C8.5 3.2 9.5 4 10 5 C10.5 4 11.5 3.2 12.8 3.2 C15.1 3.2 17 5 17 7.5 C17 12.2 10 17 10 17 Z" fill="${bg}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
    }
    if (kind === 'star') {
      return `<svg class="splash-conf-svg" width="17" height="17" viewBox="0 0 20 20" fill="none" style="${style}"><path d="M10 2 L12.2 7.5 L18 10 L12.2 12.5 L10 18 L7.8 12.5 L2 10 L7.8 7.5 Z" fill="${bg}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
    }
    return `<svg class="splash-conf-svg" width="15" height="11" viewBox="0 0 16 12" fill="none" style="${style}"><path d="M2 2 L14 1 L15 9 L1 11 Z" fill="${bg}" stroke="${ink}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  }).join('');
}

function runAppStaggerReveal() {
  const items = document.querySelectorAll('.app-reveal-item');
  if (!items.length) return;
  items.forEach(el => {
    el.classList.remove('stagger-in', 'is-stagger-reveal');
  });
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  void document.body.offsetWidth;
  items.forEach(el => el.classList.add('is-stagger-reveal'));
  setTimeout(() => {
    items.forEach(el => el.classList.remove('is-stagger-reveal'));
  }, 620);
}

function finishSplashOverlay(triggerReveal = false, stopAudio = false) {
  try {
    clearSplashTimers();
    if (stopAudio) stopSplashAudio();
  } catch (_) {}
  splashActive = false;
  document.documentElement.classList.remove('splash-pending');

  const overlay = document.getElementById('splash-intro');
  const frogWrap = document.getElementById('splash-frog-wrap');
  const frogSlot = document.getElementById('splash-frog-slot');
  const confLayer = document.getElementById('splash-confetti-layer');
  const dock = document.getElementById('global-mascot-dock');

  try {
    if (dock) {
      dock.style.opacity = '';
      dock.style.pointerEvents = '';
    }
    if (frogWrap) {
      frogWrap.style.transform = '';
      frogWrap.style.opacity = '';
      frogWrap.style.willChange = 'auto';
    }
    if (frogSlot) frogSlot.innerHTML = '';
    if (confLayer) confLayer.innerHTML = '';
  } finally {
    if (overlay) {
      overlay.onclick = null;
      overlay.classList.remove(...SPLASH_STAGE_CLASSES);
      overlay.classList.add('is-hidden');
      overlay.style.opacity = '0';
      overlay.style.visibility = 'hidden';
      overlay.style.display = 'none';
      overlay.style.pointerEvents = 'none';
    }
  }

  try {
    mascotGreetBounce();
    if (isMobileMascotDocked()) {
      showMascotBubble(pickMascotLine('start', { blendLateNight: true }), 4200);
    }
    if (triggerReveal) runAppStaggerReveal();
  } catch (_) {}
}

function skipSplashIntro() {
  if (!splashActive) {
    const overlay = document.getElementById('splash-intro');
    if (overlay && !overlay.classList.contains('is-hidden')) {
      finishSplashOverlay(false, true);
    }
    return;
  }
  finishSplashOverlay(true, true);
}

function playSplashIntro(isReplay = false, { quickThemeSwitch = false } = {}) {
  const overlay = document.getElementById('splash-intro');
  const frogWrap = document.getElementById('splash-frog-wrap');
  const frogSlot = document.getElementById('splash-frog-slot');
  const bubbleTag = document.getElementById('splash-bubble-tag');
  const bubbleTxt = document.getElementById('splash-bubble-txt');
  const confLayer = document.getElementById('splash-confetti-layer');
  const dock = document.getElementById('global-mascot-dock');
  if (!overlay) {
    document.documentElement.classList.remove('splash-pending');
    return;
  }

  try {
    // Enforce single active intro: never mount secondary flash overlay alongside greeting intro
    petFlashActive = false;
    clearPetFlashTimers();
    const flashEl = document.getElementById('pet-flash-intro');
    if (flashEl) {
      flashEl.classList.remove('is-enter', 'is-exit');
      flashEl.classList.add('is-hidden');
      flashEl.onclick = null;
    }

    clearAutoSpeakTimer();
    clearSplashTimers();
    stopSplashAudio();
    hideMascotBubble();
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    splashActive = true;

    if (isReplay) unlockAudio();
    else ensureAudioCtx();

    if (dock) {
      dock.style.opacity = '0';
      dock.style.pointerEvents = 'none';
    }

    overlay.onclick = () => skipSplashIntro();
    overlay.style.display = 'flex';
    overlay.style.visibility = 'visible';
    overlay.style.opacity = '1';
    overlay.style.pointerEvents = 'auto';
    overlay.classList.remove('is-hidden', ...SPLASH_STAGE_CLASSES);
    document.documentElement.classList.remove('splash-pending');
    if (frogWrap) {
      frogWrap.style.transform = '';
      frogWrap.style.opacity = '';
    }
    if (confLayer) confLayer.innerHTML = '';

    const theme = rewards.selectedTheme || 'bibi';
    const welcomeEntry = POST_SELECT_WELCOME_LINES[theme] || POST_SELECT_WELCOME_LINES.bibi;
    if (bubbleTag) {
      bubbleTag.textContent = theme === 'bibi' ? 'HI BỐI!' : theme === 'luna' ? 'HI SURI!' : theme === 'paimon' ? 'HI RIO!' : 'HI BO!';
    }
    if (bubbleTxt) {
      bubbleTxt.textContent = welcomeEntry.display;
    }
    if (frogSlot) {
      frogSlot.innerHTML = renderFrogMascot('ready', 'splash-', 'idle');
    }

    // Capture-phase keydown intercepts Space/Enter/Escape so quiz shortcuts underneath NEVER fire
    splashKeyHandler = e => {
      if (!splashActive) return;
      if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        skipSplashIntro();
      }
    };
    window.addEventListener('keydown', splashKeyHandler, true);

    // Hard failsafe timer (4.4s): Splash Intro can NEVER stay stuck on screen
    splashTimers.push(setTimeout(() => {
      if (splashActive || (overlay && !overlay.classList.contains('is-hidden'))) {
        finishSplashOverlay(false, false);
      }
    }, 4400));

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      overlay.classList.add('is-b1', 'is-b2', 'is-b3-bubble', 'is-b4');
      splashTimers.push(setTimeout(() => {
        if (!splashActive) return;
        overlay.classList.add('is-exiting', 'is-fading');
      }, 1300));
      splashTimers.push(setTimeout(() => finishSplashOverlay(true, false), 1750));
      return;
    }

    // Full Cinematic Lighting & Entrance Sequence (~3.35s full / ~2.5s theme switch):
    // 0.0s Sunburst & Glow | 0.14s Mascot Leap | 0.36s Landing Ring + Confetti | 0.48s Bubble + Beam + Voice
    // 0.65s Giant Cute "4Lingo" flies up below mascot | Hold ~1.55s | 2.8s Clean unified fade-out (ZERO double mascot!)
    const tBeat2  = quickThemeSwitch ? 100 : 140;
    const tLand   = quickThemeSwitch ? 280 : 360;
    const tBubble = quickThemeSwitch ? 380 : 480;
    const tTitle  = quickThemeSwitch ? 500 : 640;
    const tExit   = quickThemeSwitch ? 2020 : 2760;
    const tDone   = quickThemeSwitch ? 2500 : 3320;

    // Beat 1 (0ms): Rotating Sunburst, Radial Glow & Floating Clouds/Motifs
    void overlay.offsetWidth;
    overlay.classList.add('is-b1');
    if (!quickThemeSwitch) playSplashCue1();

    // Beat 2: Bouncy Mascot Leap into Center Spotlight
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      overlay.classList.add('is-b2');
      playSplashCue2();
    }, tBeat2));

    // Landing: Hand-Drawn Ink Shockwave + 360° Sparkle/Heart Confetti
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      overlay.classList.add('is-landed');
      launchSplashConfetti(theme, theme === 'luna');
      if (!quickThemeSwitch) playSplashCue3();
    }, tLand));

    // Beat 3: Greeting Bubble + Sweeping Light Beam + Speed-Lines + Warm Jingle & Intro Voice
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      overlay.classList.add('is-b3-bubble', 'is-b3', 'is-b3-bow');
      if (frogSlot) {
        const variant = theme === 'bibi' ? 'happy' : 'wink';
        frogSlot.innerHTML = renderFrogMascot('combo', 'splash-', variant);
        const svg = frogSlot.querySelector('.frog-svg');
        if (svg) triggerMascotLipSync(svg, 5, 110);
      }
      playSplashJingle3Track();
      playIntroVoiceGreeting(theme, isReplay || quickThemeSwitch);
      if (quickThemeSwitch) {
        launchFireworks({ theme, intensity: 'mini' });
      }
    }, tBubble));

    // Beat 4: Giant Cute Plump "4Lingo" Flies Up Below Mascot + Sparkles (holds clearly ~1.5s+)
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      overlay.classList.add('is-b4');
      sfxPop();
    }, tTitle));

    // Clean Unified Exit (entire Splash fades out cleanly together — ZERO lingering mascot over Daily Goal!)
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      if (confLayer) confLayer.innerHTML = '';
      overlay.classList.add('is-exiting', 'is-fading');
      runAppStaggerReveal();
    }, tExit));

    // Complete unmount & hide (display:none; visibility:hidden; opacity:0; pointer-events:none)
    splashTimers.push(setTimeout(() => {
      if (!splashActive) return;
      finishSplashOverlay(false, false);
    }, tDone));
  } catch (err) {
    console.error('[4Lingo Splash Fallback]', err);
    finishSplashOverlay(false, true);
  }
}

// ---- Queue Pills, Settings Drawer & Profile UI ----
function updateQueuePills() {
  const lvl = document.getElementById('level-filter')?.value || 'ALL';
  const tag = document.getElementById('tag-filter')?.value || 'ALL';
  const lang = profile.langFilter || 'ALL';
  const todayCount = getDueWords(vocab, lvl, tag, lang).length;
  const weakCount = getWeakWords(vocab, lvl, tag, lang).length;

  const wCnt = document.getElementById('weak-cnt');
  if (wCnt) wCnt.textContent = weakCount;

  const pToday = document.getElementById('pill-today');
  const todayLbl = document.getElementById('today-cta-label');
  const pWeak = document.getElementById('pill-weak');
  if (todayLbl) {
    if (queueMode === 'TODAY') {
      todayLbl.innerHTML = `ĐANG ÔN · <span id="today-cnt">${todayCount}</span> TỪ`;
    } else if (todayCount > 0) {
      todayLbl.innerHTML = `ÔN NGAY · <span id="today-cnt">${todayCount}</span> TỪ`;
    } else {
      todayLbl.innerHTML = `XONG · <span id="today-cnt">0</span> TỪ`;
    }
  } else {
    const tCnt = document.getElementById('today-cnt');
    if (tCnt) tCnt.textContent = todayCount;
  }
  if (pToday) {
    pToday.className = queueMode === 'TODAY'
      ? 'neo-btn-sm inline-flex items-center gap-1 px-2.5 sm:px-3.5 rounded-full bg-[#131313] border-[1.5px] border-[#131313] text-[#D2FF52] text-[11px] sm:text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap'
      : todayCount > 0
      ? 'neo-btn-sm inline-flex items-center gap-1 px-2.5 sm:px-3.5 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] text-[11px] sm:text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap'
      : 'neo-btn-sm inline-flex items-center gap-1 px-2.5 sm:px-3.5 rounded-full bg-white border-[1.5px] border-[#131313] text-[#131313] text-[11px] sm:text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap hover:bg-[#D2FF52]';
  }
  if (pWeak) {
    pWeak.className = queueMode === 'WEAK'
      ? 'neo-btn-sm inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-full bg-[#1C46F5] border-[1.5px] border-[#131313] text-white text-[11px] sm:text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap'
      : 'neo-btn-sm inline-flex items-center gap-1 px-2.5 sm:px-3 rounded-full bg-white border-[1.5px] border-[#131313] text-[#131313] text-[11px] sm:text-xs font-extrabold cursor-pointer tabular-nums whitespace-nowrap hover:bg-[#D2FF52]';
  }

  const langPill = document.getElementById('pill-lang-active');
  const langTxt = document.getElementById('pill-lang-txt');
  if (langPill) {
    if (lang !== 'ALL') {
      if (langTxt) langTxt.textContent = lang.toUpperCase();
      langPill.classList.remove('hidden');
      langPill.classList.add('inline-flex');
    } else {
      langPill.classList.add('hidden');
      langPill.classList.remove('inline-flex');
    }
  }
}

function toggleQueueMode(mode) {
  sfxPop();
  queueMode = queueMode === mode ? 'ALL' : mode;
  updateQueuePills();
  startSession();
}

function renderHearts() {
  const wrap = document.getElementById('hearts-wrap');
  if (!wrap) return;
  if (!profile.heartsMode) {
    wrap.innerHTML = '';
    return;
  }
  const activeColor = rewards.selectedTheme === 'luna' ? '#FF6FAE' : '#F59E0B';
  const inactiveColor = rewards.selectedTheme === 'luna' ? 'rgba(90,58,74,0.28)' : 'rgba(74,59,31,0.28)';
  wrap.innerHTML = Array.from({ length: 5 }, (_, i) => {
    const active = i < hearts;
    return `<svg width="12" height="12" viewBox="0 0 24 24" fill="${active ? activeColor : 'none'}" stroke="${active ? activeColor : inactiveColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`;
  }).join('');
}

function applyKidModeUI() {
  const on = Boolean(profile.kidMode);
  document.body.classList.toggle('kid-mode', on);
  const pill = document.getElementById('kid-active-pill');
  if (pill) {
    pill.classList.toggle('hidden', !on);
    pill.classList.toggle('inline-flex', on);
  }
  const toggle = document.getElementById('set-kid-toggle');
  if (toggle) toggle.checked = on;
}

function setKidMode(enabled) {
  sfxPop();
  profile.kidMode = Boolean(enabled);
  saveProfileStorage(profile);
  applyKidModeUI();
  showToast(profile.kidMode ? 'Kid Mode: BẬT' : 'Kid Mode: TẮT');
}

function toggleKidMode() {
  setKidMode(!profile.kidMode);
}

function setSoundEnabled(enabled) {
  profile.soundEnabled = Boolean(enabled);
  saveProfileStorage(profile);
  if (profile.soundEnabled) sfxPop();
  showToast(profile.soundEnabled ? 'Âm thanh: BẬT' : 'Âm thanh: TẮT');
}

function renderTtsAccentButtons() {
  const cur = getPreferredAccent();
  ['US', 'UK'].forEach(acc => {
    const btn = document.getElementById(`accent-btn-${acc}`);
    if (!btn) return;
    btn.className = cur === acc
      ? 'min-h-[34px] px-2.5 text-xs font-extrabold cursor-pointer bg-[#131313] text-[#D2FF52]'
      : 'min-h-[34px] px-2.5 text-xs font-extrabold cursor-pointer bg-white text-[#131313] hover:bg-[#F7F7F7]';
  });
}

function setTtsAccent(accent) {
  sfxPop();
  profile.ttsAccent = accent === 'UK' ? 'UK' : 'US';
  saveProfileStorage(profile);
  renderTtsAccentButtons();
  prefetchDictionaryAudio('water', 'en', profile.ttsAccent);
  prefetchUpcomingWords(questions, qIdx);
  showToast(`Giọng đọc: ${profile.ttsAccent}`);
}

function previewTtsAccent() {
  speak('water', 1, 'en');
}

function setHeartsMode(enabled) {
  sfxPop();
  profile.heartsMode = Boolean(enabled);
  if (profile.heartsMode && hearts <= 0) hearts = 5;
  saveProfileStorage(profile);
  renderHearts();
}

function renderLangFilterButtons() {
  const cur = profile.langFilter || 'ALL';
  ['ALL', 'en', 'zh'].forEach(k => {
    const btn = document.getElementById(`lang-flt-${k}`);
    if (!btn) return;
    btn.className = cur === k
      ? 'neo-btn-sm rounded-xl text-xs font-extrabold cursor-pointer bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313]'
      : 'neo-btn-sm rounded-xl text-xs font-extrabold cursor-pointer bg-white text-[#131313] border-[1.5px] border-[#131313]';
  });
}

function setLangFilter(lang) {
  sfxPop();
  profile.langFilter = (lang === 'en' || lang === 'zh') ? lang : 'ALL';
  saveProfileStorage(profile);
  renderLangFilterButtons();
  updateQueuePills();
  startSession();
}

function openSettingsDrawer() {
  sfxPop();
  if (typeof silentBoot === 'undefined' || !silentBoot) {
    document.body.classList.remove('is-home-hub');
  }
  document.body.classList.add('is-study-active');
  document.body.classList.remove('home-drawer-open');
  const homeToggleBtn = document.getElementById('btn-toggle-home-card');
  if (homeToggleBtn) {
    homeToggleBtn.setAttribute('aria-expanded', 'false');
    homeToggleBtn.innerHTML = '<span>Hồ sơ</span>';
  }
  setMascotMode('study');
  mascotGreetBounce();
  const nameInp = document.getElementById('pf-name-input');
  const goalInp = document.getElementById('pf-daily-goal-input');
  const modeSel = document.getElementById('pf-daily-mode-select');
  const heartsChk = document.getElementById('pf-hearts-toggle');
  const kidChk = document.getElementById('set-kid-toggle');
  const sfxChk = document.getElementById('set-sfx-toggle');
  if (nameInp) nameInp.value = profile.name || 'Lâm Vũ';
  if (goalInp) goalInp.value = profile.dailyGoal || 20;
  if (modeSel) modeSel.value = profile.dailyGoalMode || 'questions';
  if (heartsChk) heartsChk.checked = Boolean(profile.heartsMode);
  if (kidChk) kidChk.checked = Boolean(profile.kidMode);
  if (sfxChk) sfxChk.checked = profile.soundEnabled !== false;
  document.getElementById('ios-audio-tip')?.classList.toggle('hidden', !isIosDevice());
  renderLangFilterButtons();
  renderTtsAccentButtons();
  renderProfile();
  openAnimatedModal('settings-drawer');
}

function closeSettingsDrawer() {
  sfxPop();
  closeAnimatedModal('settings-drawer');
}

function getDisplayStudentName() {
  const theme = rewards?.selectedTheme || 'bibi';
  if (theme === 'bibi') return 'Bối';
  if (theme === 'luna') return 'Suri';
  if (theme === 'paimon') return 'Rio';
  return 'Bo';
}

function renderProfile() {
  ensureDailyRollover(profile);
  const name = getDisplayStudentName();
  const { lv, label, totalPoints, pct, remaining } = getActiveLevelInfo();

  const ftName = document.getElementById('ft-name');
  if (ftName) ftName.textContent = name.toUpperCase();
  const repName = document.getElementById('rep-name');
  if (repName) repName.textContent = name.toUpperCase();
  const lvBadge = document.getElementById('lv-rank-badge');
  if (lvBadge) lvBadge.textContent = `Lv. ${lv}`;
  const pfPopRank = document.getElementById('pf-pop-rank');
  if (pfPopRank) pfPopRank.textContent = label.toUpperCase();
  const repRank = document.getElementById('rep-rank');
  if (repRank) repRank.textContent = label;
  const pfXpInfo = document.getElementById('pf-xp-info');
  if (pfXpInfo) pfXpInfo.textContent = `${totalPoints} XP`;
  const pfRankBar = document.getElementById('pf-rank-bar');
  if (pfRankBar) pfRankBar.style.transform = `scaleX(${Math.max(0, Math.min(1, pct / 100))})`;
  const pfNext = document.getElementById('pf-rank-next-txt');
  if (pfNext) pfNext.textContent = lv >= 99 ? 'MAX LEVEL' : `${remaining} XP lên Lv. ${lv + 1}`;
  const pfStreak = document.getElementById('pf-streak-info');
  if (pfStreak) pfStreak.textContent = `${profile.streakCount || 0}D`;

  const streakTxt = document.getElementById('streak-txt');
  if (streakTxt) streakTxt.textContent = `${profile.streakCount || 0}D`;

  // Sync Cozy Notebook Profile & Hand-Drawn Progress Ring
  const nbName = document.getElementById('nb-student-name');
  if (nbName) nbName.textContent = name;
  const nbRank = document.getElementById('nb-rank-pill');
  if (nbRank) nbRank.textContent = `Lv. ${lv}`;
  const nbStreak = document.getElementById('nb-streak-val');
  if (nbStreak) nbStreak.textContent = `${profile.streakCount || 0} ngày`;

  const goalTarget = Math.max(1, Number(profile.dailyGoal) || 20);
  const dailyPct = Math.min(100, Math.round(((Number(profile.dailyDone) || 0) / goalTarget) * 100));
  const ringEl = document.getElementById('nb-progress-ring');
  if (ringEl) {
    const circ = 110;
    ringEl.setAttribute('stroke-dashoffset', String(Math.round(circ - (circ * dailyPct) / 100)));
  }
  const pctEl = document.getElementById('nb-progress-pct');
  if (pctEl) pctEl.textContent = `${dailyPct}%`;
  const totalXpEl = document.getElementById('total-xp-pill');
  if (totalXpEl) totalXpEl.textContent = `${totalPoints} XP`;

  renderHearts();
  updateQueuePills();
  renderHomeHubUI();
}

// ---- Welcome / Home Hub (Postcard Profile + Streak + Spiral Notebook Achievements) ----
const ALL_STUDY_MODS = [1, 2, 3, 5, 7, 8, 9, 10, 11];
let enabledStudyMods = [...ALL_STUDY_MODS];

function renderStudyFilterSheetUI() {
  const lvl = document.getElementById('level-filter')?.value || 'ALL';
  const tag = document.getElementById('tag-filter')?.value || 'ALL';
  const lang = profile.langFilter || 'ALL';
  const dueCnt = getDueWords(vocab, lvl, tag, lang).length;
  const weakCnt = getWeakWords(vocab, lvl, tag, lang).length;

  const sToday = document.getElementById('sheet-today-cnt');
  if (sToday) sToday.textContent = `(${dueCnt})`;
  const sWeak = document.getElementById('sheet-weak-cnt');
  if (sWeak) sWeak.textContent = `(${weakCnt})`;

  document.querySelectorAll('.sheet-q-btn').forEach(b => {
    b.classList.toggle('is-active', (b.dataset.queue || 'ALL') === queueMode);
  });
  document.querySelectorAll('.sheet-mod-chip').forEach(b => {
    const m = Number(b.dataset.mod);
    b.classList.toggle('is-active', enabledStudyMods.includes(m));
  });
}

function openStudyFilterSheet() {
  renderStudyFilterSheetUI();
  const el = document.getElementById('study-filter-sheet');
  if (el) {
    el.style.display = '';
    el.style.pointerEvents = '';
    el.classList.remove('hidden');
    sfxPop();
  }
}

function closeStudyFilterSheet() {
  const el = document.getElementById('study-filter-sheet');
  if (el) {
    el.classList.add('hidden');
    el.style.display = 'none';
    el.style.pointerEvents = 'none';
  }
}

function refreshSessionQueueInPlace() {
  clearAutoSpeakTimer();
  cancelAutoNextTimer();
  try { stopAllSpeech(); } catch (_) {}
  stopRecordingCleanup();

  const newList = buildSessionList();
  if (!newList.length) {
    showToast(queueMode === 'TODAY' ? 'Hôm nay không có từ đến hạn!' : (queueMode === 'WEAK' ? 'Chưa có từ yếu nào!' : 'Chưa có từ phù hợp!'));
    if (queueMode !== 'ALL') {
      queueMode = 'ALL';
      updateQueuePills();
      renderStudyFilterSheetUI();
    }
    return;
  }

  // Keep current XP, hearts, score, combo, elapsed & answered records intact!
  questions = newList;
  qIdx = 0;
  updateQueuePills();
  renderStudyFilterSheetUI();
  if (!document.body.classList.contains('is-home-hub') && questions.length > 0) {
    renderQ();
  }
  saveActiveSession();
}

function renderHomeHubUI() {
  const hub = document.getElementById('home-hub');
  if (!hub) return;
  const theme = rewards.selectedTheme || 'bibi';
  const name = getDisplayStudentName();
  const { lv, totalPoints } = getActiveLevelInfo();
  const learnedCount = vocab.filter(v => (Number(v.srs) || 1) >= 2).length;
  const totalCount = vocab.length;
  const streakState = loadStreakStorage(profile);
  profile.streakCount = streakState.currentStreak;
  const streak = streakState.currentStreak;
  const goalTarget = Math.max(1, Number(profile.dailyGoal) || 20);
  const dailyDone = Number(profile.dailyDone) || 0;
  const dailyPct = Math.min(100, Math.round((dailyDone / goalTarget) * 100));
  const dueCount = getDueWords(vocab, 'ALL', 'ALL', 'ALL').length;

  const miniLogo = document.getElementById('hub-mini-logo');
  if (miniLogo) miniLogo.innerHTML = renderBrandIconSvg(theme, 24);

  const taskIcon = document.getElementById('hub-task-icon');
  if (taskIcon) taskIcon.innerHTML = renderBrandIconSvg(theme, 32);

  const hlArt = document.getElementById('hub-highlight-art');
  if (hlArt) hlArt.innerHTML = renderBrandIconSvg(theme, 52);

  const mascotSlot = document.getElementById('hub-mascot-slot');
  if (mascotSlot) {
    mascotSlot.innerHTML = renderFrogMascot('ready', 'hub-', 'wave');
  }

  const nameEl = document.getElementById('hub-student-name');
  if (nameEl) nameEl.textContent = name;
  const lvEl = document.getElementById('hub-level-pill');
  if (lvEl) lvEl.textContent = `Lv. ${lv}`;
  const wordsEl = document.getElementById('hub-words-stat');
  if (wordsEl) wordsEl.textContent = `${learnedCount} / ${totalCount} words`;
  const quoteEl = document.getElementById('hub-mascot-quote');
  if (quoteEl) quoteEl.innerHTML = formatBilingualLineHtml(pickMascotLine('ready', { blendLateNight: false }));

  const streakEl = document.getElementById('hub-streak-count');
  if (streakEl) streakEl.innerHTML = `${ICONS.flame(15)}<span>${streak}d Streak</span>`;

  const goalTxt = document.getElementById('hub-daily-goal-txt');
  if (goalTxt) goalTxt.textContent = `${dailyDone} / ${goalTarget} today`;
  const goalFill = document.getElementById('hub-daily-goal-fill');
  if (goalFill) goalFill.style.transform = `scaleX(${dailyPct / 100})`;
  const dueHint = document.getElementById('hub-due-hint');
  if (dueHint) dueHint.textContent = `${dueCount} due today · ${dueCount} từ đến hạn`;
  const xpHint = document.getElementById('hub-xp-hint');
  if (xpHint) xpHint.textContent = `${totalPoints} XP`;
  const weakCount = getWeakWords(vocab, 'ALL', 'ALL', 'ALL').length;
  const hubTodayCnt = document.getElementById('hub-today-cnt');
  if (hubTodayCnt) hubTodayCnt.textContent = String(dueCount);
  const hubWeakCnt = document.getElementById('hub-weak-cnt');
  if (hubWeakCnt) hubWeakCnt.textContent = String(weakCount);

  const hubGotSub = document.getElementById('hub-got-sub');
  const hubGotEnergy = document.getElementById('hub-got-energy');
  if (hubGotSub) {
    const recs = loadTowerRecords();
    const best = recs.floors || 0;
    hubGotSub.textContent = totalCount === 0
      ? 'Nạp từ để chơi'
      : `Best: ${best} floors`;
  }
  if (hubGotEnergy) {
    hubGotEnergy.innerHTML = formatChickBadgeHtml();
  }

  const startLbl = document.getElementById('hub-start-label');
  const startSub = document.getElementById('hub-start-sub');
  if (startLbl) startLbl.textContent = totalCount === 0 ? 'Add Words' : 'Start Learning';
  if (startSub) {
    startSub.textContent = totalCount === 0
      ? 'Nạp từ mới để bắt đầu học'
      : (dueCount > 0 ? `Bắt đầu học · ${dueCount} từ đến hạn` : `Bắt đầu học · ${learnedCount}/${totalCount} từ đã nhớ`);
  }

  // Per-Theme Subtle Postcard Corner Doodles
  const doodlesEl = document.getElementById('hub-theme-doodles');
  if (doodlesEl) {
    if (theme === 'default') {
      doodlesEl.innerHTML = `
        <svg class="absolute bottom-2 right-3" width="54" height="32" viewBox="0 0 54 32" fill="none">
          <path d="M8 22 C8 12 22 8 34 12 C44 15 48 22 44 26 C38 30 16 30 8 22 Z" fill="#B9C255" stroke="currentColor" stroke-width="1.8"/>
          <path d="M26 20 L42 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M4 28 Q16 25 28 28 T50 28" stroke="currentColor" stroke-width="1.4" stroke-dasharray="3 3" stroke-linecap="round"/>
        </svg>`;
    } else if (theme === 'bibi') {
      doodlesEl.innerHTML = `
        <svg class="absolute bottom-2 right-3" width="52" height="36" viewBox="0 0 52 36" fill="none">
          <path d="M12 6 L14 11 L19 13 L14 15 L12 20 L10 15 L5 13 L10 11 Z" fill="#FFF789" stroke="currentColor" stroke-width="1.6"/>
          <path d="M28 28 L44 12 L48 16 L32 32 L25 34 Z" fill="#B6D6FF" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
        </svg>`;
    } else if (theme === 'paimon') {
      doodlesEl.innerHTML = `
        <svg class="absolute bottom-2 right-3" width="56" height="36" viewBox="0 0 56 36" fill="none">
          <path d="M12 28 C8 16, 20 8, 28 15 C22 17, 18 23, 21 30 Z" fill="#F8E6A0" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
          <path d="M40 8 L42.5 14 L49 15 L44 19 L45.5 25 L40 21.5 L34.5 25 L36 19 L31 15 L37.5 14 Z" fill="#86C5FF" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>`;
    } else {
      doodlesEl.innerHTML = `
        <svg class="absolute bottom-2 right-3" width="56" height="36" viewBox="0 0 56 36" fill="none">
          <path d="M14 26 C14 26 7 21 7 16.5 C7 14.2 8.8 12.6 11 12.6 C12.3 12.6 13.4 13.3 14 14.3 C14.6 13.3 15.7 12.6 17 12.6 C19.2 12.6 21 14.2 21 16.5 C21 21 14 26 14 26 Z" fill="#FFC9C9" stroke="currentColor" stroke-width="1.6"/>
          <path d="M30 28 H47 A6 6 0 0 0 48 16.2 A7.5 7.5 0 0 0 34 15 A5.5 5.5 0 0 0 30 28 Z" fill="#FFFFFF" stroke="currentColor" stroke-width="1.6"/>
        </svg>`;
    }
  }

  // 3-Column Spiral Notebook Featured Achievements (Tap any -> Trophy Cabinet)
  const badgesGrid = document.getElementById('hub-badges-grid');
  if (badgesGrid) {
    const chicks = Number(rewards.chicksCollected) || 0;
    const trophies = Number(rewards.trophiesCount) || 0;
    const featured = [
      {
        title: 'Gà Con',
        sub: `${chicks}/10`,
        unlocked: chicks > 0,
        icon: renderBrandIconSvg('bibi', 34)
      },
      {
        title: 'Cúp Vàng',
        sub: `${trophies} cúp`,
        unlocked: trophies > 0,
        icon: renderMedalSvg(34, false)
      },
      {
        title: 'Chăm Chỉ',
        sub: `${streak} ngày`,
        unlocked: streak > 0,
        icon: `<svg width="32" height="32" viewBox="0 0 32 32" fill="none"><path d="M16 4 L19.4 11.2 L27 12.3 L21.5 17.7 L22.8 25.3 L16 21.7 L9.2 25.3 L10.5 17.7 L5 12.3 L12.6 11.2 Z" fill="var(--hub-accent)" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`
      }
    ];
    badgesGrid.innerHTML = featured.map(b => `
      <button type="button" data-action="open-rewards" class="hub-badge-card ${b.unlocked ? '' : 'is-locked'}">
        <div class="w-10 h-10 flex items-center justify-center">${b.unlocked ? b.icon : '<span class="neo-display text-[22px] opacity-45">?</span>'}</div>
        <div class="text-[11.5px] font-extrabold leading-tight">${b.title}</div>
        <div class="text-[10.5px] font-bold opacity-75 tabular-nums">${b.sub}</div>
      </button>
    `).join('');
  }
}

function exitToHomeHub() {
  clearAutoSpeakTimer();
  cancelAutoNextTimer();
  stopSplashAudio();
  try { stopAllSpeech(); } catch (_) {}
  stopRecordingCleanup();
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  saveActiveSession();
  saveVocab(false);
  saveProfileStorage(profile);

  document.body.classList.remove('is-study-active', 'home-drawer-open', 'kb-active');
  document.body.classList.add('is-home-hub');
  renderHomeHubUI();
  sfxPop();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function enterStudyFromHomeHub() {
  sfxPop();
  if (!vocab.length) {
    showToast('Kho từ đang trống — hãy thêm từ mới để bắt đầu học nhé!');
    openDrawer(true);
    return;
  }
  document.body.classList.remove('is-home-hub');
  if (!Array.isArray(questions) || !questions.length || qIdx >= questions.length) {
    startSession();
  } else {
    document.body.classList.add('is-study-active');
    startSessionTimerFromElapsed();
    renderQ();
  }
}

function renderTagFilterDropdown() {
  const sel = document.getElementById('tag-filter');
  if (!sel) return;
  const prev = sel.value || 'ALL';
  const tags = [...new Set(vocab.map(v => v.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  sel.innerHTML = `<option value="ALL">Mọi Tag</option>` + tags.map(t =>
    `<option value="${escHtml(t)}" ${t === prev ? 'selected' : ''}>${escHtml(t)}</option>`
  ).join('');
  if (prev !== 'ALL' && !tags.includes(prev)) sel.value = 'ALL';
}

function saveProfile() {
  sfxPop();
  profile.name = (document.getElementById('pf-name-input')?.value || 'Lâm Vũ').trim() || 'Lâm Vũ';
  const gVal = Math.max(5, Math.min(500, Number(document.getElementById('pf-daily-goal-input')?.value) || 20));
  profile.dailyGoal = gVal;
  profile.dailyGoalMode = document.getElementById('pf-daily-mode-select')?.value === 'xp' ? 'xp' : 'questions';
  profile.heartsMode = Boolean(document.getElementById('pf-hearts-toggle')?.checked);
  if (profile.heartsMode && hearts <= 0) hearts = 5;
  saveProfileStorage(profile);
  renderProfile();
  sfxOk();
  showToast('Đã lưu hồ sơ.');
}

function loadState() {
  profile = loadProfileStorage();
  if (profile.langFilter === 'zh') {
    profile.langFilter = 'ALL';
    saveProfileStorage(profile);
  }
  rewards = loadRewardsStorage();
  applyKidsTheme(rewards.selectedTheme, false);
  renderRewardsUI();
  applyKidModeUI();
  renderLangFilterButtons();
  renderTtsAccentButtons();

  vocab = loadVocabStorage();
  saveVocab(false);
  renderProfile();
}

// ---- 60fps GPU-Only Themed Ambient Layer (Ferb / BiBi / Luna / Paimon) ----
function renderMascotAmbient(theme = 'bibi') {
  const layer = document.getElementById('mascot-ambient-layer');
  if (!layer) return;
  const isMob = window.innerWidth <= 768;

  if (theme === 'default') {
    const petalSvg = `<svg width="16" height="12" viewBox="0 0 16 12" fill="none"><path d="M1 6C4 1 11 1 15 6C11 11 4 11 1 6Z" fill="#FFD1DC"/></svg>`;
    const sparkSvg = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M7 1L8.4 5.6L13 7L8.4 8.4L7 13L5.6 8.4L1 7L5.6 5.6Z" fill="#FFFBE0"/></svg>`;
    const petals = isMob ? [14, 52, 84] : [10, 28, 52, 74, 88];
    const sparks = isMob ? [[16, 18], [82, 22]] : [[16, 18], [82, 22], [24, 62], [78, 58]];
    layer.innerHTML = [
      `<span class="amb-ripple" style="--ax:50%;--ay:24%;--adur:5.4s;--adel:0s"></span>`,
      ...(isMob ? [] : [`<span class="amb-ripple" style="--ax:50%;--ay:24%;--adur:5.4s;--adel:2.7s"></span>`]),
      ...petals.map((x, i) => `<span class="amb-fall" style="--ax:${x}%;--adrift:${36 + i * 9}px;--arot:${120 + i * 35}deg;--adur:${9 + (i % 3) * 2}s;--adel:${-i * 1.9}s">${petalSvg}</span>`),
      ...sparks.map(([x, y], i) => `<span class="amb-twinkle" style="--ax:${x}%;--ay:${y}%;--adur:${3.2 + i * 0.5}s;--adel:${-i * 0.9}s">${sparkSvg}</span>`)
    ].join('');
    return;
  }

  if (theme === 'bibi') {
    const featherSvg = `<svg width="18" height="22" viewBox="0 0 18 22" fill="none"><path d="M14 2C8 4 3 11 3 19C9 17 15 11 14 2Z" fill="#FFFFFF"/><path d="M3 19L12 6" stroke="#D8ECFF" stroke-width="1.2" stroke-linecap="round"/></svg>`;
    const starSvg = `<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M8 1L9.8 6.2L15 8L9.8 9.8L8 15L6.2 9.8L1 8L6.2 6.2Z" fill="#FFE87C"/></svg>`;
    const feathers = isMob ? [16, 56, 84] : [12, 32, 62, 82, 46];
    const stars = isMob ? [[12, 16], [86, 18], [84, 52]] : [[12, 16], [86, 18], [18, 42], [84, 48], [14, 74]];
    layer.innerHTML = [
      ...feathers.map((x, i) => `<span class="amb-fall" style="--ax:${x}%;--adrift:${(i % 2 ? -1 : 1) * 44}px;--arot:${(i % 2 ? -1 : 1) * 75}deg;--adur:${10 + (i % 3) * 2.2}s;--adel:${-i * 2.1}s">${featherSvg}</span>`),
      ...stars.map(([x, y], i) => `<span class="amb-twinkle" style="--ax:${x}%;--ay:${y}%;--adur:${3 + i * 0.45}s;--adel:${-i * 0.8}s">${starSvg}</span>`)
    ].join('');
    return;
  }

  if (theme === 'luna') {
    const moonSvg = `<svg width="46" height="46" viewBox="0 0 46 46" fill="none"><path d="M31 8A16 16 0 1 0 38 31A12.5 12.5 0 1 1 31 8Z" fill="#FFF7CC"/></svg>`;
    const heartSvg = `<svg width="13" height="12" viewBox="0 0 14 13" fill="none"><path d="M7 12C7 12 1 8.2 1 4.2C1 2.2 2.6 1 4.3 1C5.4 1 6.4 1.6 7 2.5C7.6 1.6 8.6 1 9.7 1C11.4 1 13 2.2 13 4.2C13 8.2 7 12 7 12Z" fill="#FFFFFF"/></svg>`;
    const dustSvg = `<svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M5 0.5L6.1 3.9L9.5 5L6.1 6.1L5 9.5L3.9 6.1L0.5 5L3.9 3.9Z" fill="#FFF7CC"/></svg>`;
    const twinkles = isMob ? [[14, 18], [76, 32], [20, 68]] : [[14, 18], [26, 36], [76, 32], [86, 54], [20, 68], [72, 74]];
    const falls = isMob ? [22, 76] : [18, 48, 78];
    layer.innerHTML = [
      `<span class="amb-twinkle" style="--ax:80%;--ay:8%;--adur:5.5s;--adel:0s">${moonSvg}</span>`,
      ...twinkles.map(([x, y], i) => `<span class="amb-twinkle" style="--ax:${x}%;--ay:${y}%;--adur:${3.2 + (i % 3) * 0.7}s;--adel:${-i * 0.9}s">${i % 2 === 0 ? dustSvg : heartSvg}</span>`),
      ...falls.map((x, i) => `<span class="amb-fall" style="--ax:${x}%;--adrift:${26 - i * 16}px;--arot:90deg;--adur:${11 + i * 2}s;--adel:${-i * 3.1}s">${dustSvg}</span>`)
    ].join('');
    return;
  }

  const cornerLeafL = `<svg width="78" height="78" viewBox="0 0 78 78" fill="none"><path d="M2 6C28 4 56 18 70 44C44 46 20 34 2 6Z" fill="#4BA864"/><path d="M4 18C26 26 42 46 46 72C24 62 10 42 4 18Z" fill="#63BE79"/></svg>`;
  const cornerLeafR = `<svg width="78" height="78" viewBox="0 0 78 78" fill="none"><path d="M76 72C50 74 22 60 8 34C34 32 58 44 76 72Z" fill="#4BA864"/><path d="M74 60C52 52 36 32 32 6C54 16 68 36 74 60Z" fill="#63BE79"/></svg>`;
  const miniLeaf = `<svg width="15" height="12" viewBox="0 0 15 12" fill="none"><path d="M1 10C3 3 9 1 14 2C12 8 7 11 1 10Z" fill="#63BE79"/></svg>`;
  const sunMote = `<svg width="11" height="11" viewBox="0 0 11 11" fill="none"><circle cx="5.5" cy="5.5" r="4.5" fill="#F4D35E"/></svg>`;
  const flowerSvg = `<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="3" r="2.5" fill="#FF85A1"/><circle cx="11" cy="7" r="2.5" fill="#FF85A1"/><circle cx="7" cy="11" r="2.5" fill="#FF85A1"/><circle cx="3" cy="7" r="2.5" fill="#FF85A1"/><circle cx="7" cy="7" r="2.2" fill="#F4D35E"/></svg>`;
  const drops = isMob ? [16, 56, 86] : [12, 34, 58, 78, 90];
  layer.innerHTML = [
    `<span class="amb-sway" style="left:-10px;top:-8px;transform-origin:0 0;--adur:5.2s">${cornerLeafL}</span>`,
    `<span class="amb-sway" style="right:-10px;bottom:64px;transform-origin:100% 100%;--adur:5.8s;--adel:-1.8s">${cornerLeafR}</span>`,
    ...drops.map((x, i) => `<span class="amb-fall" style="--ax:${x}%;--adrift:${-42 - i * 8}px;--arot:${140 + i * 30}deg;--adur:${7.5 + (i % 3) * 1.8}s;--adel:${-i * 1.6}s">${i % 2 === 0 ? miniLeaf : sunMote}</span>`),
    ...[[22, 26], [80, 30]].map(([x, y], i) => `<span class="amb-twinkle" style="--ax:${x}%;--ay:${y}%;--adur:${3.4 + i * 0.6}s;--adel:${-i * 1.1}s">${i === 1 ? flowerSvg : sunMote}</span>`)
  ].join('');
}

// ---- Kids Themes (Default LVUP!, Teacher BiBi & Kitty Luna) & Chick-to-Trophy Rewards ----
let mascotSpeakAnimTimer = null;
function triggerVisibleMascotsSpeaking(durationMs = 1100) {
  const svgs = [
    document.querySelector('#hub-mascot-slot .frog-svg'),
    document.querySelector('#global-mascot-slot .frog-svg')
  ].filter(Boolean);
  if (!svgs.length) return;
  if (mascotSpeakAnimTimer) clearTimeout(mascotSpeakAnimTimer);
  svgs.forEach(svg => {
    svg.classList.add('is-speaking');
    triggerMascotLipSync(svg, Math.max(3, Math.round(durationMs / 170)), 110);
  });
  mascotSpeakAnimTimer = setTimeout(() => {
    svgs.forEach(svg => svg.classList.remove('is-speaking'));
    mascotSpeakAnimTimer = null;
  }, Math.max(600, Number(durationMs) || 1100));
}

function spawnMascotSvgBurst(anchorEl, count = 5) {
  if (!anchorEl) return;
  const host = anchorEl.parentElement || anchorEl;
  const icons = [ICONS.sparkle(15), ICONS.heart(14), ICONS.star(15)];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'mascot-tap-fx-particle';
    const ang = (-145 + (i * (110 / Math.max(1, count - 1)))) * (Math.PI / 180);
    const dist = 48 + Math.random() * 28;
    p.style.setProperty('--tx', `${Math.round(Math.cos(ang) * dist)}px`);
    p.style.setProperty('--ty', `${Math.round(Math.sin(ang) * dist - 18)}px`);
    p.style.setProperty('--tdel', `${i * 40}ms`);
    p.innerHTML = icons[i % icons.length];
    host.appendChild(p);
    setTimeout(() => p.remove(), 760);
  }
}

window.addEventListener('4lingo:speaking', e => {
  triggerVisibleMascotsSpeaking(e?.detail?.durationMs || 1100);
});

let hubTapReactionIdx = 0;

function applyKidsTheme(theme = 'bibi', persist = true, { skipSplash = false } = {}) {
  const prevTheme = rewards.selectedTheme;
  const safeTheme = ['default', 'bibi', 'luna', 'paimon'].includes(theme) ? theme : 'bibi';
  const changed = prevTheme !== safeTheme;
  rewards.selectedTheme = safeTheme;
  document.documentElement.setAttribute('data-theme', safeTheme);

  const isLuna = safeTheme === 'luna';
  const isDefault = safeTheme === 'default';
  const isPaimon = safeTheme === 'paimon';
  const appName = isLuna ? 'Kitty Luna' : (isPaimon ? 'Paimon' : (isDefault ? 'Ferb' : 'Teacher BiBi'));
  const splashSub = isLuna ? 'Kitty Luna · Suri' : (isPaimon ? 'Paimon · Rio' : (isDefault ? 'Ferb · Bo' : 'Teacher BiBi · Bối'));
  const themeColor = isLuna ? '#F6C1C9' : (isPaimon ? '#EE964B' : (isDefault ? '#7AB556' : '#7BB6F4'));
  document.title = `4Lingo — ${appName}`;
  document.getElementById('meta-theme-color')?.setAttribute('content', themeColor);

  const appIconHtml = '<img src="/icon-192.png?v=4lingo" alt="4Lingo" class="w-full h-full rounded-[10px] object-cover" />';
  const brandLogo = document.getElementById('brand-logo-slot');
  if (brandLogo) brandLogo.innerHTML = appIconHtml;
  const nbAvatar = document.getElementById('nb-mascot-avatar');
  if (nbAvatar) nbAvatar.innerHTML = renderBrandIconSvg(safeTheme, 34);
  const brandTitle = document.getElementById('brand-title');
  if (brandTitle) brandTitle.textContent = appName;

  const splashLogo = document.getElementById('splash-brand-logo');
  if (splashLogo) splashLogo.innerHTML = appIconHtml;
  const splashTitle = document.getElementById('splash-brand-title');
  if (splashTitle) {
    splashTitle.setAttribute('aria-label', '4Lingo');
  }
  const splashSubEl = document.getElementById('splash-brand-sub');
  if (splashSubEl) splashSubEl.textContent = splashSub;

  // Mini SVG avatars inside Game-Style Settings Drawer (all 4 themes)
  const setDefAv = document.getElementById('settings-default-avatar');
  if (setDefAv && !setDefAv.innerHTML) setDefAv.innerHTML = renderBrandIconSvg('default', 40);
  const setBibiAv = document.getElementById('settings-bibi-avatar');
  if (setBibiAv && !setBibiAv.innerHTML) setBibiAv.innerHTML = renderBrandIconSvg('bibi', 40);
  const setLunaAv = document.getElementById('settings-luna-avatar');
  if (setLunaAv && !setLunaAv.innerHTML) setLunaAv.innerHTML = renderBrandIconSvg('luna', 40);
  const setPaimonAv = document.getElementById('settings-paimon-avatar');
  if (setPaimonAv && !setPaimonAv.innerHTML) setPaimonAv.innerHTML = renderBrandIconSvg('paimon', 40);

  document.getElementById('hud-theme-default')?.setAttribute('aria-pressed', String(isDefault));
  document.getElementById('hud-theme-bibi')?.setAttribute('aria-pressed', String(safeTheme === 'bibi'));
  document.getElementById('hud-theme-luna')?.setAttribute('aria-pressed', String(isLuna));
  document.getElementById('hud-theme-paimon')?.setAttribute('aria-pressed', String(isPaimon));

  setMascotTheme(safeTheme);
  renderMascotAmbient(safeTheme);
  renderProfile();
  renderHearts();
  const hubMascot = document.getElementById('hub-mascot-slot');
  if (hubMascot) {
    hubMascot.classList.remove('is-theme-spring');
    void hubMascot.offsetWidth;
    hubMascot.classList.add('is-theme-spring');
    setTimeout(() => hubMascot.classList.remove('is-theme-spring'), 620);
    if (changed) spawnMascotSvgBurst(hubMascot, 5);
  }
  if (persist) {
    saveRewardsStorage(rewards);
    if (changed && !skipSplash) {
      playSplashIntro(true, { quickThemeSwitch: true });
    } else if (!skipSplash) {
      sfxPop();
      showMascotBubble(pickMascotLine('ready'), 2600);
    }
  }
}

let activeShelfPage = 1;

function renderChibiCollectibleSvg(kind) {
  const b = '#6E4730';
  const icons = {
    trophy: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M10 8h16v8a8 8 0 0 1-16 0V8Z" fill="#FFD84D" stroke="${b}" stroke-width="2.2"/><path d="M10 10H6a3 3 0 0 0 0 6h4M26 10h4a3 3 0 0 1 0 6h-4" stroke="${b}" stroke-width="2.2"/><path d="M18 24v5M12 30h12" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    medal: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M12 6l4 10h4l4-10" fill="#FF85A1" stroke="${b}" stroke-width="2"/><circle cx="18" cy="23" r="9" fill="#FFE066" stroke="${b}" stroke-width="2.2"/><path d="M18 18l1.6 3.2 3.5.5-2.5 2.4.6 3.5L18 26l-3.2 1.6.6-3.5-2.5-2.4 3.5-.5Z" fill="#FFFDF5"/></svg>`,
    diamond: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M10 10h16l5 7-13 14L5 17l5-7Z" fill="#86C5FF" stroke="${b}" stroke-width="2.2" stroke-linejoin="round"/><path d="M5 17h26M14 10l4 21 4-21" stroke="#FFFDF5" stroke-width="1.6"/></svg>`,
    sprout: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M18 30V16" stroke="${b}" stroke-width="2.4" stroke-linecap="round"/><path d="M18 18c-8 0-11-6-9-11 6-1 10 3 9 11Z" fill="#8CEB34" stroke="${b}" stroke-width="2.2"/><path d="M18 20c8 0 11-5 9-10-6-1-10 3-9 10Z" fill="#64C94C" stroke="${b}" stroke-width="2.2"/></svg>`,
    book: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="7" y="7" width="22" height="23" rx="4" fill="#B197FC" stroke="${b}" stroke-width="2.2"/><path d="M12 7v23M16 14h8M16 19h6" stroke="#FFFDF5" stroke-width="2" stroke-linecap="round"/></svg>`,
    cake: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><rect x="7" y="16" width="22" height="14" rx="4" fill="#FFC9DE" stroke="${b}" stroke-width="2.2"/><path d="M7 21h22" stroke="#FFFDF5" stroke-width="3"/><circle cx="18" cy="12" r="3.5" fill="#FF6B6B" stroke="${b}" stroke-width="2"/></svg>`,
    crown: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M6 27L9 12l9 7 9-7 3 15H6Z" fill="#FFD84D" stroke="${b}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="18" cy="21" r="2.2" fill="#FF6B9D"/></svg>`,
    star: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M18 5l3.8 7.8 8.6 1.2-6.2 6 1.5 8.5L18 24.4l-7.7 4.1 1.5-8.5-6.2-6 8.6-1.2L18 5Z" fill="#FFE066" stroke="${b}" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
    banana: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M10 27c2-11 10-18 18-17-2 9-9 17-18 17Z" fill="#FFA62B" stroke="${b}" stroke-width="2.2" stroke-linejoin="round"/></svg>`,
    chick: SVG_ICONS.chick(34),
    frog: renderBrandIconSvg('default', 32),
    bibi: renderBrandIconSvg('bibi', 32),
    luna: renderBrandIconSvg('luna', 32),
    paimon: renderBrandIconSvg('paimon', 32),
    rocket: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M18 5c5 4 7 11 7 18H11c0-7 2-14 7-18Z" fill="#FF8787" stroke="${b}" stroke-width="2.2"/><circle cx="18" cy="16" r="3.2" fill="#A5D8FF" stroke="${b}" stroke-width="1.8"/><path d="M11 21l-4 5h4M25 21l4 5h-4" fill="#FFD84D" stroke="${b}" stroke-width="2" stroke-linejoin="round"/></svg>`,
    rainbow: `<svg width="36" height="36" viewBox="0 0 36 36" fill="none"><path d="M6 27a12 12 0 0 1 24 0" stroke="#FF6B6B" stroke-width="4" stroke-linecap="round"/><path d="M10 27a8 8 0 0 1 16 0" stroke="#FFD84D" stroke-width="4" stroke-linecap="round"/><path d="M14 27a4 4 0 0 1 8 0" stroke="#74C0FC" stroke-width="4" stroke-linecap="round"/></svg>`
  };
  return icons[kind] || icons.star;
}

function buildShelfCatalog() {
  const trophyStore = loadTrophyCollection();
  const totalChicksEarned = Math.max(0, Number(trophyStore.totalChicksEarned) || 0);
  const persistedIds = new Set(trophyStore.unlockedIds || []);
  const catalogDefs = [
    { kind: 'trophy', name: 'Cúp Vàng Khởi Đầu' },
    { kind: 'medal', name: 'Huy Chương Chăm Chỉ' },
    { kind: 'diamond', name: 'Kim Cương Tri Thức' },
    { kind: 'sprout', name: 'Mầm Cây Từ Vựng' },
    { kind: 'book', name: 'Sách Phép Thông Thái' },
    { kind: 'cake', name: 'Bánh Ngọt Chiến Thắng' },
    { kind: 'chick', name: 'Chú Gà Hoàng Kim' },
    { kind: 'star', name: 'Ngôi Sao Lấp Lánh' },
    { kind: 'crown', name: 'Vương Miện Nhí' },
    { kind: 'rainbow', name: 'Cầu Vồng Rực Rỡ' },
    { kind: 'rocket', name: 'Tên Lửa Siêu Tốc' },
    { kind: 'banana', name: 'Quả Chuối Năng Lượng' },
    { kind: 'frog', name: 'Linh Vật Ferb Mini' },
    { kind: 'bibi', name: 'Linh Vật BiBi Mini' },
    { kind: 'luna', name: 'Linh Vật Luna Mini' },
    { kind: 'paimon', name: 'Linh Vật Paimon Mini' }
  ];

  const items = [];
  const newlyUnlocked = [];
  const unlockedTotal = Math.floor(totalChicksEarned / 10);

  for (let p = 1; p <= 5; p++) {
    for (let i = 0; i < 20; i++) {
      const idx = (p - 1) * 20 + i;
      const milestone = (idx + 1) * 10;
      const itemId = `trophy_${milestone}`;
      const def = catalogDefs[idx % catalogDefs.length];
      const tierSuffix = idx >= catalogDefs.length ? ` Lv.${Math.floor(idx / catalogDefs.length) + 1}` : '';
      const label = `${def.name}${tierSuffix}`;
      const unlocked = totalChicksEarned >= milestone;
      const isNext = idx === unlockedTotal;
      const hint = unlocked
        ? `Đã mở (Mốc ${milestone} Gà)`
        : `Cần thêm ${Math.max(1, milestone - totalChicksEarned)} Gà (Mốc ${milestone} Gà)`;

      if (unlocked && !persistedIds.has(itemId)) newlyUnlocked.push(itemId);
      items.push({ id: itemId, page: p, kind: def.kind, milestone, unlocked, isNext, label, hint });
    }
  }

  if (newlyUnlocked.length) {
    saveTrophyCollection({ totalChicksEarned, unlockedIds: newlyUnlocked });
    if (!splashActive) sfxUnlockBadge();
  }
  return { items, totalChicksEarned, unlockedCount: unlockedTotal };
}

function renderRewardsUI() {
  const { items, totalChicksEarned, unlockedCount } = buildShelfCatalog();
  const nextItem = items.find(it => !it.unlocked) || items[items.length - 1];
  const nextMilestone = nextItem ? nextItem.milestone : (unlockedCount + 1) * 10;
  const remainingChicks = Math.max(0, nextMilestone - totalChicksEarned);
  const progressIntoStep = (totalChicksEarned % 10) / 10;

  const hudChickIcon = document.getElementById('hud-chick-icon');
  if (hudChickIcon && !hudChickIcon.innerHTML) hudChickIcon.innerHTML = SVG_ICONS.chick(15);
  const hudTrophyIcon = document.getElementById('hud-trophy-icon');
  if (hudTrophyIcon && !hudTrophyIcon.innerHTML) hudTrophyIcon.innerHTML = SVG_ICONS.trophy(15);

  const hudChicksTxt = document.getElementById('hud-chicks-txt');
  if (hudChicksTxt) hudChicksTxt.textContent = `${totalChicksEarned}/${nextMilestone}`;
  const hudTrophiesTxt = document.getElementById('hud-trophies-txt');
  if (hudTrophiesTxt) hudTrophiesTxt.textContent = String(unlockedCount);

  document.getElementById('rewards-pill')?.classList.toggle('is-ready-exchange', false);
  const settingsBadge = document.getElementById('settings-rewards-badge');
  if (settingsBadge) settingsBadge.innerHTML = `<span class="inline-flex items-center gap-1">${totalChicksEarned}/${nextMilestone} ${ICONS.chick(13)} ${ICONS.dot(4)} ${unlockedCount} Cúp</span>`;

  const progTxt = document.getElementById('rewards-progress-txt');
  if (progTxt) progTxt.innerHTML = `<span class="inline-flex items-center gap-1">${totalChicksEarned}/${nextMilestone} ${ICONS.chick(13)}</span>`;
  const progFill = document.getElementById('rewards-progress-fill');
  if (progFill) progFill.style.transform = `scaleX(${Math.min(1, progressIntoStep)})`;
  const trophyCountEl = document.getElementById('rewards-trophy-count');
  if (trophyCountEl) trophyCountEl.textContent = `${unlockedCount} Cúp`;

  // Render 5-Tier Wooden Collection Shelf: EMPTY until unlocked (+ 1 subtle '?' for the single next milestone)
  const shelfContainer = document.getElementById('collection-shelf-tiers');
  if (shelfContainer) {
    const pageItems = items.filter(it => it.page === activeShelfPage);
    const tiersHtml = [];
    for (let t = 0; t < 5; t++) {
      const row = pageItems.slice(t * 4, t * 4 + 4);
      tiersHtml.push(`
        <div class="shelf-tier">
          ${row.map(it => {
            if (it.unlocked) {
              return `
                <button type="button" data-action="tap-shelf-item" data-label="${escHtml(it.label)}" data-hint="${escHtml(it.hint)}" data-unlocked="1"
                  class="shelf-item-btn" aria-label="${escHtml(it.label)}">
                  ${renderChibiCollectibleSvg(it.kind)}
                </button>`;
            }
            if (it.isNext) {
              return `
                <button type="button" data-action="tap-shelf-item" data-label="${escHtml(it.label)}" data-hint="${escHtml(it.hint)}" data-unlocked="0"
                  class="shelf-item-btn shelf-item-next" aria-label="Huy chương sắp mở: ${escHtml(it.label)}">
                  <span class="shelf-next-q" aria-hidden="true">?</span>
                </button>`;
            }
            return `<div class="shelf-empty-slot" aria-hidden="true"></div>`;
          }).join('')}
        </div>
      `);
    }
    shelfContainer.innerHTML = tiersHtml.join('');
  }

  document.querySelectorAll('#shelf-page-tabs .shelf-tab').forEach(btn => {
    btn.classList.toggle('is-active', Number(btn.dataset.page) === activeShelfPage);
  });

  const exBtn = document.getElementById('btn-exchange-trophy');
  if (exBtn) {
    exBtn.disabled = true;
    exBtn.innerHTML = `<span class="inline-flex items-center gap-1">Cần thêm ${remainingChicks} ${ICONS.chick(14)} ${ICONS.arrowRight(13)} ${escHtml(nextItem?.label || 'Cúp mới')}</span>`;
  }

  const hintEl = document.getElementById('rewards-hint-txt');
  if (hintEl) {
    hintEl.innerHTML = `<span class="inline-flex items-center justify-center gap-1">Cần thêm ${remainingChicks} ${ICONS.chick(14)} ${ICONS.arrowRight(13)} ${escHtml(nextItem?.label || 'Cúp mới')}</span>`;
  }
}

let activeGuideStep = 0;

function renderGuideStep() {
  const modal = document.getElementById('guide-modal');
  if (!modal) return;
  modal.querySelectorAll('[data-guide-slide]').forEach(el => {
    el.classList.toggle('hidden', Number(el.dataset.guideSlide) !== activeGuideStep);
  });
  modal.querySelectorAll('.guide-dot').forEach(dot => {
    const isAct = Number(dot.dataset.step) === activeGuideStep;
    dot.classList.toggle('is-active', isAct);
    dot.setAttribute('aria-selected', String(isAct));
  });
  const pill = document.getElementById('guide-step-pill');
  if (pill) pill.textContent = `${activeGuideStep + 1} / 3`;
  const prevBtn = document.getElementById('guide-btn-prev');
  if (prevBtn) {
    prevBtn.disabled = activeGuideStep === 0;
    prevBtn.style.opacity = activeGuideStep === 0 ? '0.4' : '1';
  }
  const nextBtn = document.getElementById('guide-btn-next');
  if (nextBtn) {
    nextBtn.innerHTML = activeGuideStep === 2
      ? `<span class="inline-flex items-center justify-center gap-1.5">${ICONS.check(15)}<span>Đã hiểu!</span></span>`
      : `<span class="inline-flex items-center justify-center gap-1.5"><span>Tiếp</span>${ICONS.arrowRight(14)}</span>`;
  }
}

function openGuideModal() {
  sfxPop();
  activeGuideStep = 0;
  renderGuideStep();
  openAnimatedModal('guide-modal');
}

function closeGuideModal() {
  sfxPop();
  closeAnimatedModal('guide-modal');
}

function openRewardsModal() {
  closeAnimatedModal('settings-drawer');
  renderRewardsUI();
  openAnimatedModal('rewards-modal');
}

function closeRewardsModal() {
  closeAnimatedModal('rewards-modal');
}

function exchangeChicksForTrophy() {
  if ((Number(rewards.chicksCollected) || 0) < 10) {
    sfxErr();
    showToast(`Cần thêm ${10 - (Number(rewards.chicksCollected) || 0)} mô hình gà con nữa!`);
    return;
  }
  rewards.chicksCollected = Math.max(0, (Number(rewards.chicksCollected) || 0) - 10);
  rewards.trophiesCount = (Number(rewards.trophiesCount) || 0) + 1;
  saveRewardsStorage(rewards);
  renderRewardsUI();
  sfxComplete();
  launchFireworks({ theme: 'trophy', intensity: 'grand' });
  setMascotState('trophy', 3000, 'jump');
  showMascotBubble(`Chúc mừng! Bạn đã đổi được Cúp thứ ${rewards.trophiesCount}!!`, 3600);
  showToast(`Đổi thành công! Tổng cộng: ${rewards.trophiesCount} Cúp vàng!`);
}

function renderReportRewardBox({ acc, answeredCount }) {
  const box = document.getElementById('rep-reward-box');
  if (!box) return;
  const theme = rewards.selectedTheme;
  box.classList.remove('hidden');

  if (theme === 'luna') {
    const wonChick = answeredCount > 0 && acc >= 80;
    pendingGiftBox = { opened: false, wonChick };
    box.style.backgroundColor = '#FFF5F9';
    box.innerHTML = `
      <div class="flex flex-col items-center gap-1.5">
        <div class="micro-label font-bold text-[#DB2777]">HỘP QUÀ KITTY LUNA</div>
        <button id="btn-open-giftbox" type="button" data-action="open-gift-box"
          class="bg-transparent border-0 p-0 cursor-pointer flex flex-col items-center gap-1" aria-label="Mở hộp quà">
          ${renderGiftBoxSvg(false, false)}
          <span class="neo-btn-sm inline-flex items-center gap-1.5 px-4 rounded-full bg-[#FF6BA9] border-[1.5px] border-[#2B1B24] text-white text-xs font-extrabold">
            Mở Quà Ngay!
          </span>
        </button>
      </div>
    `;
    return;
  }

  // Teacher Bibi mode: 100% accuracy rewards +1 Chicken Figurine + Fireworks!
  pendingGiftBox = null;
  const earnedChick = answeredCount > 0 && acc === 100;
  if (earnedChick) {
    rewards.chicksCollected = (Number(rewards.chicksCollected) || 0) + 1;
    saveRewardsStorage(rewards);
    renderRewardsUI();
    launchFireworks({ theme: 'bibi', intensity: 'grand' });
  }

  const canExchange = rewards.chicksCollected >= 10;
  box.style.backgroundColor = '#FFF9D6';
  box.innerHTML = earnedChick
    ? `
      <div class="flex flex-col items-center gap-1.5">
        <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FFE869] border border-[#231F18] micro-label font-extrabold text-[#231F18]">
          ${SVG_ICONS.chick(15)}<span>HOÀN HẢO 100% · +1 MÔ HÌNH GÀ CON!</span>
        </div>
        <p class="text-xs font-bold text-[#231F18]">Bạn đang có <strong>${rewards.chicksCollected}/10</strong> mô hình gà con (${rewards.trophiesCount} Cúp).</p>
        ${canExchange ? `<button type="button" data-action="exchange-trophy" class="neo-btn-sm px-4 rounded-full bg-[#3B82F6] border-[1.5px] border-[#231F18] text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"><span>Đổi 10 Gà Con</span>${ICONS.arrowRight(13)}<span>1 Cúp!</span></button>` : ''}
      </div>
    `
    : `
      <div class="flex flex-col items-center gap-1">
        <div class="inline-flex items-center gap-1.5 micro-label font-extrabold text-[#231F18]">
          ${SVG_ICONS.chick(15)}<span>MÔ HÌNH GÀ CON: ${rewards.chicksCollected}/10</span>
        </div>
        <p class="text-xs font-semibold text-[#525252]">Đạt <strong>100%</strong> ở vòng sau để Teacher Bibi thưởng mô hình gà con nhé!</p>
      </div>
    `;
}

function openLunaGiftBox() {
  if (!pendingGiftBox || pendingGiftBox.opened) return;
  pendingGiftBox.opened = true;
  const box = document.getElementById('rep-reward-box');
  if (!box) return;

  if (pendingGiftBox.wonChick) {
    rewards.chicksCollected = (Number(rewards.chicksCollected) || 0) + 1;
    saveRewardsStorage(rewards);
    renderRewardsUI();
    sfxComplete();
    launchFireworks({ theme: 'luna', intensity: 'normal' });

    const repMascotSlot = document.getElementById('rep-mascot-slot');
    if (repMascotSlot) repMascotSlot.innerHTML = renderFrogMascot('trophy', 'rep-', 'jump');
    const repQuote = document.getElementById('rep-mascot-quote');
    if (repQuote) repQuote.textContent = pickMascotLine('trophy');
    setMascotState('trophy', 0, 'jump');

    const canExchange = rewards.chicksCollected >= 10;
    box.innerHTML = `
      <div class="flex flex-col items-center gap-1.5">
        ${renderGiftBoxSvg(true, true)}
        <div class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFEAF3] border border-[#2B1B24] micro-label font-extrabold text-[#DB2777]">
          ${SVG_ICONS.chick(15)}<span>+1 BÉ GÀ CON! (${rewards.chicksCollected}/10)</span>
        </div>
        ${canExchange ? `<button type="button" data-action="exchange-trophy" class="neo-btn-sm px-4 rounded-full bg-[#FF6BA9] border-[1.5px] border-[#2B1B24] text-white text-xs font-extrabold cursor-pointer inline-flex items-center gap-1"><span>Đổi 10 Gà Con</span>${ICONS.arrowRight(13)}<span>1 Cúp!</span></button>` : ''}
      </div>
    `;
  } else {
    sfxErr();
    // Kitty Luna cries with animated SVG tear-drop reaction!
    const repMascotSlot = document.getElementById('rep-mascot-slot');
    if (repMascotSlot) repMascotSlot.innerHTML = renderFrogMascot('crying', 'rep-', 'cry');
    const repQuote = document.getElementById('rep-mascot-quote');
    const cryLine = pickMascotLine('crying');
    if (repQuote) repQuote.textContent = cryLine;
    setMascotState('crying', 0, 'cry');

    box.innerHTML = `
      <div class="flex flex-col items-center gap-1.5">
        ${renderGiftBoxSvg(true, false)}
        <p class="text-xs font-extrabold text-[#DB2777]">Huhu chưa có bé gà con nào trong hộp rồi...</p>
        <p class="text-[11.5px] font-semibold text-[#525252]">Đạt từ <strong>80%</strong> trở lên để Luna tặng bé gà con nhé!</p>
      </div>
    `;
  }
}

function saveVocab(markDirty = true) {
  if (activeCharacter) {
    writeTabCache(activeCharacter.tab, vocab);
  } else {
    saveVocabStorage(vocab);
  }
  if (markDirty && !document.getElementById('vocab-modal').classList.contains('hidden')) {
    vocabDirtyInDrawer = true;
  }
  const vc = document.getElementById('vocab-count');
  if (vc) vc.textContent = vocab.length;
  const vmc = document.getElementById('vocab-modal-count');
  if (vmc) vmc.textContent = vocab.length;
  renderTagFilterDropdown();
  renderSrsChart();
  renderTagChips();
  renderVocabList();
  renderProfile();
}

// ---- SRS Mini Chart & Tag Chips in Vocab Modal ----
function renderSrsChart() {
  const box = document.getElementById('srs-mini-chart');
  const dueEl = document.getElementById('srs-due-summary');
  if (!box) return;
  const counts = [0, 0, 0, 0, 0];
  vocab.forEach(v => {
    const s = Math.min(5, Math.max(1, Number(v.srs) || 1));
    counts[s - 1]++;
  });
  const maxC = Math.max(1, ...counts);
  const dueCount = getDueWords(vocab).length;
  if (dueEl) dueEl.textContent = `${dueCount} HÔM NAY`;

  box.innerHTML = counts.map((cnt, i) => {
    const hPct = cnt === 0 ? 10 : Math.max(18, Math.round((cnt / maxC) * 100));
    const fill = i === 4 ? 'bg-[#D2FF52] border-[#131313]' : i >= 2 ? 'bg-[#1C46F5] border-[#131313]' : 'bg-[#131313] border-[#131313]';
    return `
      <div class="flex flex-col items-center gap-1 h-full justify-end">
        <span class="font-mono text-[10px] font-bold text-[#131313] tabular-nums leading-none">${cnt}</span>
        <div class="w-full rounded-t-lg border ${fill} transition-all duration-300" style="height:${Math.round(hPct * 0.28)}px"></div>
        <span class="font-mono text-[9.5px] font-bold text-[#525252] leading-none">S${i + 1}</span>
      </div>`;
  }).join('');
}

function renderTagChips() {
  const bar = document.getElementById('tag-chips-bar');
  if (!bar) return;
  const vmc = document.getElementById('vocab-modal-count');
  if (vmc) vmc.textContent = vocab.length;
  const tags = [...new Set(vocab.map(v => v.tag).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const dueCount = getDueWords(vocab).length;
  const weakCount = getWeakWords(vocab).length;
  const kidsCount = vocab.filter(v => v.level === 'KIDS').length;
  const adultCount = vocab.filter(v => v.level === 'ADULT').length;
  const chips = [
    { key: 'ALL', label: `Tất cả (${vocab.length})` },
    { key: '__DUE__', label: `Hôm nay (${dueCount})` },
    { key: '__WEAK__', label: `Từ yếu (${weakCount})` },
    { key: '__KIDS__', label: `Kids (${kidsCount})` },
    { key: '__ADULT__', label: `Adult (${adultCount})` },
    ...tags.map(t => ({ key: t, label: t }))
  ];
  const specialKeys = ['ALL', '__DUE__', '__WEAK__', '__KIDS__', '__ADULT__'];
  if (!specialKeys.includes(drawerTagFilter) && !tags.includes(drawerTagFilter)) {
    drawerTagFilter = 'ALL';
  }
  bar.innerHTML = chips.map(ch => {
    const active = drawerTagFilter === ch.key;
    return `<button type="button" data-tag-chip="${escHtml(ch.key)}"
      class="neo-btn-sm shrink-0 min-h-[34px] px-3 rounded-full text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${
        active ? 'theme-pill-active' : 'theme-btn-soft'
      }">${escHtml(ch.label)}</button>`;
  }).join('');
}

function animateListSwap() {
  const listEl = document.getElementById('vocab-list');
  if (!listEl) return;
  listEl.classList.remove('stage-swap');
  void listEl.offsetWidth;
  listEl.classList.add('stage-swap');
}

function setDrawerTagFilter(tag) {
  sfxPop();
  drawerTagFilter = tag;
  renderTagChips();
  renderVocabList();
  animateListSwap();
}

function setImportLang(lang) {
  sfxPop();
  importLang = lang === 'zh' ? 'zh' : 'en';
  const on = 'neo-btn-sm px-3 rounded-xl text-xs font-extrabold cursor-pointer bg-[#1C46F5] text-white border-[1.5px] border-[#131313]';
  const off = 'neo-btn-sm px-3 rounded-xl text-xs font-extrabold cursor-pointer bg-white text-[#131313] border-[1.5px] border-[#131313]';
  const bEn = document.getElementById('import-lang-en');
  const bZh = document.getElementById('import-lang-zh');
  if (bEn) bEn.className = importLang === 'en' ? on : off;
  if (bZh) bZh.className = importLang === 'zh' ? on : off;
  const ipaInp = document.getElementById('quick-ipa');
  const wordInp = document.getElementById('quick-word');
  if (ipaInp) ipaInp.placeholder = importLang === 'zh' ? 'Pinyin (vd: nǐ hǎo)' : 'IPA (tùy chọn)';
  if (wordInp) wordInp.placeholder = importLang === 'zh' ? 'Chữ Hán hoặc "你好: xin chào"...' : 'Từ hoặc "từ: nghĩa"...';
}

function setTab(lvl) {
  sfxPop();
  importLevel = lvl;
  const on = 'neo-btn-sm rounded-xl text-xs font-extrabold cursor-pointer bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313]';
  const off = 'neo-btn-sm rounded-xl text-xs font-extrabold cursor-pointer bg-white text-[#131313] border-[1.5px] border-[#131313]';
  document.getElementById('tab-KIDS').className = lvl === 'KIDS' ? on : off;
  document.getElementById('tab-ADULT').className = lvl === 'ADULT' ? on : off;
}

function setDrawerFilter(f) {
  sfxPop();
  drawerFilter = f;
  ['ALL', 'KIDS', 'ADULT'].forEach(k => {
    const el = document.getElementById(`flt-${k}`);
    if (el) {
      el.className = k === f
        ? 'neo-btn-sm px-2.5 rounded-full micro-label font-bold bg-[#131313] text-[#D2FF52] cursor-pointer'
        : 'neo-btn-sm px-2.5 rounded-full micro-label font-bold bg-white border border-[#131313] cursor-pointer';
    }
  });
  renderVocabList();
  animateListSwap();
}

function setDrawerLangFilter(lang) {
  sfxPop();
  drawerLangFilter = lang;
  ['ALL', 'en', 'zh'].forEach(k => {
    const el = document.getElementById(`dlang-${k}`);
    if (el) {
      el.className = k === lang
        ? 'neo-btn-sm px-2.5 rounded-full micro-label font-bold bg-[#1C46F5] text-white cursor-pointer'
        : 'neo-btn-sm px-2.5 rounded-full micro-label font-bold bg-white border border-[#131313] cursor-pointer';
    }
  });
  renderVocabList();
  animateListSwap();
}

// ---- Edge-Case-Proof Pair Parsing & Resilient API Lookup (EN & ZH) ----
function parseRawEntry(rawLine, lang = 'en') {
  const trimmed = String(rawLine || '').trim();
  if (!trimmed) return null;
  const noNum = trimmed.replace(/^\s*(?:\d+[\.\)]\s*|[-•*–—]+\s+)/, '').trim();
  if (!noNum) return null;

  let wordPart = noNum;
  let manualMeaning = '';
  let manualIpa = '';

  // Support "word: meaning", "word | meaning", or "word - meaning"
  const colonIdx = noNum.indexOf(':') > 0 ? noNum.indexOf(':') : noNum.indexOf('：');
  const pipeIdx = noNum.indexOf('|');
  const dashMatch = noNum.match(/\s+[–—-]\s+/);
  if (colonIdx > 0) {
    wordPart = noNum.slice(0, colonIdx);
    manualMeaning = noNum.slice(colonIdx + 1).trim();
  } else if (pipeIdx > 0) {
    wordPart = noNum.slice(0, pipeIdx);
    manualMeaning = noNum.slice(pipeIdx + 1).trim();
  } else if (dashMatch && dashMatch.index > 0) {
    wordPart = noNum.slice(0, dashMatch.index);
    manualMeaning = noNum.slice(dashMatch.index + dashMatch[0].length).trim();
  }

  // Optional inline IPA in parentheses or brackets
  const parenMatch = wordPart.match(/[\(\[]([^\)\]]+)[\)\]]/);
  if (parenMatch) {
    manualIpa = parenMatch[1].trim();
    wordPart = wordPart.replace(parenMatch[0], '').trim();
  }

  const detectedLang = 'en';
  const word = cleanRawWord(wordPart, detectedLang);
  if (!word) return null;
  return { word, manualMeaning, manualIpa, lang: detectedLang };
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const tid = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(tid);
  }
}

async function buildItem(parsedEntry, level, tag = '', fallbackLang = 'en', manualIpaOverride = '') {
  if (!parsedEntry || !parsedEntry.word) return null;
  const word = parsedEntry.word;
  const lang = parsedEntry.lang || (isCjk(word) ? 'zh' : fallbackLang);
  let meaning = parsedEntry.manualMeaning || '';
  let ipa = (manualIpaOverride || parsedEntry.manualIpa || '').trim() || (lang === 'zh' ? '' : `/${word.toLowerCase()}/`);
  let example = '';

  if (!meaning) {
    const pair = lang === 'zh' ? 'zh-CN|vi' : 'en|vi';
    const d = await fetchJsonWithTimeout(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=${pair}`, 4500);
    const translated = String(d?.responseData?.translatedText || '').trim();
    if (translated && !/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID/i.test(translated) && translated.toLowerCase() !== word.toLowerCase()) {
      meaning = translated.toLowerCase();
    } else {
      meaning = 'Chưa có nghĩa';
    }
  }

  if (lang === 'en') {
    const dictLookup = word.includes(' ') ? word.split(/\s+/)[0] : word;
    const dictData = await fetchJsonWithTimeout(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(dictLookup)}`, 4500);
    if (Array.isArray(dictData) && dictData[0]) {
      if (!manualIpaOverride && !parsedEntry.manualIpa) {
        ipa = dictData[0].phonetic || dictData[0].phonetics?.find(p => p.text)?.text || ipa;
      }
      if (level === 'ADULT' && !word.includes(' ')) {
        for (const m of dictData[0].meanings || []) {
          const ex = m.definitions?.find(x => x.example)?.example;
          if (ex) { example = ex; break; }
        }
      }
    }
  }

  return normalizeVocabItem({
    id: Date.now() + Math.floor(Math.random() * 99999),
    word,
    ipa,
    meaning,
    example: example || fallbackEx(word, level, lang),
    level,
    lang,
    srs: 1,
    nextReview: 0,
    nextReviewAt: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    wrongCount: 0,
    tag: tag || (level === 'KIDS' ? 'Kids L1' : ''),
    icon: ''
  });
}

async function addWordEntries(entries, onProgress = null, singleIpa = '') {
  const tag = (document.getElementById('import-tag-input')?.value || '').trim();
  let added = 0;
  let duplicates = 0;

  const newlyAdded = [];
  for (let i = 0; i < entries.length; i++) {
    if (onProgress) onProgress(i + 1, entries.length);
    const entry = entries[i];
    if (vocab.some(v => v.word.toLowerCase() === entry.word.toLowerCase())) {
      duplicates++;
      continue;
    }
    const item = await buildItem(entry, importLevel, tag, importLang, entries.length === 1 ? singleIpa : '');
    if (item && !vocab.some(v => v.word.toLowerCase() === item.word.toLowerCase())) {
      vocab.unshift(item);
      newlyAdded.push(item);
      added++;
    }
  }
  if (added > 0) {
    saveVocab(true);
    queueWordAppendForActivePet(newlyAdded);
    sfxOk();
  }
  return { added, duplicates };
}

function splitBulkInput(rawText) {
  return parseSmartVocabInput(rawText, importLang);
}

async function bulkAdd() {
  if (isAddingWords) return;
  sfxPop();
  const ta = document.getElementById('bulk-words');
  const entries = splitBulkInput(ta.value);
  if (!entries.length) {
    showToast('Chưa có từ hợp lệ.');
    return;
  }

  isAddingWords = true;
  const btn = document.getElementById('btn-gen');
  const qBtn = document.getElementById('btn-quick-add');
  const qInp = document.getElementById('quick-word');
  btn.disabled = true;
  if (qBtn) qBtn.disabled = true;
  if (qInp) qInp.disabled = true;

  try {
    const { added, duplicates } = await addWordEntries(entries, (cur, tot) => {
      btn.textContent = `${cur}/${tot}...`;
    });
    ta.value = '';
    if (added > 0 && duplicates > 0) showToast(`+${added} từ · Bỏ qua ${duplicates} trùng.`);
    else if (added > 0) showToast(`Đã thêm +${added} từ mới!`);
    else if (duplicates > 0) showToast(`Trùng ${duplicates} từ.`);
  } finally {
    isAddingWords = false;
    btn.disabled = false;
    if (qBtn) qBtn.disabled = false;
    if (qInp) qInp.disabled = false;
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg><span>+ Thêm từ</span>`;
  }
}

async function quickAdd() {
  if (isAddingWords) return;
  const inp = document.getElementById('quick-word');
  const ipaInp = document.getElementById('quick-ipa');
  const entries = parseSmartVocabInput(inp.value, importLang);
  if (!entries.length) {
    showToast('Nhập từ hoặc câu hợp lệ.');
    return;
  }
  if (entries.length === 1 && vocab.some(v => v.word.toLowerCase() === entries[0].word.toLowerCase())) {
    sfxErr();
    showToast(`"${entries[0].word}" đã có trong kho.`);
    return;
  }
  sfxPop();
  isAddingWords = true;
  const qBtn = document.getElementById('btn-quick-add');
  const genBtn = document.getElementById('btn-gen');
  inp.disabled = true;
  if (qBtn) { qBtn.disabled = true; qBtn.textContent = '...'; }
  if (genBtn) genBtn.disabled = true;
  try {
    const manualIpa = entries.length === 1 ? (ipaInp?.value || '').trim() : '';
    const { added, duplicates } = await addWordEntries(entries, null, manualIpa);
    inp.value = '';
    if (ipaInp) ipaInp.value = '';
    if (added === 1 && entries.length === 1) showToast(`Đã thêm "${entries[0].word}".`);
    else if (added > 0 && duplicates > 0) showToast(`+${added} mục · Bỏ qua ${duplicates} trùng.`);
    else if (added > 0) showToast(`Đã thêm +${added} mục mới!`);
    else if (duplicates > 0) showToast(`Trùng ${duplicates} mục.`);
  } finally {
    isAddingWords = false;
    inp.disabled = false;
    if (qBtn) { qBtn.disabled = false; qBtn.textContent = '+ Thêm'; }
    if (genBtn) genBtn.disabled = false;
    inp.focus();
  }
}

function startEditWord(id) {
  sfxPop();
  editingWordId = editingWordId === id ? null : id;
  renderVocabList();
}

function onEditLangChange(id, lang) {
  const ipaEl = document.getElementById(`ed-ipa-${id}`);
  const lblEl = document.getElementById(`ed-ipa-lbl-${id}`);
  if (ipaEl) ipaEl.placeholder = lang === 'zh' ? 'Pinyin' : 'IPA';
  if (lblEl) lblEl.textContent = lang === 'zh' ? 'PINYIN' : 'IPA';
}

function saveEditWord(id) {
  const idx = vocab.findIndex(v => v.id === id);
  if (idx < 0) return;
  const newLang = document.getElementById(`ed-lang-${id}`)?.value === 'zh' ? 'zh' : 'en';
  const newWord = cleanRawWord(document.getElementById(`ed-word-${id}`)?.value, newLang);
  const newIpa = (document.getElementById(`ed-ipa-${id}`)?.value || '').trim();
  const newMeaning = (document.getElementById(`ed-meaning-${id}`)?.value || '').trim();
  const newExample = (document.getElementById(`ed-example-${id}`)?.value || '').trim();
  const newLevel = document.getElementById(`ed-level-${id}`)?.value === 'KIDS' ? 'KIDS' : 'ADULT';
  const newTag = (document.getElementById(`ed-tag-${id}`)?.value || '').trim().slice(0, 32);
  const newIcon = (document.getElementById(`ed-icon-${id}`)?.value || '').trim().slice(0, 220);

  if (!newWord) {
    showToast('Từ vựng không được trống.');
    return;
  }
  if (vocab.some(v => v.id !== id && v.word.toLowerCase() === newWord.toLowerCase())) {
    showToast(`"${newWord}" bị trùng.`);
    return;
  }
  vocab[idx] = {
    ...vocab[idx],
    word: newWord,
    lang: newLang,
    ipa: newIpa || (newLang === 'zh' ? '' : `/${newWord.toLowerCase()}/`),
    meaning: newMeaning || 'Chưa có nghĩa',
    example: newExample || fallbackEx(newWord, newLevel, newLang),
    level: newLevel,
    tag: newTag,
    icon: newIcon
  };
  editingWordId = null;
  saveVocab(true);
  queueWordUpsertForActivePet(vocab[idx]);
  sfxOk();
  showToast(`Đã lưu "${newWord}".`);
}

function deleteWord(id) {
  sfxPop();
  const target = vocab.find(v => v.id === id);
  vocab = vocab.filter(v => v.id !== id);
  if (editingWordId === id) editingWordId = null;
  saveVocab(true);
  if (target && target.word) {
    queueWordDeleteForActivePet(target.word);
  }
}

function clearVocab() {
  sfxPop();
  if (!confirm('Bạn có chắc muốn xóa tất cả từ vựng không?')) return;
  const removedWords = vocab.map(v => v.word).filter(Boolean);
  vocab = [];
  editingWordId = null;
  saveVocab(true);
  if (removedWords.length) {
    queueWordDeleteForActivePet(removedWords);
  }
  sfxErr();
  showToast('Đã xóa tất cả từ vựng.');
}

function renderVocabList() {
  const box = document.getElementById('vocab-list');
  if (!box) return;
  const q = (document.getElementById('search-vocab')?.value || '').toLowerCase().trim();
  const list = vocab.filter(v => {
    if (drawerFilter !== 'ALL' && v.level !== drawerFilter) return false;
    if (drawerLangFilter !== 'ALL' && (v.lang || 'en') !== drawerLangFilter) return false;
    if (drawerTagFilter === '__DUE__' && !isDueToday(v)) return false;
    if (drawerTagFilter === '__WEAK__' && !isWeakWord(v)) return false;
    if (drawerTagFilter === '__KIDS__' && v.level !== 'KIDS') return false;
    if (drawerTagFilter === '__ADULT__' && v.level !== 'ADULT') return false;
    if (!['ALL', '__DUE__', '__WEAK__', '__KIDS__', '__ADULT__'].includes(drawerTagFilter) && (v.tag || '') !== drawerTagFilter) return false;
    if (q && !(v.word.toLowerCase().includes(q) || v.meaning.toLowerCase().includes(q) || (v.ipa || '').toLowerCase().includes(q) || (v.tag || '').toLowerCase().includes(q))) return false;
    return true;
  });

  if (!list.length) {
    box.innerHTML = `<div class="bg-white border border-dashed border-[#131313]/30 rounded-2xl py-8 text-center micro-label text-[#525252]">Trống</div>`;
    return;
  }

  box.innerHTML = list.map(v => {
    const dueInfo = formatDueLabel(v.nextReviewAt ?? v.nextReview);
    const isEditing = editingWordId === v.id;
    const vLang = v.lang === 'zh' ? 'zh' : 'en';

    if (isEditing) {
      return `
        <div class="bg-white border-[2px] border-[#1C46F5] rounded-2xl p-3 space-y-2 stage-swap">
          <div class="grid grid-cols-12 gap-2">
            <div class="col-span-5">
              <input id="ed-word-${v.id}" type="text" value="${escHtml(v.word)}" placeholder="Từ vựng" class="neo-input w-full px-2.5 py-1.5 text-xs font-bold" />
            </div>
            <div class="col-span-4 relative">
              <span id="ed-ipa-lbl-${v.id}" class="sr-only">${vLang === 'zh' ? 'PINYIN' : 'IPA'}</span>
              <input id="ed-ipa-${v.id}" type="text" value="${escHtml(v.ipa)}" placeholder="${vLang === 'zh' ? 'Pinyin' : 'IPA'}" class="neo-input w-full px-2.5 py-1.5 text-xs font-mono" />
            </div>
            <div class="col-span-3">
              <select id="ed-lang-${v.id}" data-action="edit-lang-change" data-id="${v.id}" class="neo-input w-full px-2 py-1.5 text-xs font-extrabold cursor-pointer">
                <option value="en" ${vLang === 'en' ? 'selected' : ''}>EN</option>
                <option value="zh" ${vLang === 'zh' ? 'selected' : ''}>ZH</option>
              </select>
            </div>
          </div>
          <input id="ed-meaning-${v.id}" type="text" value="${escHtml(v.meaning)}" placeholder="Nghĩa" class="neo-input w-full px-3 py-1.5 text-xs font-semibold" />
          <input id="ed-example-${v.id}" type="text" value="${escHtml(v.example)}" placeholder="Ví dụ" class="neo-input w-full px-3 py-1.5 text-xs" />
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select id="ed-level-${v.id}" class="neo-input px-2.5 py-1.5 text-xs font-bold">
              <option value="KIDS" ${v.level === 'KIDS' ? 'selected' : ''}>Kids</option>
              <option value="ADULT" ${v.level === 'ADULT' ? 'selected' : ''}>Adult</option>
            </select>
            <input id="ed-tag-${v.id}" type="text" value="${escHtml(v.tag || '')}" placeholder="Tag" class="neo-input px-3 py-1.5 text-xs font-semibold" />
            <input id="ed-icon-${v.id}" type="text" value="${escHtml(v.icon || '')}" placeholder="Icon/URL" class="neo-input px-3 py-1.5 text-xs" />
          </div>
          <div class="flex justify-end gap-1.5 pt-1">
            <button type="button" data-action="start-edit-word" data-id="${v.id}" class="neo-btn-sm px-3 rounded-full bg-[#F7F7F7] border border-[#131313] text-xs font-bold cursor-pointer">Hủy</button>
            <button type="button" data-action="save-edit-word" data-id="${v.id}" class="neo-btn-sm px-4 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] text-xs font-extrabold cursor-pointer">Lưu</button>
          </div>
        </div>`;
    }

    const dotClass = isWeakWord(v)
      ? 'vocab-dot-weak'
      : (dueInfo.due ? 'vocab-dot-due' : 'vocab-dot-ok');

    return `
      <div class="vocab-item-card relative z-[1] bg-white border-[1.5px] rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <span class="vocab-status-dot ${dotClass} shrink-0" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="selectable-text font-extrabold text-[14.5px] theme-ink leading-snug word-wrap-safe">${escHtml(v.word)}</span>
              ${shouldShowIpa(v) ? `<span class="selectable-text font-mono text-[11px] theme-muted word-wrap-safe">${escHtml(v.ipa)}</span>` : ''}
            </div>
            <p class="selectable-text text-xs font-semibold theme-muted leading-snug word-wrap-safe mt-0.5">${escHtml(v.meaning)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" data-action="speak-vocab" data-word="${escHtml(v.word)}" data-lang="${vLang}" aria-label="Nghe ${escHtml(v.word)}" title="Nghe"
            class="vocab-action-btn rounded-full flex items-center justify-center cursor-pointer">
            ${SVG_ICONS.speaker(15)}
          </button>
          <button type="button" data-action="start-edit-word" data-id="${v.id}" aria-label="Sửa ${escHtml(v.word)}" title="Sửa"
            class="vocab-action-btn vocab-edit-btn rounded-full flex items-center justify-center cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button type="button" data-action="delete-word" data-id="${v.id}" aria-label="Xóa ${escHtml(v.word)}" title="Xóa"
            class="vocab-action-btn rounded-full flex items-center justify-center cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </div>
      </div>`;
  }).join('');
}

// ---- Modal Helpers (Background Scroll Lock + Mic Cleanup) ----
function syncBodyModalScrollLock() {
  const locked = openModalIds.size > 0;
  document.documentElement.classList.toggle('modal-open', locked);
  document.body.classList.toggle('modal-open', locked);
}

function syncMascotModalDuck() {
  const shouldHide = openModalIds.has('report-modal') || openModalIds.has('settings-drawer');
  document.getElementById('global-mascot-dock')?.classList.toggle('is-report-docked', shouldHide);
}

function openAnimatedModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  cancelAutoNextTimer();
  stopRecordingCleanup();
  openModalIds.add(id);
  syncBodyModalScrollLock();
  syncMascotModalDuck();
  el.classList.remove('hidden');
  requestAnimationFrame(() => el.classList.add('is-open'));
}

function closeAnimatedModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  openModalIds.delete(id);
  syncBodyModalScrollLock();
  syncMascotModalDuck();
  el.classList.remove('is-open');
  setTimeout(() => {
    if (!el.classList.contains('is-open')) el.classList.add('hidden');
  }, 190);
}

function openDrawer(focusQuick = false) {
  sfxPop();
  if (typeof silentBoot === 'undefined' || !silentBoot) {
    document.body.classList.remove('is-home-hub');
  }
  document.body.classList.add('is-study-active');
  document.body.classList.remove('home-drawer-open');
  const homeToggleBtn = document.getElementById('btn-toggle-home-card');
  if (homeToggleBtn) {
    homeToggleBtn.setAttribute('aria-expanded', 'false');
    homeToggleBtn.innerHTML = '<span>Hồ sơ</span>';
  }
  setMascotMode('study');
  setMascotState('reading', 0, 'default');
  mascotGreetBounce();
  vocabDirtyInDrawer = false;
  editingWordId = null;
  closeAnimatedModal('settings-drawer');
  renderSrsChart();
  renderTagChips();
  renderVocabList();
  openAnimatedModal('vocab-modal');
  if (focusQuick) setTimeout(() => document.getElementById('bulk-words')?.focus(), 140);
}

function closeDrawer() {
  sfxPop();
  editingWordId = null;
  closeAnimatedModal('vocab-modal');
  if (vocabDirtyInDrawer || !questions.length) {
    vocabDirtyInDrawer = false;
    startSession();
  } else {
    const rest = getRestMascotState();
    setMascotState(rest.state, 0, rest.variant);
  }
}

// ---- Print A4: Two Modes (Worksheet vs Answer Key) ----
function printVocabA4(mode = 'worksheet') {
  closeAnimatedModal('settings-drawer');
  const sheet = document.getElementById('print-sheet');
  const nowStr = new Date().toLocaleDateString('vi-VN');
  const lvl = document.getElementById('level-filter')?.value || 'ALL';
  const tag = document.getElementById('tag-filter')?.value || 'ALL';
  const lang = profile.langFilter || 'ALL';
  let items = getFilteredBaseVocab(vocab, lvl, tag, lang);
  if (!items.length) items = [...vocab];

  const isAnswerKey = mode === 'answerKey';
  const title = isAnswerKey
    ? `4Lingo — BẢN ĐÁP ÁN / ANSWER KEY (${items.length} TỪ)`
    : `4Lingo — PHIẾU HỌC SINH / WORKSHEET (${items.length} TỪ)`;

  const blankForPrint = (sentence, word) => {
    const res = transformSentenceWithWord(sentence, word, () => '____________');
    return res.matched ? res.html : `${res.html} ____________`;
  };

  const worksheetRows = items.map((v, i) => `
    <tr>
      <td style="text-align:center;font-weight:700">${i + 1}</td>
      <td><b>${escHtml(v.word)}</b>${v.lang === 'zh' ? ' <span style="font-size:9px">[ZH]</span>' : ''}</td>
      <td style="font-family:'IBM Plex Mono',monospace;font-size:10px">${shouldShowIpa(v) ? escHtml(v.ipa) : ''}</td>
      <td><span class="print-blank"></span></td>
      <td>${blankForPrint(v.example, v.word)}</td>
    </tr>`).join('');

  const answerKeyHtml = isAnswerKey ? `
    <div class="print-answer-section">
      <h2 style="margin:0 0 8px;font-size:14px;font-weight:800;text-transform:uppercase;">ĐÁP ÁN (ANSWER KEY)</h2>
      <table>
        <thead>
          <tr>
            <th style="width:28px">#</th>
            <th style="width:120px">Từ vựng</th>
            <th style="width:140px">Nghĩa</th>
            <th>Câu ví dụ đầy đủ</th>
          </tr>
        </thead>
        <tbody>
          ${items.map((v, i) => `
            <tr>
              <td style="text-align:center;font-weight:700">${i + 1}</td>
              <td><b>${escHtml(v.word)}</b></td>
              <td>${escHtml(v.meaning)}</td>
              <td>${escHtml(v.example)}</td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>` : '';

  sheet.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #131313;padding-bottom:8px;margin-bottom:12px;">
      <div>
        <h1 style="margin:0;font-size:17px;font-weight:800;">${title}</h1>
        <p style="margin:4px 0 0;font-size:11px;">
          ${isAnswerKey
            ? `Học viên: ${escHtml(profile.name || 'Lâm Vũ')} · Ngày: ${nowStr}`
            : `Họ tên: ____________________________ · Ngày: ${nowStr}`}
        </p>
      </div>
      <span style="font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:700;">4Lingo</span>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:28px">#</th>
          <th style="width:115px">Từ vựng</th>
          <th style="width:105px">IPA / Pinyin</th>
          <th style="width:145px">Nghĩa (Điền vào)</th>
          <th>Điền từ vào câu</th>
        </tr>
      </thead>
      <tbody>${worksheetRows}</tbody>
    </table>
    ${answerKeyHtml}`;
  setTimeout(() => window.print(), 120);
}

// ---- Media Recording & iOS-Safe Speech Recognition Cleanup (Never pauses/stops Mascot animations) ----
let activeSpeechRec = null;
let recAudioUrl = null;

function pickSupportedAudioMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm'];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch (_) {}
  }
  return '';
}

function setRecStatus(msg, tone = 'info') {
  const el = document.getElementById('rec-status-msg');
  if (!el) return;
  if (!msg) {
    el.textContent = '';
    el.classList.add('hidden');
    el.classList.remove('is-error', 'is-ok');
    return;
  }
  el.textContent = msg;
  el.classList.remove('hidden', 'is-error', 'is-ok');
  if (tone === 'error') el.classList.add('is-error');
  else if (tone === 'ok') el.classList.add('is-ok');
}

function stopRecordingCleanup() {
  if (activeSpeechRec) {
    try { activeSpeechRec.onresult = null; activeSpeechRec.onerror = null; activeSpeechRec.onend = null; } catch (_) {}
    try { activeSpeechRec.abort(); } catch (_) {
      try { activeSpeechRec.stop(); } catch (_) {}
    }
    activeSpeechRec = null;
  }
  try {
    if (recorder && recorder.state === 'recording') {
      recorder.stop();
    }
  } catch (_) {}
  if (activeMediaStream) {
    try { activeMediaStream.getTracks().forEach(t => t.stop()); } catch (_) {}
    activeMediaStream = null;
  }
  recorder = null;
  const btn = document.getElementById('rec-btn');
  if (btn && btn.classList.contains('ring-4')) {
    btn.innerHTML = `${SVG_ICONS.mic}<span>Thu âm</span>`;
    btn.classList.remove('ring-4', 'ring-[#D2FF52]');
  }
}

async function toggleRec() {
  const btn = document.getElementById('rec-btn');
  if ((recorder && recorder.state === 'recording') || activeSpeechRec) {
    stopRecordingCleanup();
    if (btn) {
      btn.innerHTML = `${SVG_ICONS.mic}<span class="font-mono text-[10.5px] mt-0.5">Thu lại</span>`;
      btn.classList.remove('ring-4', 'ring-[#D2FF52]');
    }
    return;
  }

  // CRITICAL for iOS Safari / PWA: release TTS audio session before opening Microphone
  try { stopAllSpeech(); } catch (_) {}
  if ('speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (_) {}
  }
  setRecStatus('Đang bật Micro...', 'info');
  await new Promise(resolve => setTimeout(resolve, 180));

  let startedAny = false;
  const SpeechRecCtor = window.SpeechRecognition || window.webkitSpeechRecognition;

  // 1. Audio Recording via MediaRecorder with iOS-compatible MIME type fallback
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    try {
      stopRecordingCleanup();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      activeMediaStream = stream;

      if (typeof MediaRecorder !== 'undefined') {
        const mimeType = pickSupportedAudioMimeType();
        recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        const finalMime = recorder.mimeType || mimeType || 'audio/mp4';
        chunks = [];
        recorder.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        recorder.onstop = () => {
          if (activeMediaStream) {
            try { activeMediaStream.getTracks().forEach(t => t.stop()); } catch (_) {}
            activeMediaStream = null;
          }
          if (chunks.length) {
            hasRecordedThisQ = true;
            const p = document.getElementById('rec-audio');
            if (p) {
              if (recAudioUrl) {
                try { URL.revokeObjectURL(recAudioUrl); } catch (_) {}
              }
              recAudioUrl = URL.createObjectURL(new Blob(chunks, { type: finalMime }));
              p.src = recAudioUrl;
              p.classList.remove('hidden');
            }
          }
        };
        recorder.start();
        startedAny = true;
      } else {
        setRecStatus('Trình duyệt không hỗ trợ ghi âm trực tiếp — bạn hãy đọc to rồi bấm Xong nhé!', 'error');
      }
    } catch (err) {
      stopRecordingCleanup();
      const name = err && err.name ? String(err.name) : '';
      let errMsg = 'Không thể bật Micro. Hãy kiểm tra quyền Micro trên thiết bị.';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
        errMsg = 'Chưa cấp quyền Micro trong Safari (Cài đặt / Safari / Micro).';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        errMsg = 'Không tìm thấy Micro trên thiết bị.';
      }
      setRecStatus(errMsg, 'error');
      showToast(errMsg);
      return;
    }
  } else if (!SpeechRecCtor) {
    const msg = 'Trình duyệt chưa hỗ trợ thu âm hoặc nhận diện giọng nói tự động.';
    setRecStatus(msg, 'error');
    showToast(msg);
    return;
  }

  // 2. Optional SpeechRecognition (with clear Vietnamese messages if unsupported or errored)
  if (SpeechRecCtor) {
    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = e => {
        const heard = e?.results?.[0]?.[0]?.transcript?.trim() || '';
        const target = String(questions[qIdx]?.item?.word || '').trim().toLowerCase();
        if (heard) {
          hasRecordedThisQ = true;
          const match = target && heard.toLowerCase().includes(target);
          setRecStatus(
            match ? `Nghe rõ rồi: "${heard}" — Phát âm chuẩn lắm!` : `Máy nghe được: "${heard}" (bạn có thể nghe lại hoặc thử nói lại).`,
            match ? 'ok' : 'info'
          );
        }
      };
      rec.onerror = e => {
        const code = e && e.error ? String(e.error) : '';
        if (code === 'aborted') return;
        const map = {
          'not-allowed': 'Chưa cấp quyền Micro trong Safari.',
          'service-not-allowed': 'Safari chưa bật nhận diện giọng nói — bạn vẫn có thể thu âm và nghe lại bên dưới.',
          'no-speech': 'Chưa nghe thấy giọng nói, hãy nói gần Micro và rõ hơn nhé!',
          'audio-capture': 'Không thu được âm thanh từ Micro trên thiết bị.'
        };
        setRecStatus(map[code] || 'Trình duyệt tạm chưa nhận diện tự động — bạn vẫn có thể nghe lại bản thu bên dưới.', 'error');
      };
      rec.onend = () => {
        activeSpeechRec = null;
      };
      activeSpeechRec = rec;
      rec.start();
      startedAny = true;
      setRecStatus('Đang nghe... Hãy đọc to từ tiếng Anh nhé!', 'info');
    } catch (_) {
      activeSpeechRec = null;
      if (startedAny) {
        setRecStatus('Đang thu âm... (Trình duyệt chưa bật nhận diện tự động, bấm Dừng để nghe lại).', 'info');
      }
    }
  } else if (startedAny) {
    setRecStatus('Đang thu âm... (Trình duyệt chưa hỗ trợ nhận diện tự động, bấm Dừng để nghe lại).', 'info');
  }

  if (startedAny && btn) {
    btn.innerHTML = `${SVG_ICONS.stop}<span class="font-mono text-[10.5px] mt-0.5">Dừng</span>`;
    btn.classList.add('ring-4', 'ring-[#D2FF52]');
  }
}

function completeSpeakQ() {
  stopRecordingCleanup();
  if (!hasRecordedThisQ && !speakWarnedThisQ) {
    speakWarnedThisQ = true;
    showToast('Bấm Thu âm, hoặc bấm Xong lần nữa.');
    return;
  }
  submitAns('ok', 'ok', 'exact');
}

// ---- Clean MCQ Distractor Builder (No truncation, no duplicates, no substring overlap) ----
function normalizeOptionKey(val) {
  return String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function isCleanOptionText(val) {
  const s = String(val || '').trim();
  if (!s) return false;
  if (s.includes('...') || s.includes('…')) return false;
  if (s.toLowerCase() === 'chưa có nghĩa') return false;
  return true;
}

function overlapsExistingOption(candidateNorm, chosenNorms) {
  for (const existing of chosenNorms) {
    if (candidateNorm === existing) return true;
    if (candidateNorm.length >= 3 && existing.length >= 3) {
      if (candidateNorm.includes(existing) || existing.includes(candidateNorm)) return true;
    }
  }
  return false;
}

function opts4(target, key) {
  const targetVal = String(target?.[key] || '').trim();
  const targetNorm = normalizeOptionKey(targetVal);
  const chosen = [targetVal];
  const chosenNorms = [targetNorm];

  const sameLang = vocab.filter(v => v && v.id !== target.id && (v.lang || 'en') === (target.lang || 'en'));
  const otherLang = vocab.filter(v => v && v.id !== target.id && (v.lang || 'en') !== (target.lang || 'en'));
  const shuffledSources = [
    ...sameLang.sort(() => Math.random() - 0.5),
    ...otherLang.sort(() => Math.random() - 0.5)
  ];

  // Strict pass: distinct items, clean text, no duplicate or substring overlap
  for (const v of shuffledSources) {
    if (chosen.length >= 4) break;
    const cand = String(v[key] || '').trim();
    if (!isCleanOptionText(cand)) continue;
    const norm = normalizeOptionKey(cand);
    if (overlapsExistingOption(norm, chosenNorms)) continue;
    chosen.push(cand);
    chosenNorms.push(norm);
  }

  // Fallback pass (if vocab is very small): still strictly unique & no "..."
  if (chosen.length < 4) {
    for (const v of shuffledSources) {
      if (chosen.length >= 4) break;
      const cand = String(v[key] || '').trim();
      if (!isCleanOptionText(cand)) continue;
      const norm = normalizeOptionKey(cand);
      if (chosenNorms.includes(norm)) continue;
      chosen.push(cand);
      chosenNorms.push(norm);
    }
  }

  return chosen.sort(() => Math.random() - 0.5).slice(0, 4);
}

function validateMcqOptions(opts, answer) {
  if (!Array.isArray(opts) || opts.length < 2) return false;
  const ansNorm = normalizeOptionKey(answer);
  if (!ansNorm || String(answer).includes('...') || String(answer).includes('…')) return false;
  const seen = new Set();
  let hasAnswer = false;
  for (const o of opts) {
    const s = String(o || '').trim();
    if (!s || s.includes('...') || s.includes('…')) return false;
    const n = normalizeOptionKey(s);
    if (seen.has(n)) return false;
    seen.add(n);
    if (n === ansNorm) hasAnswer = true;
  }
  return hasAnswer;
}

function splitSentenceTokens(example, lang = 'en') {
  const clean = String(example || '').trim();
  if (!clean) return [];
  if (lang === 'zh' || (isCjk(clean) && !clean.includes(' '))) {
    const stripped = clean.replace(/[。！？，、,.!?“”"']/g, '').trim();
    const chars = [...stripped].filter(ch => ch.trim());
    if (chars.length <= 7) return chars;
    const chunksArr = [];
    for (let i = 0; i < chars.length; i += 2) {
      chunksArr.push(chars.slice(i, i + 2).join(''));
    }
    return chunksArr;
  }
  return clean.split(/\s+/).filter(Boolean);
}

function buildSessionList(customItems = null) {
  const lvl = document.getElementById('level-filter')?.value || 'ALL';
  const tag = document.getElementById('tag-filter')?.value || 'ALL';
  const lang = profile.langFilter || 'ALL';
  const mod = document.getElementById('mod-filter')?.value || 'ALL';

  let rawPool;
  if (customItems?.length) {
    rawPool = customItems;
  } else if (queueMode === 'TODAY') {
    rawPool = getDueWords(vocab, lvl, tag, lang);
  } else if (queueMode === 'WEAK') {
    rawPool = getWeakWords(vocab, lvl, tag, lang);
  } else {
    rawPool = getFilteredBaseVocab(vocab, lvl, tag, lang);
  }

  const pool = rawPool.filter(Boolean);
  if (!pool.length) return [];

  const orderedPool = customItems?.length
    ? [...pool]
    : [...pool].sort((a, b) => {
        const aPri = ((a.wrongStreak || 0) >= 2 ? 3 : 0) + ((a.wrongCount || 0) > 0 ? 1 : 0) + (isDueToday(a) ? 2 : 0);
        const bPri = ((b.wrongStreak || 0) >= 2 ? 3 : 0) + ((b.wrongCount || 0) > 0 ? 1 : 0) + (isDueToday(b) ? 2 : 0);
        return bPri - aPri;
      });

  const isTargetedQueue = Boolean(customItems?.length) || queueMode !== 'ALL';
  const count = isTargetedQueue
    ? Math.min(12, Math.max(orderedPool.length, Math.min(10, orderedPool.length * 2)))
    : 10;

  const list = [];
  let prevMod = -1;
  let prevWordId = null;
  const allMods = (enabledStudyMods && enabledStudyMods.length) ? enabledStudyMods : ALL_STUDY_MODS;
  let modBag = [];

  for (let i = 0; i < count; i++) {
    let chosenMod;
    if (mod !== 'ALL') {
      const parsedMod = Number(mod) || 1;
      chosenMod = parsedMod === 4 ? 3 : (parsedMod === 6 ? 5 : parsedMod);
    } else {
      if (!modBag.length) {
        modBag = [...allMods].sort(() => Math.random() - 0.5);
        if (modBag[0] === prevMod && modBag.length > 1) {
          [modBag[0], modBag[1]] = [modBag[1], modBag[0]];
        }
      }
      chosenMod = modBag.shift();
      if (chosenMod === prevMod) {
        chosenMod = allMods[(allMods.indexOf(chosenMod) + 1) % allMods.length];
      }
    }
    prevMod = chosenMod;

    let chosenItem;
    if (isTargetedQueue) {
      chosenItem = orderedPool[i % orderedPool.length];
    } else {
      const candidates = orderedPool.length > 1
        ? orderedPool.filter(x => x.id !== prevWordId)
        : orderedPool;
      const idx = Math.random() < 0.65
        ? Math.floor(Math.random() * Math.min(candidates.length, Math.max(3, Math.ceil(candidates.length * 0.5))))
        : Math.floor(Math.random() * candidates.length);
      chosenItem = candidates[idx] || orderedPool[0];
    }
    prevWordId = chosenItem.id;
    // Never schedule example-dependent modes (5: Sentence Scramble, 10: Context Cloze) if word lacks a real valid example
    const hasRealEx = isValidExample(chosenItem.example, chosenItem.word, chosenItem.lang || 'en');
    const safeMod = (!hasRealEx && (chosenMod === 5 || chosenMod === 10 || chosenMod === 4)) ? 1 : chosenMod;
    list.push({ num: i + 1, mod: safeMod, item: chosenItem });
  }
  return list;
}

// ---- Active Study Session Persistence (Protects progress across iOS PWA app switching) ----
function clearActiveSession() {
  clearActiveSessionStorage();
}

function saveActiveSession() {
  try {
    const repOpen = !document.getElementById('report-modal')?.classList.contains('hidden');
    if (repOpen || !Array.isArray(questions) || !questions.length) {
      clearActiveSession();
      return;
    }
    const resumeIdx = answeredCurrentQ ? (qIdx + 1) : qIdx;
    if (resumeIdx >= questions.length || (profile.heartsMode && hearts <= 0)) {
      clearActiveSession();
      return;
    }
    const payload = {
      savedAt: Date.now(),
      queueMode,
      levelFilter: document.getElementById('level-filter')?.value || 'ALL',
      tagFilter: document.getElementById('tag-filter')?.value || 'ALL',
      modFilter: document.getElementById('mod-filter')?.value || 'ALL',
      qIdx: resumeIdx,
      score,
      combo,
      maxCombo,
      hearts,
      elapsed,
      sessionStartRankLv,
      xpAwardedIds: [...sessionXpAwardedIds],
      leveledUpWordIds: [...sessionLeveledUpWordIds],
      retryCounts: sessionRetryCounts || {},
      queue: questions.map(q => ({
        num: q.num,
        mod: q.mod,
        itemId: q.item ? q.item.id : null,
        isRetry: Boolean(q.isRetry),
        _requeued: Boolean(q._requeued)
      })),
      records: records.map(r => ({
        num: r.num,
        itemId: r.item ? r.item.id : null,
        userVal: r.userVal,
        ansVal: r.ansVal,
        ok: Boolean(r.ok)
      }))
    };
    saveActiveSessionStorage(payload);
  } catch (_) {}
}

function startSessionTimerFromElapsed() {
  clearInterval(timerId);
  let rem = Math.max(1, 600 - Math.max(0, Number(elapsed) || 0));
  const timerEl = document.getElementById('timer-txt');
  if (timerEl) {
    timerEl.textContent = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
  }
  timerId = setInterval(() => {
    elapsed++; rem = Math.max(0, rem - 1);
    if (timerEl) timerEl.textContent = `${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
    if (rem === 0) finishSession();
  }, 1000);
}

function tryRestoreActiveSession() {
  try {
    const data = loadActiveSessionStorage();
    if (!data || !Array.isArray(data.queue) || !data.queue.length) return false;
    // Expire stale snapshots after 12 hours
    if (Date.now() - Number(data.savedAt || 0) > 12 * 3600000) {
      clearActiveSession();
      return false;
    }
    const byId = new Map(vocab.map(v => [String(v.id), v]));
    const restoredQueue = data.queue
      .map(entry => {
        const item = byId.get(String(entry.itemId));
        if (!item) return null;
        const rawMod = Math.min(11, Math.max(1, Number(entry.mod) || 1));
        return {
          num: Number(entry.num) || 1,
          mod: rawMod === 4 ? 3 : (rawMod === 6 ? 5 : rawMod),
          item,
          isRetry: Boolean(entry.isRetry),
          _requeued: Boolean(entry._requeued)
        };
      })
      .filter(Boolean);

    const nextIdx = Math.max(0, Number(data.qIdx) || 0);
    if (!restoredQueue.length || nextIdx >= restoredQueue.length) {
      clearActiveSession();
      return false;
    }
    // Only restore when user had real progress or mid-session state
    const restoredRecords = Array.isArray(data.records)
      ? data.records
          .map(r => {
            const item = byId.get(String(r.itemId));
            if (!item) return null;
            return { num: Number(r.num) || 1, item, userVal: r.userVal || '', ansVal: r.ansVal || '', ok: Boolean(r.ok) };
          })
          .filter(Boolean)
      : [];
    if (nextIdx === 0 && restoredRecords.length === 0) {
      return false;
    }

    queueMode = ['ALL', 'TODAY', 'WEAK'].includes(data.queueMode) ? data.queueMode : 'ALL';
    const lvlEl = document.getElementById('level-filter');
    const tagEl = document.getElementById('tag-filter');
    const modEl = document.getElementById('mod-filter');
    if (lvlEl && data.levelFilter) lvlEl.value = data.levelFilter;
    if (tagEl && data.tagFilter && [...tagEl.options].some(o => o.value === data.tagFilter)) tagEl.value = data.tagFilter;
    if (modEl && data.modFilter) modEl.value = data.modFilter;

    questions = restoredQueue;
    qIdx = nextIdx;
    score = Math.max(0, Number(data.score) || 0);
    combo = Math.max(0, Number(data.combo) || 0);
    maxCombo = Math.max(combo, Number(data.maxCombo) || 0);
    hearts = Math.min(5, Math.max(1, Number(data.hearts) || 5));
    elapsed = Math.max(0, Number(data.elapsed) || 0);
    sessionStartRankLv = Number(data.sessionStartRankLv) || getActiveLevelInfo().lv;
    sessionXpAwardedIds = new Set(Array.isArray(data.xpAwardedIds) ? data.xpAwardedIds : []);
    sessionLeveledUpWordIds = new Set(Array.isArray(data.leveledUpWordIds) ? data.leveledUpWordIds : []);
    sessionRetryCounts = (data.retryCounts && typeof data.retryCounts === 'object') ? data.retryCounts : {};
    records = restoredRecords;

    updateQueuePills();
    if (typeof silentBoot === 'undefined' || !silentBoot) {
    document.body.classList.remove('is-home-hub');
  }
  document.body.classList.add('is-study-active');
  document.body.classList.remove('home-drawer-open');
  const homeToggleBtn = document.getElementById('btn-toggle-home-card');
  if (homeToggleBtn) {
    homeToggleBtn.setAttribute('aria-expanded', 'false');
    homeToggleBtn.innerHTML = '<span>Hồ sơ</span>';
  }
  setMascotMode('study');
    const rest = getRestMascotState();
    setMascotState(rest.state, 0, rest.variant);
    updateComboUI(false);
    renderHearts();
    startSessionTimerFromElapsed();
    renderQ();
    return true;
  } catch (_) {
    clearActiveSession();
    return false;
  }
}

function startSession(customItems = null, silentBoot = false) {
  cancelAutoNextTimer();
  stopRecordingCleanup();
  clearActiveSession();
  isSubmittingChoice = false;
  isAdvancingQ = false;
  answeredCurrentQ = false;
  if (!silentBoot) sfxPop();
  updateQueuePills();
  questions = buildSessionList(customItems);
  if (!questions.length) {
    document.body.classList.remove('is-study-active', 'home-drawer-open');
    if (!vocab.length) {
      document.body.classList.add('is-home-hub');
      renderHomeHubUI();
      return;
    }
    setMascotMode('prominent');
    setMascotState('thinking', 0);
    const emptyTitle = queueMode === 'TODAY'
      ? 'ĐÃ XONG HÔM NAY!'
      : queueMode === 'WEAK'
      ? 'KHÔNG CÓ TỪ YẾU'
      : 'CHƯA CÓ TỪ PHÙ HỢP';
    document.getElementById('stage').innerHTML = `
      <div class="text-center space-y-3 py-8">
        <p class="neo-display text-lg text-[#131313]">${emptyTitle}</p>
        <div class="flex items-center justify-center gap-2 flex-wrap">
          ${queueMode !== 'ALL' ? `<button type="button" data-action="toggle-queue-mode" data-mode="${escHtml(queueMode)}" class="neo-btn px-4 rounded-full bg-white border-[1.5px] border-[#131313] text-[#131313] text-xs font-extrabold cursor-pointer">Học tất cả</button>` : ''}
          <button type="button" data-action="open-drawer-quick" class="neo-btn px-4 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] text-xs font-extrabold cursor-pointer">+ Thêm từ</button>
        </div>
      </div>`;
    return;
  }
  if (typeof silentBoot === 'undefined' || !silentBoot) {
    document.body.classList.remove('is-home-hub');
  }
  document.body.classList.add('is-study-active');
  document.body.classList.remove('home-drawer-open');
  const homeToggleBtn = document.getElementById('btn-toggle-home-card');
  if (homeToggleBtn) {
    homeToggleBtn.setAttribute('aria-expanded', 'false');
    homeToggleBtn.innerHTML = '<span>Hồ sơ</span>';
  }
  setMascotMode('study');
  if (!silentBoot) {
    if (queueMode === 'WEAK') {
      setMascotState('determined', 2000, 'default');
      showMascotBubble(pickMascotLine('determined'), 2800);
    } else {
      const startState = isLateNightHour() ? 'late_night' : 'ready';
      setMascotState(startState, 1900, startState === 'ready' ? (Math.random() < 0.35 ? 'bow' : 'wave') : 'default');
      showMascotBubble(pickMascotLine('ready', { blendLateNight: true }), 2800);
    }
  } else {
    const rest = getRestMascotState();
    setMascotState(rest.state, 0, rest.variant);
  }
  qIdx = 0; score = 0; elapsed = 0; records = [];
  combo = 0; maxCombo = 0; hearts = 5;
  sessionXpAwardedIds = new Set();
  sessionLeveledUpWordIds = new Set();
  sessionRetryCounts = {};
  sessionStartRankLv = getActiveLevelInfo().lv;
  updateComboUI(false);
  renderHearts();
  startSessionTimerFromElapsed();
  renderQ();
}

function showStreakCallout(label) {
  const el = document.getElementById('streak-callout');
  if (!el) return;
  el.textContent = label;
  el.classList.remove('hidden');
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(el._hideTid);
  el._hideTid = setTimeout(() => el.classList.add('hidden'), 1120);
}

function updateComboUI(animate = true) {
  const badge = document.getElementById('combo-badge');
  const txt = document.getElementById('combo-txt');
  const trackWrap = document.getElementById('progress-track-wrap');
  if (trackWrap) trackWrap.classList.toggle('is-streak-glow', combo >= 3);
  if (!badge) return;
  if (combo >= 3) {
    if (txt) txt.textContent = `${combo} IN A ROW!`;
    badge.classList.remove('hidden');
    badge.classList.add('inline-flex');
    if (animate) {
      badge.classList.remove('combo-pop');
      void badge.offsetWidth;
      badge.classList.add('combo-pop');
      if (combo === 3 || combo === 5 || combo === 10 || (combo > 10 && combo % 5 === 0)) {
        const calloutText = combo >= 10
          ? `${combo} IN A ROW!`
          : (combo === 5 ? '5 IN A ROW!' : (combo === 3 ? 'AWESOME!' : 'PERFECT!'));
        showStreakCallout(calloutText);
        launchKidConfetti();
      }
    }
  } else {
    badge.classList.add('hidden');
    badge.classList.remove('inline-flex');
  }
}

function renderStageErrorCard(message) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  stage.style.opacity = '1';
  stage.style.visibility = 'visible';
  stage.innerHTML = `
    <div class="w-full max-w-md bg-[#F7F7F7] border-[1.5px] border-[#131313] rounded-3xl p-5 text-center space-y-3">
      <div class="w-11 h-11 mx-auto rounded-2xl bg-[#1C46F5] text-[#D2FF52] border-[1.5px] border-[#131313] flex items-center justify-center">
        ${SVG_ICONS.alert}
      </div>
      <div class="neo-display text-lg text-[#131313]">LỖI HIỂN THỊ</div>
      <p class="text-xs font-medium text-[#525252]">${escHtml(message || '')}</p>
      <button type="button" data-action="skip-q"
        class="neo-btn px-5 rounded-full bg-[#131313] text-[#D2FF52] text-xs font-extrabold cursor-pointer">
        Bỏ qua
      </button>
    </div>`;
}

function renderQ() {
  cancelAutoNextTimer();
  stopRecordingCleanup();
  isSubmittingChoice = false;
  isAdvancingQ = false;
  answeredCurrentQ = false;
  feedbackShownAt = 0;
  usedHintThisQ = false;
  hintRevealCount = 0;
  progHintStep = 0;
  hasRecordedThisQ = false;
  speakWarnedThisQ = false;
  lastAnswerSnapshot = null;
  const fbNextBtn = document.getElementById('fb-next');
  if (fbNextBtn) fbNextBtn.disabled = false;

  const hintBar = document.getElementById('prog-hint-bar');
  if (hintBar) {
    hintBar.innerHTML = '';
    hintBar.classList.add('hidden');
  }
  setHintButtonState(true, false);

  const stageCard = document.getElementById('stage-card');
  if (stageCard) {
    stageCard.classList.remove('stagger-in', 'animate-shake', 'stage-correct-flash');
    stageCard.style.opacity = '1';
  }

  document.getElementById('feedback')?.classList.add('hidden');
  syncMascotFeedbackClearance();
  resetMascotIdleWatch();

  if (!Array.isArray(questions) || !questions.length) {
    return startSession();
  }
  if (qIdx < 0) qIdx = 0;

  const total = questions.length;
  const scoreEl = document.getElementById('score-txt');
  const counterEl = document.getElementById('q-counter');
  const progEl = document.getElementById('progress-fill');
  if (scoreEl) scoreEl.textContent = score;
  if (counterEl) counterEl.textContent = `${Math.min(qIdx + 1, total)}/${total}`;
  if (progEl) progEl.style.transform = `scaleX(${Math.max(0, Math.min(1, qIdx / total))})`;

  if (qIdx >= questions.length || (profile.heartsMode && hearts <= 0)) {
    return finishSession();
  }

  const stage = document.getElementById('stage');
  if (!stage) return;

  try {
    const qEntry = questions[qIdx];
    if (!qEntry || !qEntry.item) {
      throw new Error('Thiếu dữ liệu từ vựng.');
    }

    const rawMod = Number(qEntry.mod) || 1;
    const rawItem = qEntry.item;
    const itemLang = rawItem.lang === 'zh' || isCjk(rawItem.word) ? 'zh' : 'en';
    const rawEx = String(rawItem.example || '').trim();
    const validEx = isValidExample(rawEx, rawItem.word, itemLang) ? rawEx : '';
    // Pre-render sanity check: if example mode lacks a real valid example, fallback cleanly to direct Word -> Meaning
    let mod = (!validEx && (rawMod === 5 || rawMod === 10 || rawMod === 4)) ? 1 : rawMod;
    const item = {
      id: rawItem.id || qIdx + 1,
      word: String(rawItem.word || '').trim() || 'Word',
      ipa: String(rawItem.ipa || '').trim(),
      meaning: String(rawItem.meaning || '').trim() || 'Chưa có nghĩa',
      example: validEx,
      level: rawItem.level === 'KIDS' ? 'KIDS' : 'ADULT',
      lang: itemLang,
      srs: Math.min(5, Math.max(1, Number(rawItem.srs) || 1)),
      wrongCount: Math.max(0, Number(rawItem.wrongCount) || 0),
      wrongStreak: Math.max(0, Number(rawItem.wrongStreak) || 0),
      tag: String(rawItem.tag || '').trim(),
      icon: String(rawItem.icon || '').trim()
    };

    const langBadge = document.getElementById('lang-badge');
    const srsBadge = document.getElementById('srs-badge');
    const leechBadge = document.getElementById('leech-badge');
    const tagBadge = document.getElementById('tag-badge');
    const retryBadge = document.getElementById('retry-badge');
    if (retryBadge) retryBadge.classList.toggle('hidden', !qEntry.isRetry);
    if (langBadge) {
      langBadge.textContent = item.lang.toUpperCase();
      langBadge.classList.toggle('hidden', item.lang !== 'zh');
    }
    if (srsBadge) srsBadge.textContent = `S${item.srs}`;
    if (leechBadge) leechBadge.classList.toggle('hidden', item.wrongStreak < 2);
    if (tagBadge) {
      if (item.tag) {
        tagBadge.textContent = `#${item.tag}`;
        tagBadge.classList.remove('hidden');
        tagBadge.classList.add('hidden', 'sm:inline-flex');
      } else {
        tagBadge.classList.add('hidden');
        tagBadge.classList.remove('sm:inline-flex');
      }
    }

    const titles = {
      1: 'Nghe & chọn',
      2: 'Ghép chữ',
      3: 'Chọn từ',
      4: 'Điền câu',
      5: 'Ghép câu',
      7: 'Nối cặp',
      8: 'Luyện nói',
      9: 'Nghe chép',
      10: 'Ngữ cảnh',
      11: 'Flashcard'
    };
    const titleEl = document.getElementById('mod-title');
    if (titleEl) titleEl.textContent = titles[mod] || titles[1];

    const qTypeBadge = document.getElementById('q-type-badge');
    if (qTypeBadge) {
      qTypeBadge.classList.remove('is-review', 'is-hard');
      if (qEntry.isRetry || (Number(item.wrongStreak) || 0) >= 2 || (Number(item.wrongCount) || 0) > 0) {
        qTypeBadge.textContent = 'THỬ THÁCH KHÓ';
        qTypeBadge.classList.add('is-hard');
      } else if ((Number(item.srs) || 1) <= 1) {
        qTypeBadge.textContent = 'TỪ MỚI';
      } else {
        qTypeBadge.textContent = 'ÔN TẬP';
        qTypeBadge.classList.add('is-review');
      }
    }

    let nextHtml = '';

    if (mod === 1 || mod === 3 || mod === 10) {
      let isWord = mod === 3;
      let ans = isWord ? item.word : item.meaning;
      let opts = opts4(item, isWord ? 'word' : 'meaning');
      // Sanity check: ensure clean, non-truncated, unique options; fallback to direct Word -> Meaning if needed
      if (!validateMcqOptions(opts, ans)) {
        mod = 1;
        isWord = false;
        ans = item.meaning;
        opts = opts4(item, 'meaning');
      }
      const head = mod === 1
        ? `<div class="flex flex-col items-center gap-2.5 w-full">
            <button type="button" data-smart-audio="word" data-no-tap-next="true" aria-label="Nghe từ (chạm 2 lần hoặc giữ để nghe chậm 0.75x)" title="Chạm: 1x · Chạm đúp/Giữ: 0.75x"
              class="smart-audio-trigger neo-btn px-5 py-3 rounded-3xl bg-[#1C46F5] border-[2px] border-[#131313] text-[#D2FF52] inline-flex items-center justify-center gap-2.5 cursor-pointer hover:brightness-110">
              ${SVG_ICONS.speaker(24)}
              <span class="neo-display text-xl sm:text-2xl text-white">${escHtml(item.word)}</span>
            </button>
            <div class="text-xs font-bold opacity-70">What does "${escHtml(item.word)}" mean? <span class="bilingual-sub-inline">"${escHtml(item.word)}" nghĩa là gì?</span></div>
          </div>`
        : mod === 3
        ? `<div class="bg-[#F7F7F7] border-[1.5px] border-[#131313] rounded-3xl px-5 sm:px-7 py-4 sm:py-5 text-center space-y-1.5 max-w-full w-full">
            <div class="selectable-text neo-display kid-meaning vocab-word-fit text-[#131313]">${escHtml(item.meaning)}</div>
            ${shouldShowIpa(item) ? `<div class="selectable-text kid-ipa font-mono text-xs sm:text-sm text-[#525252] word-wrap-safe">${escHtml(item.ipa)}</div>` : ''}
          </div>`
        : `<div data-smart-audio="example" data-no-tap-next="true" role="button" tabindex="0" aria-label="Nghe câu ví dụ (chạm 2 lần để nghe chậm 0.75x)"
            class="smart-audio-trigger bg-[#F7F7F7] border-[1.5px] border-[#131313] rounded-3xl p-4 sm:p-6 text-left max-w-xl w-full">
            <p class="selectable-text kid-sentence font-bold text-base sm:text-xl text-[#131313] leading-relaxed word-wrap-safe">"${highlightWordHTML(item.example, item.word)}"</p>
          </div>`;

      nextHtml = `
        <div class="w-full max-w-2xl space-y-4 sm:space-y-5 text-center">
          <div class="q-prompt-box">${head}</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${opts.map((o, idx) => `
              <button type="button" data-qkey="${KEYS[idx]}" data-action="press-choice" data-val="${escHtml(o)}" data-ans="${escHtml(ans)}"
                class="mcq-btn neo-btn bg-white border-[1.5px] border-[#131313] hover:bg-[#F7F7F7] rounded-2xl p-3.5 sm:p-4 font-bold text-sm sm:text-base text-left flex items-center gap-3 cursor-pointer min-w-0">
                <span class="kbd-hint kid-hide hidden sm:flex w-7 h-7 rounded-lg bg-[#131313] text-[#D2FF52] font-mono text-xs font-bold items-center justify-center shrink-0">${KEYS[idx]}</span>
                <span class="leading-snug text-[#131313] word-wrap-safe min-w-0">${escHtml(o)}</span>
              </button>`).join('')}
          </div>
        </div>`;
    } else if (mod === 2) {
      spellPick = []; spellHist = [];
      const letters = item.word.replace(/[^a-zA-Z0-9\u3400-\u9fff\uf900-\ufaff]/g, '').toUpperCase().split('');
      if (!letters.length) throw new Error('Không có ký tự để ghép.');
      const pool = [...letters].sort(() => Math.random() - 0.5);
      nextHtml = `
        <div class="w-full max-w-xl space-y-4 sm:space-y-5 text-center">
          <div class="q-prompt-box">
            <div class="space-y-1">
              <div class="selectable-text neo-display kid-meaning vocab-word-fit text-[#131313]">${escHtml(item.meaning)}</div>
              ${shouldShowIpa(item) ? `<div class="selectable-text kid-ipa font-mono text-xs sm:text-sm text-[#525252] word-wrap-safe">${escHtml(item.ipa)}</div>` : ''}
            </div>
          </div>
          <div id="spell-slots" class="min-h-[58px] bg-[#F7F7F7] border-[1.5px] border-dashed border-[#131313] rounded-2xl p-2.5 flex flex-wrap justify-center items-center gap-2"></div>
          <div id="spell-pool" class="flex flex-wrap justify-center gap-2">
            ${pool.map((c, i) => `<button type="button" id="sp-${i}" data-action="pick-letter" data-ch="${escHtml(c)}"
              class="neo-btn w-12 h-12 rounded-xl bg-white border-[1.5px] border-[#131313] hover:bg-[#D2FF52] font-mono font-bold text-lg cursor-pointer">${escHtml(c)}</button>`).join('')}
          </div>
          <div class="flex flex-wrap justify-center gap-2 pt-1">
            <button type="button" data-action="hint-mod2" data-no-tap-next="true"
              class="neo-btn inline-flex items-center gap-1.5 px-3.5 rounded-full bg-white border-[1.5px] border-[#1C46F5] text-[#1C46F5] hover:bg-[#1C46F5] hover:text-white text-xs font-extrabold cursor-pointer">
              ${SVG_ICONS.spark}
              <span>Gợi ý</span>
            </button>
            <button type="button" data-action="pop-letter" data-no-tap-next="true"
              class="neo-btn px-4 rounded-full bg-[#F7F7F7] border-[1.5px] border-[#131313] text-xs font-extrabold cursor-pointer">
              Xóa
            </button>
            <button type="button" data-action="submit-spell" data-target="${escHtml(letters.join(''))}" data-no-tap-next="true"
              class="neo-btn px-5 rounded-full bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313] text-xs font-extrabold cursor-pointer">
              Kiểm tra
            </button>
          </div>
        </div>`;
    } else if (mod === 5) {
      sentPick = [];
      const words = splitSentenceTokens(item.example, item.lang);
      const shuf = [...words].sort(() => Math.random() - 0.5);
      nextHtml = `
        <div class="w-full max-w-2xl space-y-4 text-center">
          <div class="q-prompt-box">
            <div class="flex items-center justify-center gap-2 flex-wrap text-sm font-bold text-[#525252]">
              <button type="button" data-smart-audio="word" data-no-tap-next="true" aria-label="Nghe từ (chạm 2 lần để nghe chậm 0.75x)"
                class="smart-audio-trigger px-3 py-1 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] font-extrabold cursor-pointer">${escHtml(item.word)}</button>
              <span class="selectable-text word-wrap-safe">${escHtml(item.meaning)}</span>
            </div>
          </div>
          <div id="sent-slots" class="min-h-[60px] bg-[#F7F7F7] border-[1.5px] border-dashed border-[#131313] rounded-2xl p-3 flex flex-wrap gap-2 items-center"></div>
          <div class="flex flex-wrap justify-center gap-2">
            ${shuf.map((w, i) => `<button type="button" id="sc-${i}" data-action="pick-chip" data-word="${escHtml(w)}"
              class="neo-btn bg-white border-[1.5px] border-[#131313] hover:bg-[#D2FF52] px-3.5 rounded-xl text-sm font-bold cursor-pointer max-w-full word-wrap-safe">${escHtml(w)}</button>`).join('')}
          </div>
          <div class="flex flex-wrap justify-center gap-2 pt-1">
            <button type="button" data-action="undo-chip" data-no-tap-next="true"
              class="neo-btn px-4 rounded-full bg-[#F7F7F7] border-[1.5px] border-[#131313] text-xs font-extrabold cursor-pointer">
              Xóa
            </button>
            <button type="button" data-action="submit-sentence" data-target="${escHtml(item.example)}" data-no-tap-next="true"
              class="neo-btn px-6 rounded-full bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313] text-xs font-extrabold cursor-pointer">
              Kiểm tra
            </button>
          </div>
        </div>`;
    } else if (mod === 7) {
      gridPick = null; gridMatched = 0;
      const set = [item];
      const sameLang = vocab.filter(v => (v.lang || 'en') === item.lang);
      const others = vocab.filter(v => (v.lang || 'en') !== item.lang);
      for (const v of [...sameLang.sort(() => Math.random() - 0.5), ...others.sort(() => Math.random() - 0.5)]) {
        if (set.length >= 4) break;
        if (v && !set.some(x => x.id === v.id)) set.push(v);
      }
      gridTargetCount = set.length;
      const left = [...set].sort(() => Math.random() - 0.5);
      const right = [...set].sort(() => Math.random() - 0.5);
      nextHtml = `
        <div class="match-pairs-grid w-full max-w-xl grid grid-cols-2 gap-2.5 sm:gap-3 pt-2">
          <div class="space-y-2.5 min-w-0">${left.map(v => `
            <button type="button" id="gl-${v.id}" data-action="tap-grid" data-side="L" data-id="${v.id}"
              class="neo-btn w-full min-w-0 bg-white border-[1.5px] border-[#131313] hover:bg-[#F7F7F7] rounded-2xl p-2.5 sm:p-3 font-extrabold text-sm flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer">
              ${renderItemIcon(v.icon, 'text-lg')}
              <span class="whitespace-normal word-wrap-safe leading-snug text-center min-w-0">${escHtml(v.word)}</span>
            </button>`).join('')}
          </div>
          <div class="space-y-2.5 min-w-0">${right.map(v => `
            <button type="button" id="gr-${v.id}" data-action="tap-grid" data-side="R" data-id="${v.id}"
              class="neo-btn w-full min-w-0 bg-[#F7F7F7] border-[1.5px] border-[#131313] hover:bg-[#D2FF52] rounded-2xl p-2.5 sm:p-3 font-bold text-sm whitespace-normal word-wrap-safe leading-snug text-center cursor-pointer">
              ${escHtml(v.meaning)}
            </button>`).join('')}
          </div>
        </div>`;
    } else if (mod === 8) {
      nextHtml = `
        <div class="w-full max-w-md space-y-4 sm:space-y-5 text-center">
          <div class="q-prompt-box">
            <div data-smart-audio="word" data-no-tap-next="true" role="button" tabindex="0" aria-label="Chạm để nghe chuẩn, chạm 2 lần hoặc giữ để nghe chậm 0.75x"
              class="smart-audio-trigger w-full bg-[#F7F7F7] border-[1.5px] border-[#131313] rounded-3xl p-4 sm:p-6 space-y-1.5">
              <div class="flex items-center justify-center gap-2 flex-wrap">
                ${renderItemIcon(item.icon, 'text-2xl')}
                <div class="selectable-text neo-display kid-word vocab-word-fit-lg text-[#131313]">${escHtml(item.word)}</div>
              </div>
              ${shouldShowIpa(item) ? `<div class="selectable-text kid-ipa font-mono text-xs sm:text-sm text-[#525252] word-wrap-safe">${escHtml(item.ipa)}</div>` : ''}
              <div class="selectable-text text-sm font-bold text-[#131313] word-wrap-safe">${escHtml(item.meaning)}</div>
            </div>
          </div>
          <div class="flex items-center justify-center gap-2">
            <button type="button" data-smart-audio="word" data-no-tap-next="true" aria-label="Nghe chuẩn (chạm 2 lần nghe chậm)"
              class="smart-audio-trigger neo-btn w-14 rounded-2xl bg-white border-[1.5px] border-[#131313] text-[#131313] flex items-center justify-center cursor-pointer hover:bg-[#D2FF52]">
              ${SVG_ICONS.speaker(18)}
            </button>
            <button id="rec-btn" type="button" data-action="toggle-rec" data-no-tap-next="true"
              class="neo-btn inline-flex items-center gap-1.5 px-4 rounded-2xl bg-[#1C46F5] border-[1.5px] border-[#131313] text-white text-xs font-extrabold cursor-pointer">
              ${SVG_ICONS.mic}
              <span>Thu âm</span>
            </button>
          </div>
          <div id="rec-status-msg" class="rec-status-msg hidden" role="status" aria-live="polite"></div>
          <audio id="rec-audio" controls playsinline class="hidden w-full h-10"></audio>
          <button type="button" data-action="complete-speak" data-no-tap-next="true"
            class="neo-btn px-7 rounded-full bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313] text-xs sm:text-sm font-extrabold cursor-pointer">
            Xong
          </button>
        </div>`;
    } else if (mod === 9) {
      nextHtml = `
        <div class="dict-stage-wrap w-full max-w-md flex flex-col gap-3.5 text-center">
          <div class="q-prompt-box gap-2.5">
            <button type="button" data-smart-audio="word" data-no-tap-next="true" aria-label="Nghe từ" title="Nghe từ"
              class="smart-audio-trigger neo-btn w-16 h-16 rounded-2xl theme-btn-primary flex items-center justify-center cursor-pointer">
              ${ICONS.speaker(26)}
            </button>
            <div class="kid-meaning font-extrabold text-base sm:text-lg theme-ink word-wrap-safe">${escHtml(item.meaning)}</div>
          </div>
          <input id="dict-inp" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Gõ từ tiếng Anh..."
            class="neo-input dict-typing-input w-full px-4 py-3 text-center font-extrabold" />
          <div class="kb-dock-bar flex items-center justify-center gap-2.5">
            <button id="dict-hint-btn" type="button" data-action="hint-mod9" data-no-tap-next="true" aria-label="Gợi ý chữ cái" title="Gợi ý"
              class="neo-btn theme-btn-soft min-h-[46px] inline-flex items-center justify-center gap-1.5 px-4 rounded-full text-xs font-extrabold cursor-pointer shrink-0">
              ${ICONS.sparkle(16)}
              <span>Gợi ý</span>
            </button>
            <button id="dict-action-btn" type="button" data-action="dict-action" data-no-tap-next="true"
              class="neo-btn theme-btn-primary min-h-[46px] flex-1 px-6 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer">
              Kiểm tra
            </button>
          </div>
        </div>`;
    } else if (mod === 11) {
      cardFlipped = false;
      nextHtml = `
        <div class="w-full max-w-md space-y-4 sm:space-y-5 text-center">
          <div class="flip-scene w-full h-60 sm:h-72 cursor-pointer" data-action="flip-card">
            <div id="flash-card" class="flip-card relative w-full h-full">
              <!-- Front: Word + IPA/Pinyin + single smart speaker -->
              <div class="flip-face absolute inset-0 bg-[#F7F7F7] border-[2px] border-[#131313] rounded-3xl p-5 sm:p-6 flex flex-col items-center justify-center gap-3">
                <div class="flex items-center justify-center gap-2 flex-wrap max-w-full">
                  ${renderItemIcon(item.icon, 'text-3xl')}
                  <div class="selectable-text neo-display kid-word vocab-word-fit-lg text-[#131313]">${escHtml(item.word)}</div>
                </div>
                ${shouldShowIpa(item) ? `<div class="selectable-text kid-ipa font-mono text-sm sm:text-base text-[#525252] word-wrap-safe">${escHtml(item.ipa)}</div>` : ''}
                <div class="pt-1">${renderSpeakerPair(item.word, item.lang, true)}</div>
              </div>
              <!-- Back: Meaning + Example + single smart speaker -->
              <div class="flip-face flip-back absolute inset-0 bg-[#D2FF52] border-[2px] border-[#131313] rounded-3xl p-5 sm:p-6 flex flex-col items-center justify-center gap-3">
                <div class="selectable-text neo-display kid-meaning vocab-word-fit text-[#131313]">${escHtml(item.meaning)}</div>
                <p class="selectable-text kid-sentence text-xs sm:text-sm font-semibold text-[#131313]/90 leading-relaxed word-wrap-safe">"${highlightWordHTML(item.example, item.word)}"</p>
                <div class="pt-1">${renderSpeakerPair(item.example, item.lang, true)}</div>
              </div>
            </div>
          </div>

          <!-- 4 Compact SM-2 Rating Buttons (Hidden until card flipped!) -->
          <div id="fc-srs-row" class="hidden grid grid-cols-4 gap-1.5 stage-swap" data-no-tap-next="true">
            <button type="button" data-action="rate-flashcard" data-quality="1"
              class="neo-btn rounded-2xl bg-[#1C46F5] border-[1.5px] border-[#131313] text-white text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-1">
              <span class="kbd-hint kid-hide hidden sm:inline font-mono text-[10px] opacity-75">1</span>
              <span>Quên</span>
            </button>
            <button type="button" data-action="rate-flashcard" data-quality="2"
              class="neo-btn rounded-2xl bg-white border-[1.5px] border-[#131313] text-[#131313] text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-1 hover:bg-[#F7F7F7]">
              <span class="kbd-hint kid-hide hidden sm:inline font-mono text-[10px] opacity-55">2</span>
              <span>Khó</span>
            </button>
            <button type="button" data-action="rate-flashcard" data-quality="3"
              class="neo-btn rounded-2xl bg-[#D2FF52] border-[1.5px] border-[#131313] text-[#131313] text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-1">
              <span class="kbd-hint kid-hide hidden sm:inline font-mono text-[10px] opacity-65">3</span>
              <span>Ổn</span>
            </button>
            <button type="button" data-action="rate-flashcard" data-quality="4"
              class="neo-btn rounded-2xl bg-[#131313] border-[1.5px] border-[#131313] text-[#D2FF52] text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-1">
              <span class="kbd-hint kid-hide hidden sm:inline font-mono text-[10px] opacity-65">4</span>
              <span>Dễ</span>
            </button>
          </div>
        </div>`;
    } else {
      throw new Error(`Dạng bài không hợp lệ: Mod ${mod}`);
    }

    stage.style.opacity = '1';
    stage.style.visibility = 'visible';
    stage.innerHTML = nextHtml;
    stage.classList.remove('stage-swap', 'animate-shake');
    void stage.offsetWidth;
    stage.classList.add('stage-swap');

    // Background pre-fetch MP3 for current + next 2 words so speaker taps play synchronously with ZERO await
    prefetchUpcomingWords(questions, qIdx);

    // Sync contextual mascot expression (reading / focus / determined / thinking / combo / late_night)
    if (combo < 3 && !isLateNightHour()) {
      const restState = getRestMascotState();
      setMascotState(restState.state, 0, restState.variant);
    }

    clearAutoSpeakTimer();
    if ([1, 2, 8, 9, 11].includes(mod) && !splashActive) {
      autoSpeakTimer = setTimeout(() => {
        autoSpeakTimer = null;
        if (splashActive) return;
        speak(item.word, 1, item.lang, true);
      }, 180);
    }
    if (mod === 9) {
      setTimeout(() => document.getElementById('dict-inp')?.focus(), 160);
    }
  } catch (err) {
    console.error('[LVUP renderQ error]', err);
    renderStageErrorCard(err && err.message ? err.message : 'Lỗi hiển thị.');
  }
}

// ---- Wrong-Answer Retry at End of Round (loops until answered right) ----
function scheduleRelearnCard(q) {
  if (!q || !q.item || q._requeued) return false;
  const wordId = q.item.id;
  const curRetries = Number(sessionRetryCounts[wordId]) || 0;
  if (curRetries >= MAX_RETRIES_PER_WORD) return false;

  // Avoid duplicate pending retry of the exact same word already in queue ahead
  const alreadyPending = questions.slice(qIdx + 1).some(entry => entry && entry.isRetry && entry.item && entry.item.id === wordId);
  if (alreadyPending) {
    q._requeued = true;
    return false;
  }

  q._requeued = true;
  sessionRetryCounts[wordId] = curRetries + 1;

  const retryEntry = {
    num: questions.length + 1,
    mod: q.mod,
    item: q.item,
    isRetry: true
  };
  // Append to end of round so user masters every missed word before finishing
  questions.push(retryEntry);

  // Refresh counter total immediately
  const counterEl = document.getElementById('q-counter');
  if (counterEl) counterEl.textContent = `${Math.min(qIdx + 1, questions.length)}/${questions.length}`;
  return true;
}

// ---- Mod 9 Dictation 2-Step Enter (1st Enter = Kiểm tra, 2nd Enter = Qua câu tiếp) ----
function handleDictationAction() {
  const q = questions[qIdx];
  if (!q || q.mod !== 9) return;
  if (answeredCurrentQ) {
    if (Date.now() - feedbackShownAt < 140) return;
    nextQ();
    return;
  }
  const inp = document.getElementById('dict-inp');
  submitAns(inp ? inp.value : '', q.item.word, 'word');
}

function handleDictationKeydown(e) {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  e.stopPropagation();
  handleDictationAction();
}

// ---- Progressive Hinting (Press 1: First Letter + Length | Press 2: Context Example | Press 3: Reveal) ----
function setHintButtonState(visible = true, active = false) {
  const btn = document.getElementById('btn-prog-hint');
  if (!btn) return;
  btn.disabled = !visible;
  btn.classList.toggle('hidden', !visible);
  btn.classList.toggle('bg-[#D2FF52]', active);
  btn.classList.toggle('bg-[#F7F7F7]', !active);
}

function buildStep1WordMask(word, lang = 'en') {
  const clean = String(word || '').trim();
  if (!clean) return '_';
  const chars = [...clean];
  if (lang === 'zh' || isCjk(clean)) {
    if (chars.length <= 1) return `_ · 1 chữ`;
    return `${chars[0]} ${chars.slice(1).map(() => '_').join(' ')} · ${chars.length} chữ`;
  }
  const letterCount = chars.filter(ch => /[A-Za-z0-9]/.test(ch)).length;
  const masked = chars.map((ch, idx) => {
    if (idx === 0) return ch.toLowerCase();
    if (ch === ' ') return '\u00A0\u00A0';
    if (ch === '-' || ch === "'") return ch;
    return '_';
  }).join(' ');
  return `${masked} · ${letterCount} chữ`;
}

function triggerProgressiveHint() {
  const q = questions[qIdx];
  if (!q || !q.item) return;
  const fbOpen = !document.getElementById('feedback')?.classList.contains('hidden');
  if (fbOpen) return;
  if (q.mod === 11 && cardFlipped) return;
  if (progHintStep >= 3) return;

  const item = q.item;
  const itemLang = item.lang === 'zh' || isCjk(item.word) ? 'zh' : 'en';
  const hintBar = document.getElementById('prog-hint-bar');
  progHintStep++;
  usedHintThisQ = true;
  sfxPop();

  if (progHintStep === 1) {
    // Step 1: First letter + word length
    const mask = buildStep1WordMask(item.word, itemLang);
    if (hintBar) {
      hintBar.innerHTML = `<span class="px-3 py-1 rounded-full bg-[#F7F7F7] border-[1.5px] border-[#131313] font-mono text-xs sm:text-sm font-bold tracking-wider text-[#131313]">${escHtml(mask)}</span>`;
      hintBar.classList.remove('hidden');
    }
    setMascotState('thinking', 2400, 'hint');
    showMascotBubble(pickMascotLine('thinking'), 2800);
    setHintButtonState(true, true);
  } else if (progHintStep === 2) {
    // Step 2: Context example sentence (blanked word for recall modes, or IPA + audio if sentence already visible)
    const mask = buildStep1WordMask(item.word, itemLang);
    const alreadyShowsSentence = [4, 5, 6, 10].includes(q.mod);
    const contextHtml = alreadyShowsSentence
      ? `<span class="px-3 py-1 rounded-full bg-[#D2FF52] border-[1.5px] border-[#131313] font-mono text-xs font-bold text-[#131313]">${escHtml(shouldShowIpa(item) ? item.ipa : item.meaning)}</span>`
      : `<span class="px-3 py-1.5 rounded-2xl bg-[#D2FF52] border-[1.5px] border-[#131313] text-xs font-bold text-[#131313] text-left leading-snug max-w-full word-wrap-safe">"${blankWordInSentence(item.example, item.word)}"</span>`;
    if (alreadyShowsSentence) speak(item.word, 1, itemLang);
    if (hintBar) {
      hintBar.innerHTML = `
        <span class="px-3 py-1 rounded-full bg-[#F7F7F7] border-[1.5px] border-[#131313] font-mono text-xs font-bold tracking-wider text-[#131313]">${escHtml(mask)}</span>
        ${contextHtml}`;
      hintBar.classList.remove('hidden');
    }
    setMascotState('thinking', 2200, 'hint');
    showMascotBubble(pickMascotLine('thinking'), 2600);
    setHintButtonState(true, true);
  } else {
    // Step 3: Reveal full answer or flip Flashcard, then hide/disable hint button
    if (q.mod === 11) {
      if (hintBar) {
        hintBar.innerHTML = '';
        hintBar.classList.add('hidden');
      }
      flipCard();
    } else {
      if (hintBar) {
        hintBar.innerHTML = `
          <span class="px-3.5 py-1 rounded-full bg-[#131313] border-[1.5px] border-[#131313] text-[#D2FF52] text-xs sm:text-sm font-extrabold">
            ${escHtml(item.word)} · ${escHtml(item.meaning)}
          </span>`;
        hintBar.classList.remove('hidden');
      }
      setHintButtonState(false, false);
    }
  }
}

// ---- Hint Helpers for Mod 2 & Mod 9 (-5 XP) ----
function applyHintPenalty() {
  if (!usedHintThisQ) {
    usedHintThisQ = true;
    profile.xp = Math.max(0, (Number(profile.xp) || 0) - 5);
    saveProfileStorage(profile);
    renderProfile();
    showToast('Gợi ý (-5 XP)');
  }
}

function hintMod2() {
  const q = questions[qIdx];
  if (!q || q.mod !== 2) return;
  const target = q.item.word.replace(/[^a-zA-Z0-9\u3400-\u9fff\uf900-\ufaff]/g, '').toUpperCase().split('');
  while (spellPick.length > 0 && spellPick[spellPick.length - 1] !== target[spellPick.length - 1]) {
    popLetter();
  }
  const nextIdx = spellPick.length;
  if (nextIdx >= target.length) return;
  const neededChar = target[nextIdx];
  const poolBtn = [...document.querySelectorAll('#spell-pool button')]
    .find(b => b.textContent.trim() === neededChar && b.style.visibility !== 'hidden');
  if (poolBtn) {
    applyHintPenalty();
    pickLetter(neededChar, poolBtn.id);
  }
}

function hintMod9() {
  const q = questions[qIdx];
  const inp = document.getElementById('dict-inp');
  if (!q || q.mod !== 9 || !inp) return;
  const word = q.item.word;
  const current = inp.value;
  let matchLen = 0;
  while (matchLen < current.length && matchLen < word.length && current[matchLen].toLowerCase() === word[matchLen].toLowerCase()) {
    matchLen++;
  }
  const nextLen = Math.min(word.length, Math.max(matchLen, hintRevealCount) + 1);
  hintRevealCount = nextLen;
  applyHintPenalty();
  inp.value = word.slice(0, nextLen);
  inp.focus();
}

function flipCard() {
  sfxFlip();
  cardFlipped = !cardFlipped;
  document.getElementById('flash-card')?.classList.toggle('is-flipped', cardFlipped);
  const srsRow = document.getElementById('fc-srs-row');
  if (srsRow && cardFlipped) {
    srsRow.classList.remove('hidden');
  }
  if (cardFlipped) {
    setHintButtonState(false, false);
    const hintBar = document.getElementById('prog-hint-bar');
    if (hintBar) {
      hintBar.innerHTML = '';
      hintBar.classList.add('hidden');
    }
  }
}

// ---- Feedback Banner Renderer ----
function showFeedbackBanner({ ok, title, xpText, sub, item, activeQuality, mascotQuote = '', willAutoNext = false }) {
  const fb = document.getElementById('feedback');
  const icon = document.getElementById('fb-icon');
  const next = document.getElementById('fb-next');
  const xpPill = document.getElementById('fb-xp-pill');
  const exRow = document.getElementById('fb-example-row');
  const exEl = document.getElementById('fb-example');
  const exBtn = document.getElementById('fb-speak-ex');
  const mascotLineEl = document.getElementById('fb-mascot-line');
  const tapCueEl = document.getElementById('fb-tap-cue');
  const autoTrack = document.getElementById('fb-auto-track');
  const autoBar = document.getElementById('fb-auto-bar');

  feedbackShownAt = Date.now();
  fb.classList.remove('hidden', 'fb-is-ok', 'fb-is-wrong', 'bg-[#D2FF52]', 'text-[#131313]', 'bg-[#1C46F5]', 'text-white');
  if (ok) {
    fb.classList.add('fb-is-ok');
    icon.className = 'w-9 h-9 rounded-full bg-[#131313] text-[#D2FF52] border-[1.5px] border-[#131313] flex items-center justify-center shrink-0 mt-0.5 animate-bounce-tick';
    icon.innerHTML = SVG_ICONS.check;
    next.textContent = 'TIẾP TỤC';
    next.className = 'fb-next-cta inline-flex items-center justify-center neo-btn px-5 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer shrink-0';
  } else {
    fb.classList.add('fb-is-wrong');
    icon.className = 'w-9 h-9 rounded-full bg-[#E11D48] text-white border-[1.5px] border-[#9F1239] flex items-center justify-center shrink-0 mt-0.5';
    icon.innerHTML = SVG_ICONS.cross;
    next.textContent = 'ĐÃ HIỂU · TIẾP TỤC';
    next.className = 'fb-next-cta inline-flex items-center justify-center neo-btn px-5 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer shrink-0';
  }

  document.getElementById('fb-title').textContent = title;
  document.getElementById('fb-sub').textContent = sub;

  if (mascotLineEl) {
    mascotLineEl.textContent = mascotQuote ? mascotQuote : '';
    mascotLineEl.classList.toggle('hidden', !mascotQuote);
  }
  if (tapCueEl) {
    tapCueEl.innerHTML = willAutoNext
      ? `<span class="inline-flex items-center gap-1">${ICONS.bolt(13)}<span>Tự chuyển...</span></span>`
      : `<span class="inline-flex items-center gap-1"><span>Chạm để tiếp</span>${ICONS.arrowRight(12)}</span>`;
  }

  if (xpText) {
    xpPill.textContent = xpText;
    xpPill.classList.remove('hidden');
  } else {
    xpPill.classList.add('hidden');
  }

  // Show example sentence on wrong answers or desktop (keeps mobile correct banner ultra-compact)
  const isCompactMobile = window.innerWidth <= 768;
  if (item && item.example && (!ok || !isCompactMobile)) {
    const iLang = item.lang === 'zh' ? 'zh' : 'en';
    exEl.innerHTML = `"${highlightWordHTML(item.example, item.word)}"`;
    if (exBtn) {
      exBtn.setAttribute('data-smart-audio', 'custom');
      exBtn.setAttribute('data-audio-text', item.example);
      exBtn.setAttribute('data-audio-lang', iLang);
      exBtn.setAttribute('data-audio-stop', '1');
    }
    exRow.classList.remove('hidden');
  } else {
    exRow.classList.add('hidden');
  }

  // GPU 850ms Auto-Next progress bar
  if (autoTrack && autoBar) {
    autoBar.classList.remove('is-running');
    if (willAutoNext) {
      autoTrack.classList.remove('hidden');
      void autoBar.offsetWidth;
      autoBar.classList.add('is-running');
    } else {
      autoTrack.classList.add('hidden');
    }
  }

  // Mod 9 keyboard-active polish: keep input focused (readOnly, not disabled) & morph action button to Next
  const dictInp = document.getElementById('dict-inp');
  const dictActionBtn = document.getElementById('dict-action-btn');
  const dictHintBtn = document.getElementById('dict-hint-btn');
  if (dictInp) dictInp.readOnly = true;
  if (dictHintBtn) dictHintBtn.classList.add('hidden');
  if (dictActionBtn) {
    dictActionBtn.innerHTML = (profile.heartsMode && hearts <= 0)
      ? `<span class="inline-flex items-center justify-center gap-1"><span>Tổng kết</span>${ICONS.arrowRight(14)}</span>`
      : `<span class="inline-flex items-center justify-center gap-1"><span>Tiếp tục</span>${ICONS.arrowRight(14)}</span>`;
    dictActionBtn.className = ok
      ? 'neo-btn flex-1 sm:flex-none px-6 rounded-full bg-[#D2FF52] text-[#131313] border-[1.5px] border-[#131313] text-xs sm:text-sm font-extrabold cursor-pointer'
      : 'neo-btn flex-1 sm:flex-none px-6 rounded-full bg-[#1C46F5] text-white border-[1.5px] border-[#131313] text-xs sm:text-sm font-extrabold cursor-pointer';
  }

  // Highlight auto-selected SM-2 rating button
  document.querySelectorAll('#fb-srs-row [data-srs-btn]').forEach(b => {
    const qVal = Number(b.getAttribute('data-srs-btn'));
    b.classList.toggle('ring-2', qVal === activeQuality);
    b.classList.toggle('ring-offset-1', qVal === activeQuality);
    b.classList.toggle('ring-[#131313]', qVal === activeQuality);
  });

  next.textContent = (profile.heartsMode && hearts <= 0) ? 'Tổng kết' : 'Tiếp';
  requestAnimationFrame(() => {
    syncMascotFeedbackClearance();
    if (document.body.classList.contains('kb-active')) {
      const dockBar = document.querySelector('.kb-dock-bar');
      const curKb = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--kb-offset') || '0', 10) || 0;
      const dockH = dockBar ? Math.round(dockBar.getBoundingClientRect().height) : 0;
      document.documentElement.style.setProperty('--kb-fb-offset', `${curKb + dockH}px`);
    }
  });
}

function triggerCorrectFlash() {
  const card = document.getElementById('stage-card');
  if (!card) return;
  card.classList.remove('stagger-in', 'stage-correct-flash');
  card.style.opacity = '1';
  void card.offsetWidth;
  card.classList.add('stage-correct-flash');
  setTimeout(() => card.classList.remove('stage-correct-flash'), 400);
}

function triggerWrongShake() {
  const target = document.getElementById('stage');
  if (!target) return;
  target.classList.remove('stage-swap', 'animate-shake');
  void target.offsetWidth;
  target.classList.add('animate-shake');
  setTimeout(() => target.classList.remove('animate-shake'), 260);
}

function applyAnswerOutcome(q, ok, userVal, ansVal) {
  records.push({ num: q.num, item: q.item, userVal: userVal || '(trống)', ansVal, ok });
  setHintButtonState(false, false);
  const hintBar = document.getElementById('prog-hint-bar');
  if (hintBar) {
    hintBar.innerHTML = '';
    hintBar.classList.add('hidden');
  }

  // Save pre-answer SM-2 snapshot so user can refine with 1/2/3/4 cleanly without double-counting
  lastAnswerSnapshot = {
    id: q.item.id,
    srs: q.item.srs,
    nextReviewAt: q.item.nextReviewAt ?? q.item.nextReview ?? 0,
    intervalDays: q.item.intervalDays ?? 0,
    easeFactor: q.item.easeFactor ?? 2.5,
    wrongCount: q.item.wrongCount ?? 0,
    wrongStreak: q.item.wrongStreak ?? 0
  };

  let earnedXp = 0;
  const prevSrsLevel = Number(lastAnswerSnapshot.srs) || 1;
  const defaultQuality = ok ? 3 : 1;
  const sm2Res = applySm2Rating(q.item, defaultQuality, lastAnswerSnapshot);
  if (sm2Res && sm2Res.nextSrs > prevSrsLevel) {
    sessionLeveledUpWordIds.add(q.item.id);
  }

  if (ok) {
    score++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    const alreadyAwarded = sessionXpAwardedIds.has(q.item.id);
    const comboBonus = (!usedHintThisQ && combo >= 5) ? 10 : (!usedHintThisQ && combo >= 3) ? 5 : 0;
    earnedXp = alreadyAwarded ? 0 : (10 + comboBonus);
    if (!alreadyAwarded) sessionXpAwardedIds.add(q.item.id);
    const prevLvBeforeAns = getActiveLevelInfo().lv;
    const prevDailyDone = Number(profile.dailyDone) || 0;
    const goalVal = Math.max(1, Number(profile.dailyGoal) || 20);
    const hitMastered = sm2Res && sm2Res.nextSrs === 5 && prevSrsLevel < 5;
    if (earnedXp > 0 || hitMastered) grantActiveCharacterXp(earnedXp, { masteredBonus: hitMastered });

    recordStudyActivity(profile, earnedXp);
    const nextLvAfterAns = getActiveLevelInfo().lv;
    const hitGoal = prevDailyDone < goalVal && (Number(profile.dailyDone) || 0) >= goalVal;
    if (nextLvAfterAns > prevLvBeforeAns || hitGoal) {
      sfxComplete();
      if (profile.kidMode) launchKidStageConfetti();
    } else if (profile.kidMode) {
      sfxKidDing(combo);
      launchKidStageConfetti();
    } else {
      sfxOk(combo);
    }
    triggerCorrectFlash();
    updateComboUI(true);
    launchMascotBurst();
    if (rewards.selectedTheme === 'bibi') {
      launchFireworks({ theme: 'bibi', intensity: combo >= 3 ? 'normal' : 'mini' });
    }

    let quote = '';
    if (nextLvAfterAns > prevLvBeforeAns) {
      setMascotState('complete', 2600, 'jump');
      quote = pickMascotLine('complete');
    } else if (hitGoal) {
      setMascotState('complete', 2600, 'bow');
      quote = pickMascotLine('complete');
    } else if (combo >= 3) {
      setMascotState('correct', 0, combo % 2 === 0 ? 'combo-heart' : 'combo-star');
      quote = pickMascotLine('correct');
    } else {
      const correctVars = ['normal', 'clap', 'faint'];
      setMascotState('correct', 1450, correctVars[score % correctVars.length]);
      quote = pickMascotLine('correct');
    }
    showMascotBubble(quote, 2800);

    const xpLabel = earnedXp > 0
      ? `+${earnedXp} XP · S${q.item.srs} · ${sm2Res.intervalText}`
      : `S${q.item.srs} · ${sm2Res.intervalText}`;

    const willAutoNext = Boolean(autoNextEnabled && !(profile.heartsMode && hearts <= 0));
    showFeedbackBanner({
      ok: true,
      title: combo >= 3 ? `Combo x${combo}!` : 'Đúng!',
      xpText: xpLabel,
      sub: `${q.item.word}${shouldShowIpa(q.item) ? ` (${q.item.ipa})` : ''}: ${q.item.meaning}`,
      item: q.item,
      activeQuality: 3,
      mascotQuote: '',
      willAutoNext
    });

    cancelAutoNextTimer();
    if (willAutoNext) {
      const curIdxAtSchedule = qIdx;
      const autoTrack = document.getElementById('fb-auto-track');
      const autoBar = document.getElementById('fb-auto-bar');
      if (autoTrack && autoBar) {
        autoTrack.classList.remove('hidden');
        autoBar.classList.remove('is-running');
        void autoBar.offsetWidth;
        autoBar.classList.add('is-running');
      }
      autoNextTimerId = setTimeout(() => {
        autoNextTimerId = null;
        if (answeredCurrentQ && qIdx === curIdxAtSchedule && openModalIds.size === 0 && !splashActive) {
          nextQ(true);
        }
      }, 850);
    }
  } else {
    combo = 0;
    updateComboUI(false);
    scheduleRelearnCard(q);
    if (profile.heartsMode) {
      hearts = Math.max(0, hearts - 1);
      renderHearts();
    }
    recordStudyActivity(profile, 0);
    sfxErr();
    triggerWrongShake();
    const isRepeatMiss = q.isRetry || (Number(q.item.wrongStreak) || 0) >= 2;
    const wrongState = isRepeatMiss ? 'retry' : 'confused';
    const wrongQuote = pickMascotLine(wrongState);
    setMascotState(wrongState, 1900, isRepeatMiss ? 'defend' : 'peek');
    showMascotBubble(wrongQuote, 3200);

    cancelAutoNextTimer();
    showFeedbackBanner({
      ok: false,
      title: profile.heartsMode && hearts === 0 ? 'Hết tim!' : 'Chưa đúng',
      xpText: `S${q.item.srs} - Sai ${q.item.wrongCount}`,
      sub: `${ansVal} — ${q.item.meaning}`,
      item: q.item,
      activeQuality: 1,
      mascotQuote: '',
      willAutoNext: false
    });
  }

  saveVocab(false);
  queueProgressForActivePet(q.item);
  answeredCurrentQ = true;
  saveActiveSession();
  const scoreEl = document.getElementById('score-txt');
  if (scoreEl) scoreEl.textContent = score;
}

// Refine SM-2 difficulty from Feedback Banner (keys 1-4 or button tap)
function rateCurrentSm2(quality, advance = true) {
  if (isAdvancingQ) return;
  const q = questions[qIdx];
  if (!q || !q.item) return;
  cancelAutoNextTimer();
  sfxPop();
  const prevSrsLevel = Number(lastAnswerSnapshot ? lastAnswerSnapshot.srs : q.item.srs) || 1;
  const res = applySm2Rating(q.item, quality, lastAnswerSnapshot);
  if (res && res.nextSrs > prevSrsLevel) {
    sessionLeveledUpWordIds.add(q.item.id);
  }
  if (quality === 1) {
    scheduleRelearnCard(q);
  }
  saveVocab(false);
  queueProgressForActivePet(q.item);
  saveActiveSession();
  showToast(`${res.label} · ${res.intervalText} · S${res.nextSrs}`);
  if (advance) nextQ();
}

// Direct 4-level SM-2 rating after flipping Flashcard (Mod 11)
function rateFlashcard(quality) {
  if (answeredCurrentQ || isAdvancingQ) return;
  const q = questions[qIdx];
  if (!q || q.mod !== 11 || !cardFlipped) return;
  answeredCurrentQ = true;
  isAdvancingQ = true;
  const ok = quality >= 2;
  const labels = { 1: 'Quên', 2: 'Khó', 3: 'Ổn', 4: 'Dễ' };
  records.push({ num: q.num, item: q.item, userVal: labels[quality] || 'Ổn', ansVal: q.item.meaning, ok });

  const prevSrsLevel = Number(q.item.srs) || 1;
  const sm2Res = applySm2Rating(q.item, quality);
  if (sm2Res && sm2Res.nextSrs > prevSrsLevel) {
    sessionLeveledUpWordIds.add(q.item.id);
  }
  if (ok) {
    score++;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    const alreadyAwarded = sessionXpAwardedIds.has(q.item.id);
    const earnedXp = alreadyAwarded ? 0 : (quality === 4 ? 15 : quality === 3 ? 10 : 5);
    if (!alreadyAwarded) sessionXpAwardedIds.add(q.item.id);
    const prevLv = getActiveLevelInfo().lv;
    const hitMastered = sm2Res && sm2Res.nextSrs === 5 && prevSrsLevel < 5;
    if (earnedXp > 0 || hitMastered) grantActiveCharacterXp(earnedXp, { masteredBonus: hitMastered });
    recordStudyActivity(profile, earnedXp);
    const nextLv = getActiveLevelInfo().lv;
    if (nextLv > prevLv) {
      sfxComplete();
      if (profile.kidMode) launchKidStageConfetti();
    } else if (profile.kidMode) {
      sfxKidDing(combo);
      launchKidStageConfetti();
    } else {
      sfxOk(combo);
    }
    triggerCorrectFlash();
    updateComboUI(true);
    launchMascotBurst();
    if (rewards.selectedTheme === 'bibi') {
      launchFireworks({ theme: 'bibi', intensity: combo >= 3 ? 'normal' : 'mini' });
    }
    if (nextLv > prevLv) {
      setMascotState('complete', 2400, 'jump');
      showMascotBubble(pickMascotLine('complete'), 3400);
    } else if (combo >= 3) {
      setMascotState('correct', 0, combo % 2 === 0 ? 'combo-heart' : 'combo-star');
      showMascotBubble(pickMascotLine('correct'), 2800);
    } else {
      const correctVars = ['normal', 'clap', 'faint'];
      setMascotState('correct', 1350, correctVars[score % correctVars.length]);
      showMascotBubble(pickMascotLine('correct'), 2600);
    }
  } else {
    combo = 0;
    updateComboUI(false);
    scheduleRelearnCard(q);
    if (profile.heartsMode) {
      hearts = Math.max(0, hearts - 1);
      renderHearts();
    }
    recordStudyActivity(profile, 0);
    sfxErr();
    triggerWrongShake();
    const isRepeatMiss = q.isRetry || (Number(q.item.wrongStreak) || 0) >= 2;
    const wrongState = isRepeatMiss ? 'retry' : 'confused';
    setMascotState(wrongState, 1750, isRepeatMiss ? 'defend' : 'peek');
    showMascotBubble(pickMascotLine(wrongState), 3000);
  }

  saveVocab(false);
  queueProgressForActivePet(q.item);
  saveActiveSession();
  const scoreEl = document.getElementById('score-txt');
  if (scoreEl) scoreEl.textContent = score;
  showToast(`${sm2Res.label} · ${sm2Res.intervalText} · S${sm2Res.nextSrs}`);
  setTimeout(() => nextQ(true), profile.kidMode && ok ? 420 : 180);
}

function pressChoice(btn, val, ans) {
  if (!btn || isSubmittingChoice || answeredCurrentQ || isAdvancingQ || !document.getElementById('feedback').classList.contains('hidden')) return;
  isSubmittingChoice = true;
  document.querySelectorAll('.mcq-btn').forEach(b => {
    b.classList.add('is-answered-locked');
    b.setAttribute('aria-disabled', 'true');
  });
  btn.classList.add('is-pressed', 'animate-bounce-tick');
  setTimeout(() => {
    btn.classList.remove('is-pressed', 'animate-bounce-tick');
    isSubmittingChoice = false;
    submitAns(val, ans, 'choice');
  }, 85);
}

function pickLetter(ch, id) {
  if (answeredCurrentQ) return;
  sfxPop();
  spellPick.push(ch); spellHist.push(id);
  const btn = document.getElementById(id);
  if (btn) btn.style.visibility = 'hidden';
  document.getElementById('spell-slots').innerHTML = spellPick.map(x =>
    `<span class="w-10 h-11 rounded-xl bg-[#D2FF52] border-[1.5px] border-[#131313] font-mono font-bold text-base flex items-center justify-center animate-bounce-tick">${escHtml(x)}</span>`
  ).join('');
}

function popLetter() {
  if (answeredCurrentQ || !spellPick.length) return;
  sfxPop();
  spellPick.pop();
  const last = spellHist.pop();
  if (last) {
    const b = document.getElementById(last);
    if (b) b.style.visibility = 'visible';
  }
  document.getElementById('spell-slots').innerHTML = spellPick.map(x =>
    `<span class="w-10 h-11 rounded-xl bg-[#D2FF52] border-[1.5px] border-[#131313] font-mono font-bold text-base flex items-center justify-center">${escHtml(x)}</span>`
  ).join('');
}

function renderSentSlots() {
  const box = document.getElementById('sent-slots');
  if (!box) return;
  box.innerHTML = sentPick.map((item, idx) => `
    <button type="button" data-action="remove-chip" data-idx="${idx}"
      class="neo-btn-sm bg-[#D2FF52] border-[1.5px] border-[#131313] hover:bg-[#131313] hover:text-[#D2FF52] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer">
      <span>${escHtml(item.w)}</span>
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
    </button>`).join('');
}

function pickChip(w, id) {
  if (answeredCurrentQ) return;
  sfxPop();
  sentPick.push({ w, id });
  const b = document.getElementById(id);
  if (b) b.style.visibility = 'hidden';
  renderSentSlots();
}

function removeChipAt(idx) {
  if (answeredCurrentQ) return;
  const removed = sentPick.splice(idx, 1)[0];
  if (!removed) return;
  sfxPop();
  const chipBtn = document.getElementById(removed.id);
  if (chipBtn) chipBtn.style.visibility = 'visible';
  renderSentSlots();
}

function undoChip() {
  if (!sentPick.length) return;
  removeChipAt(sentPick.length - 1);
}

function tapGrid(side, id) {
  if (answeredCurrentQ) return;
  sfxPop();
  const el = document.getElementById(`${side === 'L' ? 'gl' : 'gr'}-${id}`);
  if (!el || el.style.visibility === 'hidden') return;
  if (!gridPick) {
    gridPick = { side, id, el };
    el.classList.add('bg-[#D2FF52]', 'ring-2', 'ring-[#131313]');
  } else if (gridPick.side !== side && gridPick.id === id) {
    el.classList.add('animate-bounce-tick');
    gridPick.el.classList.add('animate-bounce-tick');
    const prevEl = gridPick.el;
    gridPick = null;
    setTimeout(() => {
      el.style.visibility = 'hidden';
      prevEl.style.visibility = 'hidden';
      if (++gridMatched >= gridTargetCount) submitAns('ok', 'ok', 'exact');
    }, 120);
  } else {
    sfxErr();
    triggerWrongShake();
    setMascotState('wrong', 1100, 'peek');
    showMascotBubble(pickMascotLine('wrong'), 2400);
    gridPick.el.classList.remove('bg-[#D2FF52]', 'ring-2', 'ring-[#131313]');
    gridPick = null;
  }
}

function submitAns(userVal, ansVal, modeType = 'auto') {
  const q = questions[qIdx];
  if (!q || answeredCurrentQ || isAdvancingQ || !document.getElementById('feedback').classList.contains('hidden')) return;
  answeredCurrentQ = true;
  stopRecordingCleanup();

  let ok = false;
  if (modeType === 'exact') {
    ok = String(userVal) === String(ansVal);
  } else if (modeType === 'letters' || q.mod === 2) {
    ok = normLetters(userVal) === normLetters(ansVal);
  } else if (modeType === 'sentence' || q.mod === 5) {
    ok = normSentence(userVal) === normSentence(ansVal);
  } else if (modeType === 'word' || q.mod === 9) {
    ok = normWord(userVal) === normWord(ansVal);
  } else {
    ok = String(userVal || '').trim().toLowerCase() === String(ansVal || '').trim().toLowerCase();
  }

  applyAnswerOutcome(q, ok, userVal, ansVal);
}

function nextQ(fromInternal = false) {
  const now = Date.now();
  if (!fromInternal && (isAdvancingQ || now - lastNavAt < 180)) return;
  cancelAutoNextTimer();
  lastNavAt = now;
  isAdvancingQ = true;
  const fbNextBtn = document.getElementById('fb-next');
  if (fbNextBtn) fbNextBtn.disabled = true;
  stopAllSpeech();
  sfxPop();
  qIdx++;
  answeredCurrentQ = false;
  saveActiveSession();
  renderQ();
}

function skipQ() {
  const now = Date.now();
  if (isAdvancingQ || isSubmittingChoice || now - lastNavAt < 180) return;
  cancelAutoNextTimer();
  lastNavAt = now;
  isAdvancingQ = true;
  stopAllSpeech();
  stopRecordingCleanup();
  sfxPop();
  const q = questions[qIdx];
  if (q) {
    combo = 0;
    updateComboUI(false);
    records.push({ num: q.num, item: q.item, userVal: '(bỏ qua)', ansVal: q.item.meaning, ok: false });
  }
  qIdx++;
  answeredCurrentQ = false;
  saveActiveSession();
  renderQ();
}

function replayAudio(customRate = 1) {
  const q = questions[qIdx];
  if (!q || !q.item) return;
  const text = q.item.word;
  speak(text, customRate, q.item.lang || 'en');
}

// ---- SVG Confetti (lightweight, strict 4-color palette) ----
function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  if (!layer) return;
  layer.innerHTML = '';
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#D2FF52', '#1C46F5', '#131313', '#FFFFFF'];
  const shapes = Array.from({ length: 28 }, (_, i) => {
    const x = Math.round(6 + Math.random() * 88);
    const dx = Math.round((Math.random() - 0.5) * 110);
    const rot = Math.round((Math.random() - 0.5) * 520);
    const dur = Math.round(900 + Math.random() * 550);
    const delay = Math.round(Math.random() * 240);
    const fill = colors[i % colors.length];
    const isCircle = i % 3 === 0;
    return `<svg class="confetti-piece absolute top-0" style="left:${x}%;--dx:${dx}px;--rot:${rot}deg;--dur:${dur}ms;animation-delay:${delay}ms" width="12" height="12" viewBox="0 0 12 12">
      ${isCircle
        ? `<circle cx="6" cy="6" r="4.5" fill="${fill}" stroke="#131313" stroke-width="1"/>`
        : `<rect x="1.5" y="2.5" width="9" height="6" rx="1.5" fill="${fill}" stroke="#131313" stroke-width="1"/>`}
    </svg>`;
  }).join('');
  layer.innerHTML = shapes;
}

function getWrongItems() {
  const map = new Map();
  records.filter(r => !r.ok && r.item).forEach(r => map.set(r.item.id, r.item));
  return [...map.values()];
}

function launchChickRewardBurst() {
  try {
    const el = document.createElement('div');
    el.className = 'chick-reward-flyer';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<span class="chick-fly-icon">${ICONS.chick(22)}</span><span>+1 Chú Gà · +3 lượt!</span>`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1450);
  } catch (_) {}
}

function finishSession() {
  cancelAutoNextTimer();
  stopAllSpeech();
  stopRecordingCleanup();
  clearInterval(timerId);
  clearActiveSession();
  sfxComplete();
  // Persist cumulative chicks (lvup_trophy_collection_v1) + chick energy plays (lvup_chick_energy_v1) immediately!
  const updatedTrophy = incrementCumulativeChicks(1);
  addChickEnergy(null, 1);
  // Daily Streak (lvup_streak_v1): increment at most +1/day on first completed study session with answered questions
  const streakRes = records.length > 0 ? recordFirstSessionStreak(profile) : { streak: loadStreakStorage(profile), incremented: false };
  buildShelfCatalog(rewards.chicksCollected || 0, rewards.trophiesCount || 0);
  sfxChirp();
  launchChickRewardBurst();
  showToast(
    streakRes.incremented
      ? `Chuỗi ${streakRes.streak.currentStreak} ngày! +1 Chú Gà`
      : '+1 Chú Gà (+3 lượt chơi God of Tower)!'
  );
  renderProfile();

  // Auto-open Photo Booth Certificate ~400ms after earning +1 Chick
  const pbWordsCount = Math.max(1, records.length || questions.length || 1);
  const pbTheme = rewards.selectedTheme || 'bibi';
  const pbBestFloors = loadTowerRecords().floors || 0;
  setTimeout(() => {
    openPhotoBooth({
      theme: pbTheme,
      wordsReviewed: pbWordsCount,
      totalChicksEarned: updatedTrophy.totalChicksEarned || 1,
      bestFloors: pbBestFloors,
      showToast
    });
  }, 420);

  const total = Math.max(1, records.length || questions.length || 1);
  const acc = Math.round((score / total) * 100);
  const wrong = getWrongItems();
  // Award session completion XP bonus for the active character
  if (records.length > 0 && score > 0) {
    grantActiveCharacterXp(20);
    renderProfile();
  }
  const endRankLv = getActiveLevelInfo().lv;
  const leveledUp = endRankLv > sessionStartRankLv;
  const leveledWordsCount = sessionLeveledUpWordIds.size;

  const repAcc = document.getElementById('rep-acc');
  const repCombo = document.getElementById('rep-combo');
  const repLvWords = document.getElementById('rep-levelup-words');
  if (repAcc) repAcc.textContent = `${acc}%`;
  if (repCombo) repCombo.textContent = `x${maxCombo}`;
  if (repLvWords) repLvWords.textContent = `+${leveledWordsCount}`;
  document.getElementById('rep-rankup-badge')?.classList.toggle('hidden', !leveledUp);

  const retryBtn = document.getElementById('btn-retry-wrong');
  if (retryBtn) {
    if (wrong.length) {
      retryBtn.classList.remove('hidden');
      const wc = document.getElementById('wrong-cnt');
      if (wc) wc.textContent = wrong.length;
    } else {
      retryBtn.classList.add('hidden');
    }
  }

  const progEl = document.getElementById('progress-fill');
  if (progEl) progEl.style.transform = 'scaleX(1)';

  const confEl = document.getElementById('confetti-layer');
  if (confEl) confEl.innerHTML = '';

  const reportMascotState = ((records.length > 0 && acc >= 80) || leveledUp)
    ? 'trophy'
    : (maxCombo >= 3 ? 'combo' : (isLateNightHour() ? 'late_night' : 'ready'));
  const reportMascotVariant = reportMascotState === 'trophy'
    ? (leveledUp ? 'jump' : 'bow')
    : (reportMascotState === 'combo' ? 'combo-star' : 'wave');

  const repQuote = pickMascotLine('complete');
  const repMascotSlot = document.getElementById('rep-mascot-slot');
  const repMascotQuote = document.getElementById('rep-mascot-quote');
  const repStarsRow = document.getElementById('rep-stars-row');
  if (repStarsRow) {
    const earnedStars = acc >= 90 ? 3 : (acc >= 60 ? 2 : (records.length > 0 ? 1 : 0));
    repStarsRow.innerHTML = [0, 1, 2].map(i => {
      const lit = i < earnedStars;
      return `<svg class="rep-star-pop" style="animation-delay:${i * 150}ms" width="28" height="28" viewBox="0 0 24 24" fill="${lit ? '#FFF789' : 'none'}" stroke="#2E3440" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9L12 2.5z"/></svg>`;
    }).join('');
  }
  if (repMascotSlot) {
    repMascotSlot.innerHTML = renderFrogMascot(reportMascotState, 'rep-', reportMascotVariant);
  }
  if (repMascotQuote) {
    repMascotQuote.textContent = repQuote;
  }

  document.body.classList.remove('is-study-active', 'home-drawer-open');
  setMascotMode('prominent');
  setMascotState(reportMascotState, 0, reportMascotVariant);
  hideMascotBubble();

  renderReportRewardBox({ acc, answeredCount: records.length });

  openAnimatedModal('report-modal');
  if ((records.length > 0 && acc >= 80) || leveledUp) {
    setTimeout(launchConfetti, 140);
  }
}

function retryWrongWords() {
  const wrong = getWrongItems();
  hideMascotBubble();
  closeAnimatedModal('report-modal');
  startSession(wrong);
  setMascotState('retry', 2200, 'defend');
  showMascotBubble(pickMascotLine('retry'), 3000);
}

function closeReport() {
  hideMascotBubble();
  closeAnimatedModal('report-modal');
  startSession();
}

// ---- Export, Copy & Safe Import JSON (iOS Share Sheet + Clipboard Fallback) ----
async function exportJSON() {
  const res = await exportVocabJSONFile(vocab);
  if (res.aborted) return;
  showToast(res.shared ? `Đã chia sẻ ${res.count} từ.` : `Đã xuất ${res.count} từ.`);
}

async function copyVocabJSON() {
  try {
    const count = await copyVocabJSONToClipboard(vocab);
    sfxPop();
    showToast(`Đã sao chép JSON (${count} từ).`);
  } catch (_) {
    showToast('Không sao chép được JSON.');
  }
}

function importJSON(e) {
  const input = e.target;
  const f = input.files?.[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const normalized = parseImportVocabJSON(r.result);
      pendingImportItems = normalized;
      const dupCount = normalized.filter(it => vocab.some(v => v.word.toLowerCase() === it.word.toLowerCase())).length;
      document.getElementById('import-modal-desc').textContent =
        `${normalized.length} từ trong "${f.name}" (${dupCount} trùng).`;
      closeAnimatedModal('settings-drawer');
      openAnimatedModal('import-modal');
    } catch (err) {
      sfxErr();
      showToast(`Import lỗi: ${err.message || 'JSON không hợp lệ.'}`);
    } finally {
      input.value = '';
    }
  };
  r.readAsText(f);
}

function confirmImportJSON(mode) {
  if (!Array.isArray(pendingImportItems) || !pendingImportItems.length) {
    closeImportModal();
    return;
  }
  const result = applyImportedVocab(vocab, pendingImportItems, mode);
  vocab = result.vocab;
  saveVocab(true);
  sfxOk();
  if (mode === 'replace') {
    showToast(`Đã thay thế (${vocab.length} từ).`);
  } else {
    showToast(`+${result.added} từ · Bỏ qua ${result.skipped} trùng.`);
  }
  closeImportModal();
  startSession();
}

function closeImportModal() {
  pendingImportItems = null;
  closeAnimatedModal('import-modal');
}

// ---- Event Wiring: Static HTML + Delegated Dynamic Views (Zero Inline JS Handlers) ----
function bindStaticAndDelegatedEvents() {
  const on = (id, ev, fn) => document.getElementById(id)?.addEventListener(ev, fn);

  // Splash & Header
  on('splash-intro', 'click', () => skipSplashIntro());
  on('btn-brand-replay', 'click', () => playSplashIntro(true));
  on('btn-toggle-home-card', 'click', () => {
    const open = document.body.classList.toggle('home-drawer-open');
    const btn = document.getElementById('btn-toggle-home-card');
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? '<span>Thu gọn</span>' : '<span>Hồ sơ</span>';
    }
  });
  on('kid-active-pill', 'click', () => toggleKidMode());
  on('btn-menu', 'click', () => openSettingsDrawer());

  // Queue Pills & Mode Filter
  on('pill-today', 'click', () => toggleQueueMode('TODAY'));
  on('pill-weak', 'click', () => toggleQueueMode('WEAK'));
  on('pill-lang-active', 'click', () => setLangFilter('ALL'));
  on('mod-filter', 'change', e => {
    const val = e.target.value;
    enabledStudyMods = val === 'ALL' ? [...ALL_STUDY_MODS] : [Number(val)].filter(n => ALL_STUDY_MODS.includes(n));
    if (!enabledStudyMods.length) enabledStudyMods = [...ALL_STUDY_MODS];
    e.target.blur();
    refreshSessionQueueInPlace();
  });
  on('study-filter-sheet', 'click', e => {
    if (e.target && e.target.id === 'study-filter-sheet') closeStudyFilterSheet();
  });
  on('btn-auto-next', 'click', () => toggleAutoNext());
  on('btn-prog-hint', 'click', () => triggerProgressiveHint());
  on('fb-next', 'click', () => nextQ());

  // Feedback SM-2 Rating Buttons (1-4)
  document.querySelectorAll('#fb-srs-row [data-srs-btn]').forEach(btn => {
    btn.addEventListener('click', () => rateCurrentSm2(Number(btn.dataset.srsBtn), true));
  });

  // Settings Drawer
  on('set-kid-toggle', 'change', e => setKidMode(e.target.checked));
  on('set-sfx-toggle', 'change', e => setSoundEnabled(e.target.checked));
  on('accent-btn-US', 'click', () => setTtsAccent('US'));
  on('accent-btn-UK', 'click', () => setTtsAccent('UK'));
  on('btn-test-accent', 'click', () => previewTtsAccent());
  on('pf-hearts-toggle', 'change', e => setHeartsMode(e.target.checked));
  on('lang-flt-ALL', 'click', () => setLangFilter('ALL'));
  on('lang-flt-en', 'click', () => setLangFilter('en'));
  on('lang-flt-zh', 'click', () => setLangFilter('zh'));
  on('level-filter', 'change', () => startSession());
  on('tag-filter', 'change', () => startSession());
  on('import-json-file', 'change', e => importJSON(e));

  // Vocab Modal
  on('import-lang-en', 'click', () => setImportLang('en'));
  on('import-lang-zh', 'click', () => setImportLang('zh'));
  on('tab-KIDS', 'click', () => setTab('KIDS'));
  on('tab-ADULT', 'click', () => setTab('ADULT'));
  on('quick-word', 'keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      quickAdd();
    }
  });
  on('btn-quick-add', 'click', () => quickAdd());
  on('btn-gen', 'click', () => bulkAdd());
  on('search-vocab', 'input', () => renderVocabList());
  on('flt-ALL', 'click', () => setDrawerFilter('ALL'));
  on('flt-KIDS', 'click', () => setDrawerFilter('KIDS'));
  on('flt-ADULT', 'click', () => setDrawerFilter('ADULT'));
  on('dlang-ALL', 'click', () => setDrawerLangFilter('ALL'));
  on('dlang-en', 'click', () => setDrawerLangFilter('en'));
  on('dlang-zh', 'click', () => setDrawerLangFilter('zh'));

  // Report Modal & Mascot Bubble
  on('btn-retry-wrong', 'click', () => retryWrongWords());
  on('mascot-bubble', 'click', e => {
    if (isMobileMascotDocked()) hideMascotBubble(e);
  });

  // Static data-action buttons (header, stage footer, settings drawer, modals, mascot close)
  document.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-action]');
    if (!btn) return;
    // Let #stage, #vocab-list handle their own delegated actions below
    if (btn.closest('#stage') || btn.closest('#vocab-list')) return;
    const action = btn.dataset.action;
    if (action === 'open-drawer-quick') openDrawer(true);
    else if (action === 'open-drawer') openDrawer(false);
    else if (action === 'open-settings') openSettingsDrawer();
    else if (action === 'replay-intro') playSplashIntro(true);
    else if (action === 'hub-nav-home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      sfxPop();
    } else if (action === 'hub-play-now') {
      // Clear any stale cross-character queue before launching vocabulary study for active character
      questions = [];
      qIdx = 0;
      clearActiveSessionStorage();
      queueMode = 'ALL';
      updateQueuePills();
      enterStudyFromHomeHub();
    } else if (action === 'cycle-theme') {
      // Route any legacy cycle-theme triggers through the character gate for full state reset
      openCharacterGate();
    } else if (action === 'exit-to-home') exitToHomeHub();
    else if (action === 'hub-start-study') {
      queueMode = 'ALL';
      updateQueuePills();
      enterStudyFromHomeHub();
    } else if (action === 'open-god-of-tower') {
      openGodOfTower();
    } else if (action === 'hub-start-today') {
      queueMode = 'TODAY';
      updateQueuePills();
      document.body.classList.remove('is-home-hub');
      startSession();
    } else if (action === 'hub-start-weak') {
      queueMode = 'WEAK';
      updateQueuePills();
      document.body.classList.remove('is-home-hub');
      startSession();
    } else if (action === 'open-study-filter') {
      openStudyFilterSheet();
    } else if (action === 'close-study-filter') {
      closeStudyFilterSheet();
    } else if (action === 'sheet-set-queue') {
      const nextQMode = btn.dataset.queue || 'ALL';
      if (queueMode !== nextQMode) {
        queueMode = nextQMode;
        sfxPop();
        refreshSessionQueueInPlace();
      } else {
        sfxPop();
      }
    } else if (action === 'sheet-toggle-mod') {
      const raw = btn.dataset.mod;
      const modSel = document.getElementById('mod-filter');
      if (raw === 'ALL') {
        enabledStudyMods = [...ALL_STUDY_MODS];
        if (modSel) modSel.value = 'ALL';
      } else {
        const m = Number(raw);
        if (ALL_STUDY_MODS.includes(m)) {
          if (enabledStudyMods.includes(m)) {
            if (enabledStudyMods.length > 1) {
              enabledStudyMods = enabledStudyMods.filter(x => x !== m);
            } else {
              showToast('Cần bật ít nhất 1 dạng bài tập.');
              return;
            }
          } else {
            enabledStudyMods = [...enabledStudyMods, m];
          }
          if (modSel) {
            modSel.value = enabledStudyMods.length === 1 ? String(enabledStudyMods[0]) : 'ALL';
          }
        }
      }
      sfxPop();
      refreshSessionQueueInPlace();
    }
    else if (action === 'toggle-hub-goal') {
      const pop = document.getElementById('hub-daily-goal-pop');
      const tgBtn = document.getElementById('btn-hub-streak');
      if (pop) {
        const hidden = pop.classList.toggle('hidden');
        if (tgBtn) tgBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
        sfxPop();
      }
    } else if (action === 'tap-hub-mascot') {
      const frame = document.getElementById('hub-mascot-slot');
      const reactions = ['is-tap-hop', 'is-tap-spin', 'is-tap-wave'];
      const chosen = reactions[hubTapReactionIdx % reactions.length];
      hubTapReactionIdx++;
      if (frame) {
        frame.classList.remove('is-hopped', 'is-tap-hop', 'is-tap-spin', 'is-tap-wave');
        void frame.offsetWidth;
        frame.classList.add(chosen);
        spawnMascotSvgBurst(frame, 5);
        setTimeout(() => frame.classList.remove(chosen), 640);
      }
      sfxRibbit();
      const qEl = document.getElementById('hub-mascot-quote');
      if (qEl) qEl.innerHTML = formatBilingualLineHtml(pickMascotLine('combo'));
    }
    else if (action === 'start-session') startSession();
    else if (action === 'skip-q') skipQ();
    else if (action === 'finish-session') finishSession();
    else if (action === 'close-settings') closeSettingsDrawer();
    else if (action === 'print-a4') printVocabA4(btn.dataset.mode || 'worksheet');
    else if (action === 'export-json') exportJSON();
    else if (action === 'copy-json') copyVocabJSON();
    else if (action === 'save-profile') saveProfile();
    else if (action === 'close-drawer') closeDrawer();
    else if (action === 'clear-vocab') clearVocab();
    else if (action === 'confirm-import') confirmImportJSON(btn.dataset.mode);
    else if (action === 'close-import-modal') closeImportModal();
    else if (action === 'close-report') closeReport();
    else if (action === 'hide-mascot-bubble') hideMascotBubble(e);
    else if (action === 'open-character-gate') openCharacterGate();
    else if (action === 'gate-prev') stepCharacterGate(-1);
    else if (action === 'gate-next') stepCharacterGate(1);
    else if (action === 'gate-jump') jumpCharacterGate(btn.dataset.gateIdx);
    else if (action === 'gate-confirm') confirmActiveGateCharacter();
    else if (action === 'select-character') selectCharacter(btn.dataset.charId || 'boi', { playFlash: true });
    else if (action === 'sync-sheets-now') {
      if (activeCharacter) triggerCharacterSync(activeCharacter.tab, { silent: false });
      else openCharacterGate();
    }
    else if (action === 'set-theme') {
      const targetChar = getCharacterByTheme(btn.dataset.theme || 'bibi');
      if (targetChar && (!activeCharacter || activeCharacter.id !== targetChar.id)) {
        selectCharacter(targetChar.id, { playFlash: true });
      } else {
        applyKidsTheme(btn.dataset.theme || 'bibi', true);
      }
    }
    else if (action === 'open-rewards') openRewardsModal();
    else if (action === 'close-rewards') closeRewardsModal();
    else if (action === 'open-guide') openGuideModal();
    else if (action === 'close-guide') closeGuideModal();
    else if (action === 'guide-prev') {
      if (activeGuideStep > 0) { activeGuideStep--; sfxPop(); renderGuideStep(); }
    } else if (action === 'guide-next') {
      if (activeGuideStep < 2) { activeGuideStep++; sfxPop(); renderGuideStep(); }
      else closeGuideModal();
    } else if (action === 'guide-dot') {
      activeGuideStep = Math.max(0, Math.min(2, Number(btn.dataset.step) || 0));
      sfxPop();
      renderGuideStep();
    }
    else if (action === 'open-photo-booth') {
      closeRewardsModal();
      const tStore = loadTrophyCollection();
      const tRecs = loadTowerRecords();
      openPhotoBooth({
        theme: rewards.selectedTheme || 'bibi',
        wordsReviewed: vocab.filter(v => (Number(v.srs) || 1) >= 2).length || vocab.length,
        totalChicksEarned: Math.max(1, tStore.totalChicksEarned || rewards.chicksCollected || 1),
        bestFloors: tRecs.floors || 0,
        showToast
      });
    }
    else if (action === 'shelf-page') {
      activeShelfPage = Math.max(1, Math.min(5, Number(btn.dataset.page) || 1));
      sfxPop();
      renderRewardsUI();
    } else if (action === 'tap-shelf-item') {
      btn.classList.remove('is-wiggle');
      void btn.offsetWidth;
      btn.classList.add('is-wiggle');
      sfxPop();
      const hintEl = document.getElementById('rewards-hint-txt');
      if (hintEl) {
        const isUnl = btn.dataset.unlocked === '1';
        hintEl.innerHTML = isUnl
          ? `<span class="inline-flex items-center justify-center gap-1.5">${ICONS.sparkle(14)}<span>${escHtml(btn.dataset.label)} — ${escHtml(btn.dataset.hint)}</span></span>`
          : `<span class="inline-flex items-center justify-center gap-1.5">${ICONS.lock(14)}<span>Sắp mở: ${escHtml(btn.dataset.label)} — ${escHtml(btn.dataset.hint)}</span></span>`;
      }
    }
    else if (action === 'exchange-trophy') exchangeChicksForTrophy();
    else if (action === 'open-gift-box') openLunaGiftBox();
    else if (action === 'edit-profile-note') {
      openSettingsDrawer();
      setTimeout(() => document.getElementById('pf-name-input')?.focus(), 180);
    } else if (action === 'tap-profile-avatar') {
      const av = document.getElementById('nb-mascot-avatar');
      if (av) {
        av.classList.remove('is-hopped');
        void av.offsetWidth;
        av.classList.add('is-hopped');
        setTimeout(() => av.classList.remove('is-hopped'), 560);
      }
      sfxPop();
      launchMascotBurst(true);
      setMascotState('ready', 1500, Math.random() < 0.5 ? 'wink' : 'shy');
      showMascotBubble(pickMascotLine('ready'), 2600);
    }
  });

  // Backdrop click to close rewards modal
  on('rewards-modal', 'click', e => {
    if (e.target === e.currentTarget) closeRewardsModal();
  });

  // Tag Filter Chips Delegation (#tag-chips-bar)
  on('tag-chips-bar', 'click', e => {
    const chip = e.target?.closest?.('[data-tag-chip]');
    if (!chip) return;
    setDrawerTagFilter(chip.dataset.tagChip);
  });

  // Vocab List Delegation (#vocab-list)
  on('vocab-list', 'click', e => {
    const btn = e.target?.closest?.('[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'speak-vocab') speak(btn.dataset.word || '', 1, btn.dataset.lang || 'en');
    else if (action === 'start-edit-word') startEditWord(Number(btn.dataset.id));
    else if (action === 'save-edit-word') saveEditWord(Number(btn.dataset.id));
    else if (action === 'delete-word') deleteWord(Number(btn.dataset.id));
  });
  on('vocab-list', 'change', e => {
    const sel = e.target?.closest?.('[data-action="edit-lang-change"]');
    if (!sel) return;
    onEditLangChange(Number(sel.dataset.id), sel.value);
  });

  // Dynamic Quiz Stage Delegation (#stage — all 11 exercise modes)
  on('stage', 'click', e => {
    const el = e.target?.closest?.('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'flip-card') {
      if (e.target?.closest?.('[data-smart-audio]')) return;
      flipCard();
    } else if (action === 'press-choice') {
      pressChoice(el, el.dataset.val, el.dataset.ans);
    } else if (action === 'pick-letter') {
      pickLetter(el.dataset.ch, el.id);
    } else if (action === 'hint-mod2') {
      hintMod2();
    } else if (action === 'pop-letter') {
      popLetter();
    } else if (action === 'submit-spell') {
      submitAns(spellPick.join(''), el.dataset.target || '', 'letters');
    } else if (action === 'pick-chip') {
      pickChip(el.dataset.word, el.id);
    } else if (action === 'remove-chip') {
      removeChipAt(Number(el.dataset.idx));
    } else if (action === 'undo-chip') {
      undoChip();
    } else if (action === 'submit-sentence') {
      submitAns(sentPick.map(x => x.w).join(' '), el.dataset.target || '', 'sentence');
    } else if (action === 'tap-grid') {
      tapGrid(el.dataset.side, Number(el.dataset.id));
    } else if (action === 'toggle-rec') {
      toggleRec();
    } else if (action === 'complete-speak') {
      completeSpeakQ();
    } else if (action === 'hint-mod9') {
      hintMod9();
    } else if (action === 'dict-action') {
      handleDictationAction();
    } else if (action === 'rate-flashcard') {
      rateFlashcard(Number(el.dataset.quality));
    } else if (action === 'toggle-queue-mode') {
      toggleQueueMode(el.dataset.mode);
    } else if (action === 'open-drawer-quick') {
      openDrawer(true);
    } else if (action === 'skip-q') {
      skipQ();
    }
  });

  on('stage', 'keydown', e => {
    if (e.target && e.target.id === 'dict-inp') {
      handleDictationKeydown(e);
    }
  });

  // Close modals/drawer when clicking backdrop
  on('vocab-modal', 'click', e => {
    if (e.target.id === 'vocab-modal') closeDrawer();
  });
  on('import-modal', 'click', e => {
    if (e.target.id === 'import-modal') closeImportModal();
  });
  on('settings-drawer', 'click', e => {
    if (e.target.id === 'settings-drawer') closeSettingsDrawer();
  });
  on('report-modal', 'click', e => {
    if (e.target.id === 'report-modal') closeReport();
  });
  on('guide-modal', 'click', e => {
    if (e.target.id === 'guide-modal') closeGuideModal();
  });
}

// ---- Keyboard Shortcuts (Locked inside inputs, during Splash Intro, & when any modal/drawer is open) ----
function initKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    if (splashActive || isGodOfTowerOpen()) return;
    if (e.key === 'Escape') {
      if (!document.getElementById('guide-modal')?.classList.contains('hidden')) { closeGuideModal(); return; }
      if (!document.getElementById('import-modal').classList.contains('hidden')) { closeImportModal(); return; }
      if (!document.getElementById('settings-drawer').classList.contains('hidden')) { closeSettingsDrawer(); return; }
      if (!document.getElementById('vocab-modal').classList.contains('hidden')) { closeDrawer(); return; }
      if (!document.getElementById('report-modal').classList.contains('hidden')) { closeReport(); return; }
      return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) || (e.target && e.target.isContentEditable)) return;

    // Block ALL shortcuts whenever ANY modal or drawer is open, or on Home Hub (let Space/arrows scroll natively)
    const modalOpen =
      !document.getElementById('vocab-modal').classList.contains('hidden') ||
      !document.getElementById('report-modal').classList.contains('hidden') ||
      !document.getElementById('import-modal').classList.contains('hidden') ||
      !document.getElementById('settings-drawer').classList.contains('hidden');
    if (modalOpen || document.body.classList.contains('is-home-hub')) return;

    const fbOpen = !document.getElementById('feedback').classList.contains('hidden');
    if (fbOpen) {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        rateCurrentSm2(Number(e.key), true);
        return;
      }
      if (e.key === 'Enter') { e.preventDefault(); nextQ(); }
      return;
    }

    const q = questions[qIdx];
    if (!q) return;

    if (q.mod === 11 && cardFlipped && ['1', '2', '3', '4'].includes(e.key)) {
      e.preventDefault();
      rateFlashcard(Number(e.key));
      return;
    }

    if (e.code === 'Space') { e.preventDefault(); replayAudio(1); return; }

    const k = e.key.toUpperCase();
    if (['Q', 'W', 'E', 'R'].includes(k)) {
      const btn = document.querySelector(`.mcq-btn[data-qkey="${k}"]`);
      if (btn) { e.preventDefault(); btn.click(); return; }
    }

    if (q.mod === 2) {
      if (/^[a-zA-Z0-9]$/.test(e.key)) {
        const ch = e.key.toUpperCase();
        const btn = [...document.querySelectorAll('#spell-pool button')]
          .find(b => b.textContent.trim() === ch && b.style.visibility !== 'hidden');
        if (btn) { pickLetter(ch, btn.id); return; }
        if (ch === 'H') { e.preventDefault(); triggerProgressiveHint(); return; }
      } else if (e.key === 'Backspace') {
        e.preventDefault(); popLetter();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const target = q.item.word.replace(/[^a-zA-Z0-9\u3400-\u9fff\uf900-\ufaff]/g, '').toUpperCase();
        submitAns(spellPick.join(''), target, 'letters');
      }
      return;
    }

    if (k === 'H') {
      e.preventDefault();
      triggerProgressiveHint();
      return;
    }

    if (q.mod === 5) {
      if (e.key === 'Backspace') { e.preventDefault(); undoChip(); }
      else if (e.key === 'Enter') { e.preventDefault(); submitAns(sentPick.map(x => x.w).join(' '), q.item.example, 'sentence'); }
    } else if (q.mod === 8) {
      if (e.key === 'Enter') { e.preventDefault(); completeSpeakQ(); }
    } else if (q.mod === 11) {
      if (e.key === 'Enter') { e.preventDefault(); flipCard(); }
    }
  });
}

// ---- Mobile One-Hand Study Gestures: Tap Anywhere to Next (280ms lock) + Swipe Left/Right (>= 55px) ----
function initMobileStudyGestures() {
  const stageCard = document.getElementById('stage-card');
  const feedbackEl = document.getElementById('feedback');
  if (!stageCard) return;

  const EXCLUDED_TAP_SELECTOR = [
    '[data-no-tap-next]',
    'button:not(.mcq-btn)',
    'a',
    'input',
    'textarea',
    'select',
    'audio',
    '#global-mascot-dock',
    '#btn-prog-hint',
    '#btn-auto-next',
    '#fb-srs-row',
    '#fb-next',
    '#fb-speak-ex'
  ].join(',');

  let touchStartX = 0;
  let touchStartY = 0;
  let trackingSwipe = false;

  const onTouchStart = e => {
    if (!e.touches || e.touches.length !== 1) return;
    if (splashActive || openModalIds.size > 0) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, #global-mascot-dock')) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    trackingSwipe = true;
  };

  const onTouchEnd = e => {
    if (!trackingSwipe || !e.changedTouches || !e.changedTouches.length) return;
    trackingSwipe = false;
    if (splashActive || openModalIds.size > 0) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.3) return;

    lastSwipeAt = Date.now();
    const fbOpen = feedbackEl && !feedbackEl.classList.contains('hidden');
    if (dx <= -55) {
      // Swipe Left (>= 55px) after answering -> next question
      if (answeredCurrentQ && fbOpen && Date.now() - feedbackShownAt >= 180) {
        stageCard.classList.add('swipe-left-cue');
        setTimeout(() => {
          stageCard.classList.remove('swipe-left-cue');
          nextQ();
        }, 95);
      }
    } else if (dx >= 55) {
      // Swipe Right (>= 55px) -> replay vocab audio
      stageCard.classList.add('swipe-right-cue');
      replayAudio(1);
      setTimeout(() => stageCard.classList.remove('swipe-right-cue'), 130);
    }
  };

  const onTapAnywhere = e => {
    if (splashActive || openModalIds.size > 0) return;
    if (!answeredCurrentQ || !feedbackEl || feedbackEl.classList.contains('hidden')) return;
    // 280ms double-tap lock after result appears + ignore clicks right after swipe
    const now = Date.now();
    if (now - feedbackShownAt < 280) return;
    if (now - lastSwipeAt < 360) return;
    const target = e.target;
    if (target && target.closest && target.closest(EXCLUDED_TAP_SELECTOR)) return;
    nextQ();
  };

  [stageCard, feedbackEl].forEach(el => {
    if (!el) return;
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('click', onTapAnywhere);
  });
}

// ---- Lifecycle Persistence, Mic Cleanup & Auto-Flush ----
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    stopRecordingCleanup();
    saveActiveSession();
  } else if (document.visibilityState === 'visible') {
    flushAllPendingSyncs();
  }
});

window.addEventListener('pagehide', () => {
  stopRecordingCleanup();
  saveActiveSession();
});

// Clean up stagger-in classes right after reveal so elements never risk opacity lock
setTimeout(() => {
  document.querySelectorAll('.stagger-in').forEach(el => el.classList.remove('stagger-in'));
}, 450);

// ---- iOS Safari & PWA Virtual Keyboard Handler (visualViewport + scrollIntoView) ----
function initVisualViewportKeyboardHandler() {
  const vv = window.visualViewport;
  let maxViewportH = Math.max(window.innerHeight || 0, vv ? vv.height : 0);

  const isTypingField = el => {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag === 'INPUT') {
      const t = (el.type || 'text').toLowerCase();
      return !['checkbox', 'radio', 'button', 'submit', 'file', 'range', 'color'].includes(t);
    }
    return false;
  };

  const syncKeyboardLayout = (shouldScroll = false) => {
    const activeEl = document.activeElement;
    const inModal = Boolean(activeEl && activeEl.closest && activeEl.closest('.modal-card, [role="dialog"]'));
    const curVvH = vv ? vv.height : window.innerHeight;
    if (curVvH > maxViewportH) maxViewportH = curVvH;
    const rawDrop = Math.max(0, window.innerHeight - curVvH - (vv ? vv.offsetTop : 0));
    const kbOpen = rawDrop > 150 || (window.innerWidth <= 768 && isTypingField(activeEl) && !inModal && rawDrop > 60);

    document.documentElement.style.setProperty('--vv-height', `${Math.round(curVvH)}px`);
    document.documentElement.style.setProperty('--kb-offset', `${Math.round(kbOpen ? rawDrop : 0)}px`);

    if (kbOpen && !inModal) {
      document.body.classList.add('kb-active');
      document.documentElement.style.setProperty('--kb-fb-offset', `${Math.round(rawDrop)}px`);
      if (shouldScroll && isTypingField(activeEl)) {
        try { activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
      }
    } else if (rawDrop <= 150 && !isTypingField(activeEl)) {
      document.body.classList.remove('kb-active');
      document.documentElement.style.setProperty('--kb-offset', '0px');
      document.documentElement.style.setProperty('--kb-fb-offset', '0px');
    }
  };

  document.addEventListener('focusin', e => {
    if (!isTypingField(e.target)) return;
    if (e.target.closest && e.target.closest('.modal-card, [role="dialog"]')) return;
    if (window.innerWidth <= 768) {
      document.body.classList.add('kb-active');
    }
    syncKeyboardLayout(true);
    setTimeout(() => {
      if (document.activeElement === e.target) {
        try { e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (_) {}
      }
    }, 150);
  });

  document.addEventListener('focusout', () => {
    setTimeout(() => syncKeyboardLayout(false), 120);
  });

  if (vv) {
    vv.addEventListener('resize', () => syncKeyboardLayout(true));
    vv.addEventListener('scroll', () => syncKeyboardLayout(false));
  }
  window.addEventListener('resize', () => syncKeyboardLayout(false));
}

// ---- Boot Sequence (Always Opens Home Hub After Splash Intro · Wrapped in try/catch) ----
try {
  bindStaticAndDelegatedEvents();
  initKeyboardShortcuts();
  initVisualViewportKeyboardHandler();
  initHybridTts();
  initAudioUnlock();
  initFrogMascots();
  loadAutoNextSetting();
  initSmartAudioDelegation();
  initMobileStudyGestures();
  initPhotoBooth();
  initGodOfTower({
    getVocab: () => vocab,
    getStudentName: () => getDisplayStudentName(),
    awardXp: xp => {
      if (!xp || xp <= 0) return;
      grantActiveCharacterXp(xp);
      recordStudyActivity(profile, xp);
      saveProfileStorage(profile);
      renderProfile();
      renderHomeHubUI();
    },
    onExit: () => {
      renderHomeHubUI();
    },
    onGoStudy: () => {
      queueMode = 'ALL';
      updateQueuePills();
      enterStudyFromHomeHub();
    },
    showToast: msg => showToast(msg)
  });
  loadState();

  // Auto-flush any queued offline syncs on startup and reconnect
  flushAllPendingSyncs();
  window.addEventListener('online', () => {
    flushAllPendingSyncs();
    if (activeCharacter) {
      triggerCharacterSync(activeCharacter.tab, { silent: true });
    }
  });

  // MANDATORY CHARACTER SELECTION GATE: Always require choosing a pet before entering any learning view
  openCharacterGate();
} catch (bootErr) {
  console.error('[LVUP Boot Recovery]', bootErr);
  finishSplashOverlay(false, true);
  try { openCharacterGate(); } catch (_) {}
}

// ---- Standalone PWA Network-First Service Worker Registration ----
if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
