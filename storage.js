// ---- Storage, SRS (SM-2 + S1-S5), Normalization & JSON Import/Export ----
import { SEED, RANKS, DEFAULT_PROFILE, DEFAULT_REWARDS, STORAGE_KEYS, isCjk } from './data-default.js';

export function getLocalDateKey(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function cleanRawWord(raw, lang = 'en') {
  const base = String(raw || '')
    .replace(/^\s*(?:\d+[\.\)\-:\s]+|[-•*–—]+\s+)/, '')
    .replace(/[’‘`]/g, "'");
  if (lang === 'zh' || isCjk(base)) {
    return base
      .replace(/^[^\u3400-\u9fff\uf900-\ufaffA-Za-z0-9]+|[^\u3400-\u9fff\uf900-\ufaffA-Za-z0-9]+$/g, '')
      .replace(/[^\u3400-\u9fff\uf900-\ufaffA-Za-z0-9\s'-]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  return base
    .replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')
    .replace(/[^A-Za-z0-9\s'-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const LEGACY_TEMPLATE_PATTERNS = [
  /^look at the .+ today\.?$/i,
  /^we practiced using .+ in a real conversation\.?$/i,
  /^kids like to .+ together\.?$/i,
  /^this little friend is .+\.?$/i,
  /^i like .+\.?$/i,
  /^我们一起练习[“"].+[”"]。?$/
];

export function isTemplateExample(example) {
  const s = String(example || '').trim();
  if (!s) return true;
  return LEGACY_TEMPLATE_PATTERNS.some(re => re.test(s));
}

export function isValidExample(example, word, lang = 'en') {
  const s = String(example || '').trim();
  const w = String(word || '').trim();
  if (!s || !w) return false;
  if (s.includes('...') || s.includes('…')) return false;
  if (isTemplateExample(s)) return false;
  if (lang === 'zh' || isCjk(w)) {
    return s.length >= Math.max(4, w.length + 1) && s.includes(w);
  }
  const tokens = s.split(/\s+/).filter(Boolean);
  if (tokens.length < 3) return false;
  const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const wordRe = new RegExp(`\\b${escaped}(?:s|es|ed|ing)?\\b`, 'i');
  return wordRe.test(s);
}

// Keep export name for backward compatibility, but NEVER generate fake template sentences
export function fallbackEx() {
  return '';
}

export function formatDueLabel(nextReviewAt) {
  const nr = Number(nextReviewAt) || 0;
  const diff = nr - Date.now();
  if (diff <= 0) return { due: true, text: 'Hôm nay' };
  const mins = Math.ceil(diff / 60000);
  if (mins < 60) return { due: false, text: `${mins}p` };
  const hrs = Math.ceil(diff / 3600000);
  if (hrs < 24) return { due: false, text: `${hrs}h` };
  const days = Math.ceil(diff / 86400000);
  return { due: false, text: `${days}d` };
}

// ---- Lightweight SM-2 + S1-S5 Sync ----
export function applySm2Rating(item, quality, snapshot = null) {
  if (!item) return { label: 'Ổn', intervalText: '1d' };
  const base = snapshot || item;
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  let ef = Number(base.easeFactor);
  if (!Number.isFinite(ef) || ef < 1.3) ef = 2.5;
  let prevInt = Number(base.intervalDays);
  if (!Number.isFinite(prevInt) || prevInt < 0) prevInt = 0;
  const prevSrs = Math.min(5, Math.max(1, Number(base.srs) || 1));
  const baseWrongCount = Math.max(0, Number(base.wrongCount) || 0);
  const baseWrongStreak = Math.max(0, Number(base.wrongStreak) || 0);

  let nextIntervalDays = 1;
  let nextReviewAt = now + DAY_MS;
  let nextSrs = prevSrs;
  let label = 'Ổn';
  let intervalText = '1d';

  if (quality === 1) {
    // Quên (Again)
    label = 'Quên';
    ef = Math.max(1.3, +(ef - 0.2).toFixed(2));
    nextIntervalDays = 0;
    nextReviewAt = now + 10 * 60 * 1000;
    nextSrs = Math.max(1, prevSrs - 1);
    item.wrongCount = baseWrongCount + 1;
    item.wrongStreak = baseWrongStreak + 1;
    intervalText = '10p';
  } else if (quality === 2) {
    // Khó (Hard)
    label = 'Khó';
    ef = Math.max(1.3, +(ef - 0.15).toFixed(2));
    nextIntervalDays = prevInt < 1 ? 0.5 : Math.max(1, Math.round(prevInt * 1.2 * 10) / 10);
    nextReviewAt = now + Math.round(nextIntervalDays * DAY_MS);
    nextSrs = prevSrs;
    item.wrongCount = baseWrongCount;
    item.wrongStreak = 0;
    intervalText = nextIntervalDays < 1 ? '12h' : `${nextIntervalDays}d`;
  } else if (quality === 4) {
    // Dễ (Easy)
    label = 'Dễ';
    ef = Math.min(3.2, +(ef + 0.15).toFixed(2));
    nextIntervalDays = prevInt < 1 ? 4 : Math.max(4, Math.round(prevInt * ef * 1.3));
    nextReviewAt = now + nextIntervalDays * DAY_MS;
    nextSrs = Math.min(5, prevSrs + (prevSrs <= 3 ? 2 : 1));
    item.wrongCount = baseWrongCount;
    item.wrongStreak = 0;
    intervalText = `${nextIntervalDays}d`;
  } else {
    // Ổn (Good - quality 3)
    label = 'Ổn';
    ef = Math.max(1.3, +ef.toFixed(2));
    nextIntervalDays = prevInt < 1 ? 1 : (prevInt < 3 ? 3 : Math.round(prevInt * ef));
    nextReviewAt = now + nextIntervalDays * DAY_MS;
    nextSrs = Math.min(5, prevSrs + 1);
    item.wrongCount = baseWrongCount;
    item.wrongStreak = 0;
    intervalText = `${nextIntervalDays}d`;
  }

  item.easeFactor = ef;
  item.intervalDays = nextIntervalDays;
  item.nextReviewAt = nextReviewAt;
  item.nextReview = nextReviewAt;
  item.srs = nextSrs;
  return { label, intervalText, nextSrs };
}

// ---- Normalization & Migration ----
export function normalizeVocabItem(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const rawLang = String(raw.lang || '').toLowerCase();
  const detectedLang = rawLang === 'zh' ? 'zh' : (rawLang === 'en' ? 'en' : (isCjk(raw.word) ? 'zh' : 'en'));
  const word = cleanRawWord(raw.word, detectedLang);
  if (!word) return null;
  const level = String(raw.level || '').toUpperCase() === 'KIDS' ? 'KIDS' : 'ADULT';
  const srsNum = Math.min(5, Math.max(1, Number(raw.srs) || 1));
  const nrRaw = raw.nextReviewAt !== undefined ? raw.nextReviewAt : raw.nextReview;
  const nr = Number(nrRaw);
  const safeNextReview = Number.isFinite(nr) && nr >= 0 ? nr : 0;
  const intDays = Number(raw.intervalDays);
  const ef = Number(raw.easeFactor);
  const wc = Number(raw.wrongCount);
  const numId = Number(raw.id);
  const safeId = Number.isFinite(numId) && numId > 0
    ? numId
    : (Date.now() + fallbackIdx * 31 + Math.floor(Math.random() * 9999));
  const defaultPhonetic = detectedLang === 'zh' ? '' : `/${word.toLowerCase()}/`;
  const rawExample = String(raw.example || '').trim();
  const cleanExample = isValidExample(rawExample, word, detectedLang) ? rawExample : '';
  return {
    id: safeId,
    word,
    ipa: String(raw.ipa !== undefined ? raw.ipa : defaultPhonetic).trim() || defaultPhonetic,
    meaning: String(raw.meaning || 'Chưa có nghĩa').trim() || 'Chưa có nghĩa',
    example: cleanExample,
    level,
    lang: detectedLang,
    srs: srsNum,
    nextReview: safeNextReview,
    nextReviewAt: safeNextReview,
    intervalDays: Number.isFinite(intDays) && intDays >= 0 ? intDays : 0,
    easeFactor: Number.isFinite(ef) && ef >= 1.3 ? ef : 2.5,
    wrongCount: Number.isFinite(wc) && wc >= 0 ? wc : 0,
    wrongStreak: Math.max(0, Number(raw.wrongStreak) || 0),
    tag: String(raw.tag || '').trim().slice(0, 32),
    icon: String(raw.icon || '').trim().slice(0, 220)
  };
}

// ---- Profile Persistence (lvup_profile_v1) ----
export function saveProfileStorage(profile) {
  try { localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile)); } catch (_) {}
}

export function loadStreakStorage(fallbackProfile = null) {
  const today = getLocalDateKey(0);
  const yesterday = getLocalDateKey(-1);
  let rawObj = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STREAK);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') rawObj = parsed;
    }
  } catch (_) {}

  let currentStreak = 0;
  let bestStreak = 0;
  let lastStudyDate = '';

  if (rawObj) {
    currentStreak = Math.max(0, Math.floor(Number(rawObj.currentStreak) || 0));
    bestStreak = Math.max(currentStreak, Math.floor(Number(rawObj.bestStreak) || 0));
    lastStudyDate = typeof rawObj.lastStudyDate === 'string' ? rawObj.lastStudyDate.trim() : '';
  } else if (fallbackProfile && typeof fallbackProfile === 'object') {
    // One-time non-destructive migration from legacy profile streak fields
    currentStreak = Math.max(0, Math.floor(Number(fallbackProfile.streakCount) || 0));
    bestStreak = currentStreak;
    lastStudyDate = typeof fallbackProfile.lastStudyDate === 'string' ? fallbackProfile.lastStudyDate.trim() : '';
  }

  // If missed yesterday and hasn't studied today, currentStreak resets to 0 (bestStreak stays preserved)
  if (lastStudyDate && lastStudyDate !== today && lastStudyDate !== yesterday) {
    currentStreak = 0;
  }

  return { currentStreak, bestStreak, lastStudyDate };
}

export function saveStreakStorage(streak) {
  const safe = {
    currentStreak: Math.max(0, Math.floor(Number(streak?.currentStreak) || 0)),
    bestStreak: Math.max(0, Math.floor(Number(streak?.bestStreak) || 0)),
    lastStudyDate: typeof streak?.lastStudyDate === 'string' ? streak.lastStudyDate.trim() : ''
  };
  if (safe.bestStreak < safe.currentStreak) safe.bestStreak = safe.currentStreak;
  try {
    localStorage.setItem(STORAGE_KEYS.STREAK, JSON.stringify(safe));
  } catch (_) {}
  return safe;
}

// Strictly increments streak at most +1 per calendar day, ONLY upon completing the first study session of the day
export function recordFirstSessionStreak(profile) {
  const today = getLocalDateKey(0);
  const yesterday = getLocalDateKey(-1);
  const st = loadStreakStorage(profile);
  let incremented = false;

  if (st.lastStudyDate !== today) {
    if (st.lastStudyDate === yesterday && st.currentStreak > 0) {
      st.currentStreak += 1;
    } else {
      st.currentStreak = 1;
    }
    st.bestStreak = Math.max(st.bestStreak, st.currentStreak);
    st.lastStudyDate = today;
    incremented = true;
    saveStreakStorage(st);
  } else {
    // Already counted today — ensure key is persisted without incrementing
    saveStreakStorage(st);
  }

  if (profile && typeof profile === 'object') {
    profile.streakCount = st.currentStreak;
    profile.lastStudyDate = st.lastStudyDate;
    saveProfileStorage(profile);
  }

  return { streak: st, incremented };
}

export function ensureDailyRollover(profile) {
  const today = getLocalDateKey(0);
  if (profile.dailyDoneDate !== today) {
    profile.dailyDone = 0;
    profile.dailyDoneDate = today;
  }
  const st = loadStreakStorage(profile);
  profile.streakCount = st.currentStreak;
  profile.lastStudyDate = st.lastStudyDate;
}

export function loadProfileStorage() {
  let profile = { ...DEFAULT_PROFILE };
  try {
    const pRaw = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (pRaw) profile = { ...DEFAULT_PROFILE, ...JSON.parse(pRaw) };
  } catch (_) {
    profile = { ...DEFAULT_PROFILE };
  }
  if (profile.soundEnabled === undefined) profile.soundEnabled = true;
  if (!['ALL', 'en', 'zh'].includes(profile.langFilter)) profile.langFilter = 'ALL';
  if (!['US', 'UK'].includes(profile.ttsAccent)) profile.ttsAccent = 'US';
  ensureDailyRollover(profile);
  return profile;
}

export function recordStudyActivity(profile, xpEarned = 0) {
  const today = getLocalDateKey(0);
  ensureDailyRollover(profile);

  // Streak is NOT incremented per individual question; only dailyGoal progress updates here
  const inc = profile.dailyGoalMode === 'xp' ? Math.max(0, xpEarned) : 1;
  profile.dailyDone = (Number(profile.dailyDone) || 0) + inc;
  profile.dailyDoneDate = today;
  saveProfileStorage(profile);
}

export function getLevelInfo(profile, vocabList) {
  const srsSum = vocabList.reduce((acc, v) => acc + (v.srs || 1), 0);
  const totalPoints = (Number(profile.xp) || 0) + srsSum * 10;
  const lv = Math.min(10, Math.max(1, Math.floor(totalPoints / 50) + 1));
  const label = `LV.${String(lv).padStart(2, '0')} ${RANKS[lv - 1]}`;
  const curFloor = (lv - 1) * 50;
  const nextCeil = lv * 50;
  const pct = lv >= 10 ? 100 : Math.min(100, Math.max(0, Math.round(((totalPoints - curFloor) / 50) * 100)));
  const remaining = lv >= 10 ? 0 : Math.max(0, nextCeil - totalPoints);
  return { lv, label, totalPoints, pct, remaining };
}

// ---- Vocab Persistence (mochinook_vocab_v2) & Queue Filters ----
export function loadVocabStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.VOCAB);
    const parsed = raw ? JSON.parse(raw) : SEED;
    return Array.isArray(parsed)
      ? parsed.map((item, idx) => normalizeVocabItem(item, idx)).filter(Boolean)
      : SEED.map((item, idx) => normalizeVocabItem(item, idx));
  } catch (_) {
    return SEED.map((item, idx) => normalizeVocabItem(item, idx));
  }
}

export function saveVocabStorage(vocabList) {
  try { localStorage.setItem(STORAGE_KEYS.VOCAB, JSON.stringify(vocabList)); } catch (_) {}
}

export function isDueToday(v) {
  const nr = Number(v.nextReviewAt !== undefined ? v.nextReviewAt : v.nextReview) || 0;
  return nr <= Date.now() + 10 * 60 * 1000 || (Number(v.wrongStreak) || 0) >= 2;
}

export function isWeakWord(v) {
  return (Number(v.wrongCount) || 0) > 0 || (Number(v.wrongStreak) || 0) >= 2;
}

export function getFilteredBaseVocab(vocabList, levelFilter = 'ALL', tagFilter = 'ALL', langFilter = 'ALL') {
  return vocabList
    .filter(v => levelFilter === 'ALL' || v.level === levelFilter)
    .filter(v => tagFilter === 'ALL' || (v.tag || '') === tagFilter)
    .filter(v => langFilter === 'ALL' || (v.lang || 'en') === langFilter);
}

export function getDueWords(vocabList, levelFilter = 'ALL', tagFilter = 'ALL', langFilter = 'ALL') {
  return getFilteredBaseVocab(vocabList, levelFilter, tagFilter, langFilter)
    .filter(isDueToday)
    .sort((a, b) => {
      const aLeech = (a.wrongStreak || 0) >= 2 ? 1 : 0;
      const bLeech = (b.wrongStreak || 0) >= 2 ? 1 : 0;
      if (bLeech !== aLeech) return bLeech - aLeech;
      const aNr = Number(a.nextReviewAt ?? a.nextReview) || 0;
      const bNr = Number(b.nextReviewAt ?? b.nextReview) || 0;
      return aNr - bNr || (a.srs || 1) - (b.srs || 1);
    });
}

export function getWeakWords(vocabList, levelFilter = 'ALL', tagFilter = 'ALL', langFilter = 'ALL') {
  return getFilteredBaseVocab(vocabList, levelFilter, tagFilter, langFilter)
    .filter(isWeakWord)
    .sort((a, b) => (b.wrongCount || 0) - (a.wrongCount || 0) || (b.wrongStreak || 0) - (a.wrongStreak || 0));
}

// ---- Auto-Next & Active Session Persistence ----
export function loadAutoNextStorage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.AUTO_NEXT);
    return saved === null ? true : saved === '1';
  } catch (_) {
    return true;
  }
}

export function saveAutoNextStorage(enabled) {
  try { localStorage.setItem(STORAGE_KEYS.AUTO_NEXT, enabled ? '1' : '0'); } catch (_) {}
}

export function clearActiveSessionStorage() {
  try { localStorage.removeItem(STORAGE_KEYS.SESSION); } catch (_) {}
}

export function saveActiveSessionStorage(payload) {
  try { localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(payload)); } catch (_) {}
}

// ---- Unified Single-Device Trophy & Cumulative Chicks Persistence (lvup_trophy_collection_v1) ----
const TROPHY_COLLECTION_KEY = 'lvup_trophy_collection_v1';

export function loadTrophyCollection() {
  const fallback = { totalChicksEarned: 0, unlockedIds: [] };
  try {
    const raw = localStorage.getItem(TROPHY_COLLECTION_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const total = Number(parsed.totalChicksEarned);
    const ids = Array.isArray(parsed.unlockedIds)
      ? [...new Set(parsed.unlockedIds.map(x => String(x)).filter(Boolean))]
      : [];
    return {
      totalChicksEarned: Number.isFinite(total) && total >= 0 ? Math.floor(total) : 0,
      unlockedIds: ids
    };
  } catch (_) {
    return fallback;
  }
}

export function saveTrophyCollection(data) {
  try {
    const prev = loadTrophyCollection();
    const nextTotal = Math.max(
      prev.totalChicksEarned,
      Number.isFinite(Number(data?.totalChicksEarned)) ? Math.floor(Number(data.totalChicksEarned)) : 0
    );
    const incomingIds = Array.isArray(data?.unlockedIds) ? data.unlockedIds.map(String).filter(Boolean) : [];
    const mergedIds = [...new Set([...prev.unlockedIds, ...incomingIds])];
    const payload = { totalChicksEarned: nextTotal, unlockedIds: mergedIds };
    localStorage.setItem(TROPHY_COLLECTION_KEY, JSON.stringify(payload));
    return payload;
  } catch (_) {
    return loadTrophyCollection();
  }
}

export function incrementCumulativeChicks(delta = 1) {
  const prev = loadTrophyCollection();
  const nextTotal = prev.totalChicksEarned + Math.max(0, Math.floor(Number(delta) || 0));
  const milestoneIds = [];
  if (nextTotal >= 1) milestoneIds.push('chick_1');
  if (nextTotal >= 3) milestoneIds.push('chick_3');
  if (nextTotal >= 5) milestoneIds.push('chick_5');
  if (nextTotal >= 10) milestoneIds.push('chick_10');
  if (nextTotal >= 20) milestoneIds.push('chick_20');
  return saveTrophyCollection({
    totalChicksEarned: nextTotal,
    unlockedIds: [...prev.unlockedIds, ...milestoneIds]
  });
}

export function loadActiveSessionStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

// ---- Kids Rewards & Theme Persistence (lvup_rewards_v1) ----
function normalizeThemeId(val) {
  return ['default', 'bibi', 'luna', 'paimon'].includes(val) ? val : 'bibi';
}

export function loadRewardsStorage() {
  let rewards = { ...DEFAULT_REWARDS };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REWARDS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        rewards.chicksCollected = Math.max(0, Math.floor(Number(parsed.chicksCollected) || 0));
        rewards.trophiesCount = Math.max(0, Math.floor(Number(parsed.trophiesCount) || 0));
        rewards.selectedTheme = normalizeThemeId(parsed.selectedTheme);
      }
    }
  } catch (_) {
    rewards = { ...DEFAULT_REWARDS };
  }
  return rewards;
}

export function saveRewardsStorage(rewards) {
  try {
    const safe = {
      chicksCollected: Math.max(0, Math.floor(Number(rewards?.chicksCollected) || 0)),
      trophiesCount: Math.max(0, Math.floor(Number(rewards?.trophiesCount) || 0)),
      selectedTheme: normalizeThemeId(rewards?.selectedTheme)
    };
    localStorage.setItem(STORAGE_KEYS.REWARDS, JSON.stringify(safe));
  } catch (_) {}
}

// ---- Export, Copy & Safe Import JSON (lvup_vocab.json) ----
export function serializeVocabJSON(vocabList) {
  return JSON.stringify(vocabList, null, 2);
}

export async function exportVocabJSONFile(vocabList) {
  const jsonStr = serializeVocabJSON(vocabList);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const isTouchMobile = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  if (isTouchMobile && navigator.share && typeof File === 'function') {
    try {
      const file = new File([blob], 'lvup_vocab.json', { type: 'application/json' });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'LVUP! Vocab JSON' });
        return { shared: true, aborted: false, count: vocabList.length };
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return { shared: false, aborted: true, count: vocabList.length };
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lvup_vocab.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { shared: false, aborted: false, count: vocabList.length };
}

export async function copyVocabJSONToClipboard(vocabList) {
  const jsonStr = serializeVocabJSON(vocabList);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    await navigator.clipboard.writeText(jsonStr);
  } else {
    const ta = document.createElement('textarea');
    ta.value = jsonStr;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  return vocabList.length;
}

export function parseImportVocabJSON(rawText) {
  const parsed = JSON.parse(String(rawText || ''));
  if (!Array.isArray(parsed)) {
    throw new Error('File JSON không hợp lệ.');
  }
  const normalized = parsed.map((item, idx) => normalizeVocabItem(item, idx)).filter(Boolean);
  if (!normalized.length) {
    throw new Error('Không có từ hợp lệ.');
  }
  return normalized;
}

export function applyImportedVocab(currentVocab, importedItems, mode) {
  if (mode === 'replace') {
    const seen = new Set();
    const nextVocab = importedItems.filter(it => {
      const k = it.word.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return { vocab: nextVocab, added: nextVocab.length, skipped: 0 };
  }

  const nextVocab = [...currentVocab];
  let added = 0;
  let skipped = 0;
  for (const it of importedItems) {
    if (nextVocab.some(v => v.word.toLowerCase() === it.word.toLowerCase())) {
      skipped++;
    } else {
      nextVocab.unshift(it);
      added++;
    }
  }
  return { vocab: nextVocab, added, skipped };
}
