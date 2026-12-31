// ---- 4Lingo Google Sheets Backend Client, Per-Tab Cache & Offline Sync Queue ----
// Pure ES Module (zero bundler required). Safe fallback when Web App URL is unset.

import { normalizeVocabItem } from './storage.js';

export const SPREADSHEET_ID = '1sXhJxPSfvyf963E7n10Zvey6_Uo9x0ko9qdRZNALoVs';

// Configurable Apps Script Web App URL (paste deployed /exec URL here or set window.VITE_SHEETS_WEBAPP_URL / window.SHEETS_WEBAPP_URL)
export const VITE_SHEETS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxuX28-w6px_Ux0pVXhzAXOiSfOpvJW93yckjK-E9UZvuryJB3QBbAqqCe3W2l9wZtyxw/exec';
export const SHEETS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxuX28-w6px_Ux0pVXhzAXOiSfOpvJW93yckjK-E9UZvuryJB3QBbAqqCe3W2l9wZtyxw/exec';

const CUSTOM_URL_STORAGE_KEY = '4lingo_sheets_webapp_url';
const CACHE_PREFIX = '4lingo_cache_';
const QUEUE_PREFIX = '4lingo_sync_queue_';
const LEVEL_PREFIX = '4lingo_level_';

const LEVEL_RANK_TITLES = [
  'Rookie', 'Sprout', 'Explorer', 'Word Hopper', 'Vocab Builder',
  'Lexicon Scout', 'Phrase Crafter', 'Fluent Runner', 'Syntax Ace', 'Word Master'
];

export const SHEET_COLUMNS = [
  'No.',
  'Keywords',
  'Pronunciation (IPA)',
  'Meanings',
  'Word Family',
  'Contextual Examples',
  'Dictionary',
  'Note',
  'Progress',
  'Categories',
  'Origin & Evidence'
];

export const CHARACTERS = [
  {
    id: 'bo',
    name: 'Bo',
    petName: 'Ferb',
    tab: 'BO',
    theme: 'default',
    accent: '#7AB556',
    softBg: '#EFF9E6',
    border: '#5E983C',
    greeting: 'HI BO!',
    introVi: 'Xin chào Bo! Mình là Ferb, cùng khám phá đại dương mới nào!',
    introEn: "Hi Bo! I'm Ferb — let's explore a new ocean together!",
    subtitle: 'Ếch xanh Ferb'
  },
  {
    id: 'rio',
    name: 'Rio',
    petName: 'Paimon',
    tab: 'RIO',
    theme: 'paimon',
    accent: '#EE964B',
    softBg: '#FFF3E4',
    border: '#D9772B',
    greeting: 'HI RIO!',
    introVi: 'Xin chào Rio! Mình là Paimon, cùng khám phá hành trình mới nào!',
    introEn: "Hi Rio! I'm Paimon — let's start a brand-new adventure!",
    subtitle: 'Khỉ con Paimon'
  },
  {
    id: 'suri',
    name: 'Suri',
    petName: 'Luna',
    tab: 'SURI',
    theme: 'luna',
    accent: '#F08CA8',
    softBg: '#FFF0F5',
    border: '#DB6B8B',
    greeting: 'HI SURI!',
    introVi: 'Xin chào Suri! Mình là Luna, cùng chơi đồ hàng nào!',
    introEn: "Hi Suri! I'm Luna — let's play and learn together!",
    subtitle: 'Mèo hồng Luna'
  },
  {
    id: 'boi',
    name: 'Bối',
    petName: 'BiBi',
    tab: 'BỐI',
    theme: 'bibi',
    accent: '#5F9EF4',
    softBg: '#EDF5FF',
    border: '#3C7CE0',
    greeting: 'HI BỐI!',
    introVi: 'Xin chào Bối! Mình là BiBi, cùng vẽ tranh nào!',
    introEn: "Hi Bối! I'm BiBi — let's draw and learn together!",
    subtitle: 'Gà vàng BiBi'
  }
];

export const ALLOWED_TABS = CHARACTERS.map(c => c.tab);

export function getCharacterByTab(tab) {
  const raw = String(tab || '').trim();
  if (!raw) return null;
  const nfc = typeof raw.normalize === 'function' ? raw.normalize('NFC') : raw;
  const upper = nfc.toUpperCase();
  if (upper === 'BO') return CHARACTERS[0];
  if (upper === 'RIO') return CHARACTERS[1];
  if (upper === 'SURI') return CHARACTERS[2];
  if (upper === 'BỐI' || upper === 'BOI') return CHARACTERS[3];
  return null;
}

// ---- Smart Multi-Format Vocab Parser (Words, Phrases & Full Sentences) ----
function stripLeadingListMarker(text) {
  return String(text || '')
    .replace(/^\s*(?:\d+[\.\)]\s*|[-*•–—]+\s+)/, '')
    .trim();
}

function looksLikeIpaSegment(text) {
  const s = String(text || '').trim();
  return /^\/[^/]+\/$/.test(s) || /^\[[^\]]+\]$/.test(s) || /[əɪʊɔɑæʃʒθðŋˈˌ]/.test(s);
}

function looksLikeVietnameseOrNonAscii(text) {
  return /[^\x00-\x7F]/.test(String(text || ''));
}

function looksLikeSentenceSegment(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  if (/[.?!…]$/.test(s)) return true;
  const clauses = s.split(/[,，]/).map(c => c.trim()).filter(Boolean);
  if (clauses.some(c => c.split(/\s+/).filter(Boolean).length > 4)) return true;
  return false;
}

function parseSingleSegment(rawSegment, fallbackLang = 'en') {
  const cleaned = stripLeadingListMarker(rawSegment);
  if (!cleaned) return null;

  let wordPart = cleaned;
  let manualMeaning = '';
  let manualIpa = '';

  // Support "word: meaning" or "word - meaning" when not a plain sentence
  const colonIdx = cleaned.indexOf(':') > 0 ? cleaned.indexOf(':') : cleaned.indexOf('：');
  const dashMatch = cleaned.match(/\s+[–—-]\s+/);
  if (colonIdx > 0 && !looksLikeSentenceSegment(cleaned.slice(0, colonIdx))) {
    wordPart = cleaned.slice(0, colonIdx);
    manualMeaning = cleaned.slice(colonIdx + 1).trim();
  } else if (dashMatch && dashMatch.index > 0 && !looksLikeSentenceSegment(cleaned.slice(0, dashMatch.index))) {
    wordPart = cleaned.slice(0, dashMatch.index);
    manualMeaning = cleaned.slice(dashMatch.index + dashMatch[0].length).trim();
  }

  // Optional inline IPA in parentheses or brackets
  const parenMatch = wordPart.match(/[\(\[]([^\)\]]+)[\)\]]/);
  if (parenMatch) {
    manualIpa = parenMatch[1].trim();
    wordPart = wordPart.replace(parenMatch[0], '').trim();
  }

  const word = stripLeadingListMarker(wordPart)
    .replace(/[’‘`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  if (!word) return null;
  return {
    word,
    manualIpa: manualIpa.trim(),
    manualMeaning: manualMeaning.trim(),
    lang: fallbackLang || 'en'
  };
}

/**
 * Smart Multi-Format Parser for 4Lingo mobile input:
 * - Always splits by newlines (\r?\n), semicolons (;), tabs (\t), and pipes (|)
 * - Preserves pipe-delimited metadata (e.g. "word | /ipa/ | meaning" or "word | meaning")
 * - Smart comma handling: keeps sentences intact (ending with . ? ! or any clause > 4 words),
 *   otherwise splits short comma-separated lists ("apple, banana, ice cream")
 * - Strips leading list markers (-, *, •, 1., 1)) without stripping sentence punctuation
 * - Trims whitespace, ignores empty entries, deduplicates case-insensitively within batch
 */
export function parseSmartVocabInput(rawText, fallbackLang = 'en') {
  const lines = String(rawText || '').split(/\r?\n/);
  const parsed = [];
  const seen = new Set();

  const pushEntry = (entry) => {
    if (!entry || !entry.word) return;
    const key = entry.word.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    parsed.push({
      word: entry.word.trim(),
      manualIpa: String(entry.manualIpa || '').trim(),
      manualMeaning: String(entry.manualMeaning || '').trim(),
      lang: entry.lang || fallbackLang || 'en'
    });
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Split by semicolons and tabs first
    const primaryParts = line.split(/[;\t]+/).map(p => p.trim()).filter(Boolean);

    for (const part of primaryParts) {
      if (part.includes('|')) {
        const pipeParts = part.split('|').map(p => p.trim()).filter(Boolean);
        if (!pipeParts.length) continue;

        // Detect pipe-delimited metadata: "word | ipa | meaning" or "word | meaning/ipa"
        const hasIpaAt1 = pipeParts.length >= 2 && looksLikeIpaSegment(pipeParts[1]);
        const hasMeaningAt1 = pipeParts.length === 2 && looksLikeVietnameseOrNonAscii(pipeParts[1]);
        const hasMeta3 = pipeParts.length === 3 && (hasIpaAt1 || looksLikeVietnameseOrNonAscii(pipeParts[2]));

        if (hasMeta3) {
          const head = parseSingleSegment(pipeParts[0], fallbackLang);
          if (head) {
            head.manualIpa = head.manualIpa || pipeParts[1];
            head.manualMeaning = head.manualMeaning || pipeParts[2];
            pushEntry(head);
          }
          continue;
        }
        if (hasIpaAt1 || hasMeaningAt1) {
          const head = parseSingleSegment(pipeParts[0], fallbackLang);
          if (head) {
            if (hasIpaAt1) head.manualIpa = head.manualIpa || pipeParts[1];
            else head.manualMeaning = head.manualMeaning || pipeParts[1];
            pushEntry(head);
          }
          continue;
        }

        // Otherwise treat pipes as horizontal list separators
        for (const pSeg of pipeParts) {
          if (looksLikeSentenceSegment(pSeg)) {
            pushEntry(parseSingleSegment(pSeg, fallbackLang));
          } else {
            pSeg.split(/[,，]/).forEach(sub => pushEntry(parseSingleSegment(sub, fallbackLang)));
          }
        }
        continue;
      }

      // Smart comma handling on non-pipe segments
      if (looksLikeSentenceSegment(part)) {
        pushEntry(parseSingleSegment(part, fallbackLang));
      } else {
        part.split(/[,，]/).forEach(sub => pushEntry(parseSingleSegment(sub, fallbackLang)));
      }
    }
  }

  return parsed;
}

export function getCharacterByTheme(theme) {
  return CHARACTERS.find(c => c.theme === theme) || CHARACTERS[3];
}

export function getCharacterById(id) {
  const raw = String(id || '').trim();
  if (!raw) return null;
  const key = (typeof raw.normalize === 'function' ? raw.normalize('NFC') : raw).toLowerCase();
  return CHARACTERS.find(c => c.id === key || c.tab.normalize('NFC').toLowerCase() === key) || null;
}

export function getSheetsWebAppUrl() {
  try {
    if (typeof window !== 'undefined') {
      const winUrl = String(window.VITE_SHEETS_WEBAPP_URL || window.SHEETS_WEBAPP_URL || '').trim();
      if (winUrl) return winUrl;
    }
  } catch (_) {}
  try {
    const stored = String(localStorage.getItem(CUSTOM_URL_STORAGE_KEY) || '').trim();
    if (stored) return stored;
  } catch (_) {}
  return String(VITE_SHEETS_WEBAPP_URL || SHEETS_WEBAPP_URL || '').trim();
}

export function setSheetsWebAppUrl(url) {
  const clean = String(url || '').trim();
  try {
    if (clean) localStorage.setItem(CUSTOM_URL_STORAGE_KEY, clean);
    else localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
  } catch (_) {}
  return clean;
}

export function isSheetsSyncConfigured() {
  const url = getSheetsWebAppUrl();
  return Boolean(url && /^https?:\/\//i.test(url));
}

export function getTabCacheKey(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) throw new Error(`Invalid character tab for cache key: "${tab}"`);
  return `${CACHE_PREFIX}${ch.tab}`;
}

export function getTabQueueKey(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) throw new Error(`Invalid character tab for queue key: "${tab}"`);
  return `${QUEUE_PREFIX}${ch.tab}`;
}

export function getTabLevelKey(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) throw new Error(`Invalid character tab for level key: "${tab}"`);
  return `${LEVEL_PREFIX}${ch.tab}`;
}

// ---- Persistent Per-Character Level & XP Progression (Always starts at Lv. 1 / 0 XP) ----
export function computeLevelFromXp(rawXp = 0) {
  const xp = Math.max(0, Math.floor(Number(rawXp) || 0));
  let lv = 1;
  let remainingXp = xp;
  // Smooth threshold curve: Lv.1->2: 50 XP, Lv.2->3: 75 XP, Lv.3->4: 100 XP (+25 XP per level)
  while (lv < 99) {
    const needed = 50 + (lv - 1) * 25;
    if (remainingXp < needed) {
      const pct = Math.min(100, Math.max(0, Math.round((remainingXp / needed) * 100)));
      const rankTitle = LEVEL_RANK_TITLES[Math.min(LEVEL_RANK_TITLES.length - 1, lv - 1)];
      return {
        lv,
        level: lv,
        xp,
        totalPoints: xp,
        currentLevelXp: remainingXp,
        nextLevelXp: needed,
        pct,
        remaining: Math.max(0, needed - remainingXp),
        label: `Lv. ${lv} ${rankTitle}`
      };
    }
    remainingXp -= needed;
    lv += 1;
  }
  return {
    lv: 99,
    level: 99,
    xp,
    totalPoints: xp,
    currentLevelXp: 0,
    nextLevelXp: 0,
    pct: 100,
    remaining: 0,
    label: `Lv. 99 ${LEVEL_RANK_TITLES[LEVEL_RANK_TITLES.length - 1]}`
  };
}

export function readCharacterLevel(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) return { tab: '', xp: 0, level: 1, updatedAt: 0, syncedAt: 0 };
  const safeTab = ch.tab;
  const fallback = { tab: safeTab, xp: 0, level: 1, updatedAt: 0, syncedAt: 0 };
  try {
    const raw = localStorage.getItem(getTabLevelKey(safeTab));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const xp = Math.max(0, Math.floor(Number(parsed.xp) || 0));
    const info = computeLevelFromXp(xp);
    return {
      tab: safeTab,
      xp,
      level: info.level,
      updatedAt: Number(parsed.updatedAt) || 0,
      syncedAt: Number(parsed.syncedAt) || 0
    };
  } catch (_) {
    return fallback;
  }
}

export function writeCharacterLevel(tab, data = {}) {
  const ch = getCharacterByTab(tab);
  if (!ch) return { ...computeLevelFromXp(0), tab: '', xp: 0, level: 1, updatedAt: 0, syncedAt: 0 };
  const safeTab = ch.tab;
  const prev = readCharacterLevel(safeTab);
  const xp = Math.max(0, Math.floor(Number(data.xp !== undefined ? data.xp : prev.xp) || 0));
  const info = computeLevelFromXp(xp);
  const payload = {
    tab: safeTab,
    xp,
    level: info.level,
    updatedAt: data.updatedAt !== undefined ? Number(data.updatedAt) || Date.now() : Date.now(),
    syncedAt: data.syncedAt !== undefined ? Number(data.syncedAt) || 0 : prev.syncedAt
  };
  try {
    localStorage.setItem(getTabLevelKey(safeTab), JSON.stringify(payload));
  } catch (_) {}
  return { ...info, ...payload };
}

export function getCharacterLevelInfo(tab) {
  const stored = readCharacterLevel(tab);
  return { ...computeLevelFromXp(stored.xp), ...stored };
}

export function awardCharacterXp(tab, deltaXp = 0) {
  const ch = getCharacterByTab(tab);
  if (!ch) return { ...computeLevelFromXp(0), tab: '', xp: 0, level: 1, prevLevel: 1, leveledUp: false };
  const safeTab = ch.tab;
  const add = Math.max(0, Math.floor(Number(deltaXp) || 0));
  const prev = readCharacterLevel(safeTab);
  if (add <= 0) {
    return { ...computeLevelFromXp(prev.xp), ...prev, prevLevel: prev.level, leveledUp: false };
  }
  const next = writeCharacterLevel(safeTab, { xp: prev.xp + add, updatedAt: Date.now() });
  enqueueTabSync(safeTab, 'updateLevel', {
    level: next.level,
    xp: next.xp,
    updatedAt: next.updatedAt
  });
  return {
    ...next,
    prevLevel: prev.level,
    leveledUp: next.level > prev.level
  };
}

// ---- Progress Encoding / Decoding (Sheet "Progress" column <-> 4Lingo SRS) ----
export function parseSheetProgress(rawProgress) {
  const s = String(rawProgress || '').trim();
  const base = { srs: 1, intervalDays: 0, easeFactor: 2.5, wrongCount: 0, nextReviewAt: 0 };
  if (!s) return base;

  // Format: "S3 | int:3d | ef:2.5 | next:1735600000000 | err:1" or simple "S3" / "Mastered"
  const sMatch = s.match(/\bS([1-5])\b/i);
  if (sMatch) base.srs = Number(sMatch[1]);
  else if (/master|thuộc|done/i.test(s)) base.srs = 5;
  else if (/good|ổn|review/i.test(s)) base.srs = 3;
  else if (/learning|học/i.test(s)) base.srs = 2;

  const intMatch = s.match(/int:([0-9.]+)/i);
  if (intMatch) base.intervalDays = Number(intMatch[1]) || 0;

  const efMatch = s.match(/ef:([0-9.]+)/i);
  if (efMatch) base.easeFactor = Math.max(1.3, Number(efMatch[1]) || 2.5);

  const nextMatch = s.match(/next:(\d+)/i);
  if (nextMatch) base.nextReviewAt = Number(nextMatch[1]) || 0;

  const errMatch = s.match(/err:(\d+)/i);
  if (errMatch) base.wrongCount = Number(errMatch[1]) || 0;

  return base;
}

export function formatSheetProgress(item) {
  const srs = Math.min(5, Math.max(1, Number(item?.srs) || 1));
  const intDays = Number.isFinite(Number(item?.intervalDays)) ? Number(item.intervalDays) : 0;
  const ef = Number.isFinite(Number(item?.easeFactor)) ? Number(item.easeFactor).toFixed(2) : '2.50';
  const next = Number(item?.nextReviewAt ?? item?.nextReview) || 0;
  const err = Math.max(0, Number(item?.wrongCount) || 0);
  return `S${srs} | int:${intDays}d | ef:${ef} | next:${next} | err:${err}`;
}

export function sheetRowToVocabItem(row, idx = 0) {
  if (!row || typeof row !== 'object') return null;
  const word = String(row.keywords || row.word || '').trim();
  if (!word) return null;
  const prog = parseSheetProgress(row.progress);
  const tag = String(row.categories || row.tag || '').trim();
  const isKids = /kid|starter|mover|flyer|l1|basic|suri|bối|rio|bo/i.test(tag);
  const normalized = normalizeVocabItem({
    id: row.id || (100000 + (Number(row.sheetRow) || idx + 3) * 17),
    word,
    ipa: String(row.ipa || '').trim(),
    meaning: String(row.meanings || row.meaning || '').trim() || 'Chưa có nghĩa',
    example: String(row.contextualExamples || row.example || '').trim(),
    level: isKids ? 'KIDS' : 'ADULT',
    srs: prog.srs,
    nextReview: prog.nextReviewAt,
    nextReviewAt: prog.nextReviewAt,
    intervalDays: prog.intervalDays,
    easeFactor: prog.easeFactor,
    wrongCount: prog.wrongCount,
    tag
  }, idx);

  if (!normalized) return null;
  return {
    ...normalized,
    sheetNo: row.no ?? (idx + 1),
    sheetRow: row.sheetRow || null,
    wordFamily: String(row.wordFamily || '').trim(),
    dictionary: String(row.dictionary || '').trim(),
    note: String(row.note || '').trim(),
    originEvidence: String(row.originEvidence || '').trim(),
    progressRaw: String(row.progress || '').trim()
  };
}

export function vocabItemToSheetPayload(item) {
  if (!item || !item.word) return null;
  return {
    no: item.sheetNo ?? '',
    keywords: String(item.word || '').trim(),
    ipa: String(item.ipa || '').trim(),
    meanings: String(item.meaning || '').trim(),
    wordFamily: String(item.wordFamily || '').trim(),
    contextualExamples: String(item.example || '').trim(),
    dictionary: String(item.dictionary || '').trim(),
    note: String(item.note || '').trim(),
    progress: formatSheetProgress(item),
    categories: String(item.tag || '').trim(),
    originEvidence: String(item.originEvidence || '').trim()
  };
}

// ---- Per-Character LocalStorage Cache (4lingo_cache_<TAB>) ----
export function readTabCache(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) return null;
  const key = getTabCacheKey(ch.tab);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    // Reject any cache payload whose stored tab tag mismatches the requested tab
    if (parsed.tab && getCharacterByTab(parsed.tab)?.tab !== ch.tab) return null;
    return {
      tab: ch.tab,
      updatedAt: Number(parsed.updatedAt) || 0,
      syncedAt: Number(parsed.syncedAt) || 0,
      items: parsed.items
    };
  } catch (_) {
    return null;
  }
}

export function writeTabCache(tab, items, { syncedAt } = {}) {
  const ch = getCharacterByTab(tab);
  if (!ch) return null;
  const safeTab = ch.tab;
  const prev = readTabCache(safeTab);
  const payload = {
    tab: safeTab,
    updatedAt: Date.now(),
    syncedAt: syncedAt !== undefined ? syncedAt : (prev ? prev.syncedAt : 0),
    items: Array.isArray(items) ? items : []
  };
  try {
    localStorage.setItem(getTabCacheKey(safeTab), JSON.stringify(payload));
  } catch (_) {}
  return payload;
}

export function getTabCachedCount(tab) {
  const cached = readTabCache(tab);
  return cached ? cached.items.length : null;
}

// ---- Pending Sync Queue per Character Tab ----
export function readPendingQueue(tab) {
  const key = getTabQueueKey(tab);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function writePendingQueue(tab, queue) {
  const key = getTabQueueKey(tab);
  try {
    if (!queue || !queue.length) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(queue));
  } catch (_) {}
}

export function enqueueTabSync(tab, action, payload) {
  const ch = getCharacterByTab(tab);
  if (!ch || !payload) return [];
  const safeTab = ch.tab;

  const queue = readPendingQueue(safeTab);
  const kwKey = String(payload.keywords || payload.keyword || payload.word || '').trim().toLowerCase();

  let filtered;
  if (action === 'updateLevel') {
    filtered = queue.filter(entry => entry.action !== 'updateLevel');
  } else if (action === 'delete' && kwKey) {
    // Deleting a word supersedes any queued append/upsert/progress/delete for that exact word
    filtered = queue.filter(entry => {
      const ek = String(entry?.payload?.keywords || entry?.payload?.keyword || entry?.payload?.word || '').trim().toLowerCase();
      return ek !== kwKey;
    });
  } else if ((action === 'append' || action === 'upsertWord') && kwKey) {
    // Adding/upserting supersedes any prior queued delete/append/upsert for that exact word
    filtered = queue.filter(entry => {
      const ek = String(entry?.payload?.keywords || entry?.payload?.keyword || entry?.payload?.word || '').trim().toLowerCase();
      return !(ek === kwKey && (entry.action === action || entry.action === 'delete'));
    });
  } else if (kwKey) {
    filtered = queue.filter(entry => {
      const ek = String(entry?.payload?.keywords || entry?.payload?.keyword || entry?.payload?.word || '').trim().toLowerCase();
      return !(entry.action === action && ek === kwKey);
    });
  } else {
    filtered = queue;
  }

  filtered.push({
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    tab: safeTab,
    action,
    payload,
    createdAt: Date.now()
  });

  writePendingQueue(safeTab, filtered);
  return filtered;
}

// ---- Network Calls (Apps Script Web App doGet / doPost) ----
export async function fetchSheetTab(tab, { timeoutMs = 12000 } = {}) {
  const url = getSheetsWebAppUrl();
  if (!isSheetsSyncConfigured()) {
    return { ok: false, unconfigured: true, error: 'SHEETS_WEBAPP_URL not configured' };
  }
  const ch = getCharacterByTab(tab);
  if (!ch) {
    return { ok: false, error: `Invalid tab: ${tab}` };
  }
  const safeTab = ch.tab;
  const sep = url.includes('?') ? '&' : '?';
  const endpoint = `${url}${sep}action=getTab&tab=${encodeURIComponent(safeTab)}`;

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    if (!data || data.ok === false) {
      return { ok: false, error: data?.error || 'Invalid Apps Script response' };
    }
    const rows = Array.isArray(data.rows) ? data.rows : [];
    const items = rows.map((r, i) => sheetRowToVocabItem(r, i)).filter(Boolean);
    return {
      ok: true,
      tab: safeTab,
      items,
      levelMeta: data.levelMeta && typeof data.levelMeta === 'object' ? data.levelMeta : null,
      fetchedAt: Date.now()
    };
  } catch (err) {
    return { ok: false, offline: typeof navigator !== 'undefined' && navigator.onLine === false, error: String(err?.message || err) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function postSheetAction(tab, action, bodyExtra, { timeoutMs = 12000 } = {}) {
  const url = getSheetsWebAppUrl();
  if (!isSheetsSyncConfigured()) {
    return { ok: false, unconfigured: true, error: 'SHEETS_WEBAPP_URL not configured' };
  }
  const ch = getCharacterByTab(tab);
  if (!ch) {
    return { ok: false, error: `Invalid tab: ${tab}` };
  }
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    // Use text/plain to avoid CORS preflight with Google Apps Script Web Apps
    const res = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, tab: ch.tab, ...bodyExtra }),
      signal: ctrl ? ctrl.signal : undefined
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    const data = await res.json();
    if (!data || data.ok === false) {
      return { ok: false, error: data?.error || 'Sync failed' };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, offline: typeof navigator !== 'undefined' && navigator.onLine === false, error: String(err?.message || err) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function appendTabVocab(tab, items) {
  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
  if (!list.length) return { ok: true, inserted: 0 };
  return postSheetAction(tab, 'append', { items: list });
}

export async function deleteTabVocab(tab, words) {
  const list = (Array.isArray(words) ? words : [words])
    .map(w => (typeof w === 'string' ? w.trim() : String(w?.keywords || w?.word || '').trim()))
    .filter(Boolean);
  if (!list.length) return { ok: true, deleted: 0 };
  return postSheetAction(tab, 'delete', { words: list });
}

export async function flushPendingSync(tab) {
  const ch = getCharacterByTab(tab);
  if (!ch) return { ok: false, flushed: 0, remaining: 0 };
  const safeTab = ch.tab;
  const queue = readPendingQueue(safeTab);
  if (!queue.length) {
    return { ok: true, flushed: 0, remaining: 0 };
  }
  if (!isSheetsSyncConfigured()) {
    return { ok: false, unconfigured: true, flushed: 0, remaining: queue.length };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, offline: true, flushed: 0, remaining: queue.length };
  }

  const appendEntries = [];
  const deleteEntries = [];
  const upsertWords = [];
  const progressUpdates = [];
  const levelUpdates = [];
  const otherEntries = [];

  for (const entry of queue) {
    if (entry.action === 'append' && entry.payload) appendEntries.push(entry);
    else if (entry.action === 'delete' && entry.payload) deleteEntries.push(entry);
    else if (entry.action === 'upsertWord' && entry.payload) upsertWords.push(entry);
    else if (entry.action === 'updateProgress' && entry.payload) progressUpdates.push(entry);
    else if (entry.action === 'updateLevel' && entry.payload) levelUpdates.push(entry);
    else otherEntries.push(entry);
  }

  let flushed = 0;
  const remaining = [...otherEntries];

  if (deleteEntries.length > 0) {
    const res = await deleteTabVocab(safeTab, deleteEntries.map(e => e.payload));
    if (res.ok) flushed += deleteEntries.length;
    else remaining.push(...deleteEntries);
  }

  if (appendEntries.length > 0) {
    const res = await appendTabVocab(safeTab, appendEntries.map(e => e.payload));
    if (res.ok) flushed += appendEntries.length;
    else remaining.push(...appendEntries);
  }

  if (upsertWords.length > 0) {
    const res = await postSheetAction(safeTab, 'upsertWord', {
      words: upsertWords.map(e => e.payload)
    });
    if (res.ok) flushed += upsertWords.length;
    else remaining.push(...upsertWords);
  }

  if (progressUpdates.length > 0) {
    const res = await postSheetAction(safeTab, 'updateProgress', {
      updates: progressUpdates.map(e => e.payload)
    });
    if (res.ok) flushed += progressUpdates.length;
    else remaining.push(...progressUpdates);
  }

  if (levelUpdates.length > 0) {
    const latest = levelUpdates[levelUpdates.length - 1];
    const res = await postSheetAction(safeTab, 'updateLevel', {
      level: latest.payload.level,
      xp: latest.payload.xp,
      updatedAt: latest.payload.updatedAt
    });
    if (res.ok) {
      flushed += levelUpdates.length;
      writeCharacterLevel(safeTab, { xp: latest.payload.xp, syncedAt: Date.now() });
    } else {
      remaining.push(latest);
    }
  }

  writePendingQueue(safeTab, remaining);
  return {
    ok: remaining.length === 0,
    flushed,
    remaining: remaining.length
  };
}

// Merge remote sheet items with local items without losing unsynced local words or reviving deleted words
export function mergeRemoteWithLocal(remoteItems, localItems, pendingQueue = []) {
  const localMap = new Map();
  for (const it of (localItems || [])) {
    if (it && it.word) localMap.set(it.word.toLowerCase(), it);
  }
  const pendingKeywords = new Set();
  const pendingDeletes = new Set();
  for (const e of (pendingQueue || [])) {
    const k = String(e?.payload?.keywords || e?.payload?.keyword || e?.payload?.word || '').trim().toLowerCase();
    if (!k) continue;
    if (e.action === 'delete') pendingDeletes.add(k);
    else pendingKeywords.add(k);
  }

  const merged = [];
  const seen = new Set();

  for (const remote of (remoteItems || [])) {
    const key = remote.word.toLowerCase();
    if (pendingDeletes.has(key)) continue;
    seen.add(key);
    const local = localMap.get(key);
    if (!local) {
      merged.push(remote);
    } else if (pendingKeywords.has(key)) {
      // Pending local edit/progress wins until flushed
      merged.push({ ...remote, ...local });
    } else {
      // Keep remote copy/metadata, preserve local SRS if local has newer nextReviewAt
      const localNr = Number(local.nextReviewAt ?? local.nextReview) || 0;
      const remoteNr = Number(remote.nextReviewAt ?? remote.nextReview) || 0;
      const useLocalSrs = localNr > remoteNr;
      merged.push({
        ...local,
        ...remote,
        id: local.id || remote.id,
        srs: useLocalSrs ? local.srs : remote.srs,
        intervalDays: useLocalSrs ? local.intervalDays : remote.intervalDays,
        easeFactor: useLocalSrs ? local.easeFactor : remote.easeFactor,
        nextReview: useLocalSrs ? local.nextReview : remote.nextReview,
        nextReviewAt: useLocalSrs ? local.nextReviewAt : remote.nextReviewAt,
        wrongCount: useLocalSrs ? local.wrongCount : remote.wrongCount,
        wrongStreak: useLocalSrs ? local.wrongStreak : (remote.wrongStreak || 0)
      });
    }
  }

  // Keep any locally-added words that are still pending upload
  for (const local of (localItems || [])) {
    const key = local?.word?.toLowerCase();
    if (key && !seen.has(key) && pendingKeywords.has(key) && !pendingDeletes.has(key)) {
      merged.unshift(local);
      seen.add(key);
    }
  }

  return merged;
}

export async function syncCharacterTab(tab, localItems = []) {
  const ch = getCharacterByTab(tab);
  if (!ch) return { ok: false, status: 'invalid-tab' };
  const safeTab = ch.tab;

  if (!isSheetsSyncConfigured()) {
    return {
      ok: false,
      status: 'local-only',
      unconfigured: true,
      pendingCount: readPendingQueue(safeTab).length
    };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      status: 'offline',
      offline: true,
      pendingCount: readPendingQueue(safeTab).length
    };
  }

  const flushRes = await flushPendingSync(safeTab);
  const fetchRes = await fetchSheetTab(safeTab);
  if (!fetchRes.ok) {
    return {
      ok: false,
      status: fetchRes.offline ? 'offline' : 'error',
      error: fetchRes.error,
      pendingCount: readPendingQueue(safeTab).length
    };
  }

  const remainingQueue = readPendingQueue(safeTab);
  const merged = mergeRemoteWithLocal(fetchRes.items, localItems, remainingQueue);
  writeTabCache(safeTab, merged, { syncedAt: Date.now() });

  // Merge remote level metadata non-destructively (highest XP wins; never breaks sheet columns)
  if (fetchRes.levelMeta) {
    const localLv = readCharacterLevel(safeTab);
    const remoteXp = Math.max(0, Math.floor(Number(fetchRes.levelMeta.xp) || 0));
    if (remoteXp > localLv.xp) {
      writeCharacterLevel(safeTab, { xp: remoteXp, syncedAt: Date.now() });
    }
  }

  return {
    ok: true,
    status: 'synced',
    tab: safeTab,
    items: merged,
    levelInfo: getCharacterLevelInfo(safeTab),
    flushed: flushRes.flushed || 0,
    pendingCount: remainingQueue.length,
    syncedAt: Date.now()
  };
}
