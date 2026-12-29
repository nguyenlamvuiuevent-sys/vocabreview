// ---- Static Constants, Seed Vocabulary & Pure Language Helpers ----

export const STORAGE_KEYS = {
  PROFILE: 'lvup_profile_v1',
  VOCAB: 'mochinook_vocab_v2',
  SESSION: 'lvup_active_session_v1',
  AUTO_NEXT: 'lvup_auto_next_v1',
  REWARDS: 'lvup_rewards_v1',
  STREAK: 'lvup_streak_v1'
};

export const DEFAULT_REWARDS = {
  chicksCollected: 0,
  trophiesCount: 0,
  selectedTheme: 'bibi' // 'bibi' | 'luna'
};

export const MAX_RETRIES_PER_WORD = 99;

// Seed Data (100% preserved original words + default SRS/tag/icon fields — zero Unicode emojis)
export const SEED = [
  { id: 1, word: 'Vacancy', ipa: '/ˈveɪkənsi/', meaning: 'vị trí trống', example: 'There is an open vacancy in our design team.', level: 'ADULT', srs: 1, nextReview: 0, tag: 'TOEIC / Work', icon: '' },
  { id: 2, word: 'Applicant', ipa: '/ˈæplɪkənt/', meaning: 'người nộp đơn', example: 'Every applicant must submit a portfolio by Friday.', level: 'ADULT', srs: 1, nextReview: 0, tag: 'TOEIC / Work', icon: '' },
  { id: 3, word: 'Eligible', ipa: '/ˈelɪdʒəbl/', meaning: 'đủ điều kiện', example: 'Students with full attendance are eligible for the bonus.', level: 'ADULT', srs: 1, nextReview: 0, tag: 'TOEIC / Work', icon: '' },
  { id: 4, word: 'Qualified', ipa: '/ˈkwɒlɪfaɪd/', meaning: 'đủ năng lực', example: 'She is well qualified for the project lead role.', level: 'ADULT', srs: 1, nextReview: 0, tag: 'TOEIC / Work', icon: '' },
  { id: 5, word: 'Achievement', ipa: '/əˈtʃiːvmənt/', meaning: 'thành tựu', example: 'Finishing the marathon was a proud achievement.', level: 'ADULT', srs: 1, nextReview: 0, tag: 'TOEIC / Work', icon: '' },
  { id: 6, word: 'Puppy', ipa: '/ˈpʌpi/', meaning: 'chú cún con', example: 'A tiny puppy wags its tail.', level: 'KIDS', srs: 1, nextReview: 0, tag: 'Kids L1', icon: '' },
  { id: 7, word: 'Rainbow', ipa: '/ˈreɪnbəʊ/', meaning: 'cầu vồng', example: 'A bright rainbow shines after the rain.', level: 'KIDS', srs: 1, nextReview: 0, tag: 'Kids L1', icon: '' },
  { id: 8, word: 'Cookie', ipa: '/ˈkʊki/', meaning: 'bánh quy', example: 'I share a sweet cookie with my friend.', level: 'KIDS', srs: 1, nextReview: 0, tag: 'Kids L1', icon: '' }
];

export const RANKS = [
  'Rookie', 'Sprout', 'Explorer', 'Word Hopper', 'Vocab Builder',
  'Lexicon Scout', 'Phrase Crafter', 'Fluent Runner', 'Syntax Ace', 'Word Master'
];

export const KEYS = ['Q', 'W', 'E', 'R'];

// Golden-time SRS intervals (ms): S1=10m, S2=1d, S3=3d, S4=7d, S5=14d (30d when mastering S5 again)
export const SRS_INTERVALS_MS = {
  1: 10 * 60 * 1000,
  2: 1 * 24 * 60 * 60 * 1000,
  3: 3 * 24 * 60 * 60 * 1000,
  4: 7 * 24 * 60 * 60 * 1000,
  5: 14 * 24 * 60 * 60 * 1000,
  6: 30 * 24 * 60 * 60 * 1000
};

// Unified Editorial Inline SVG Icons (viewBox="0 0 24 24", stroke-width="2.2")
export const SVG_ICONS = {
  fallbackWord: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 9h6"/><path d="M9 13h4"/></svg>`,
  speaker: (sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  mic: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>`,
  stop: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>`,
  check: `<svg class="fb-check-draw" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path pathLength="1" d="M20 6 9 17l-5-5"/></svg>`,
  cross: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
  spark: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/></svg>`,
  alert: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>`,
  chick: (sz = 18) => `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M14.5 6.5c0-2 1.8-3.2 3-2.2.8.7.6 2-.2 2.7 1.3-.9 2.9-.2 2.7 1.2-.2 1.2-1.4 1.6-2.5 1.5" fill="#FFD84D" stroke="#4A3B1F" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="16" cy="18.5" rx="9.5" ry="9" fill="#FFE869" stroke="#4A3B1F" stroke-width="2"/><path d="M6.5 18.5c-2.2-.8-2.6 2.8-.4 4" fill="#FFD84D" stroke="#4A3B1F" stroke-width="1.8" stroke-linecap="round"/><path d="M25.5 18.5c2.2-.8 2.6 2.8.4 4" fill="#FFD84D" stroke="#4A3B1F" stroke-width="1.8" stroke-linecap="round"/><circle cx="12.5" cy="16.2" r="1.5" fill="#4A3B1F"/><circle cx="19.5" cy="16.2" r="1.5" fill="#4A3B1F"/><ellipse cx="10.2" cy="18.5" rx="1.6" ry="1" fill="#FF9EC7" opacity="0.75"/><ellipse cx="21.8" cy="18.5" rx="1.6" ry="1" fill="#FF9EC7" opacity="0.75"/><path d="M14.2 18.2L16 20.6L17.8 18.2Z" fill="#FF8A2B" stroke="#4A3B1F" stroke-width="1.5" stroke-linejoin="round"/><path d="M13 27.3v2.2M19 27.3v2.2" stroke="#FF8A2B" stroke-width="2" stroke-linecap="round"/></svg>`,
  trophy: (sz = 18) => `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 7H5.5a2 2 0 0 0-2 2v1.5A5.5 5.5 0 0 0 9 16" stroke="#4A3B1F" stroke-width="2" stroke-linecap="round"/><path d="M23 7h3.5a2 2 0 0 1 2 2v1.5A5.5 5.5 0 0 1 23 16" stroke="#4A3B1F" stroke-width="2" stroke-linecap="round"/><path d="M9 5.5h14v7.5a7 7 0 0 1-14 0V5.5Z" fill="#FFD84D" stroke="#4A3B1F" stroke-width="2" stroke-linejoin="round"/><path d="M16 19.8v4.7" stroke="#4A3B1F" stroke-width="2.2" stroke-linecap="round"/><path d="M11 26.5h10l-1-2.5h-8l-1 2.5Z" fill="#F59E0B" stroke="#4A3B1F" stroke-width="2" stroke-linejoin="round"/><path d="M16 8.5l1 2.1 2.3.3-1.7 1.6.4 2.3L16 13.7l-2 1.1.4-2.3-1.7-1.6 2.3-.3 1-2.1Z" fill="#FFFDF0"/></svg>`,
  bow: (sz = 22) => `<svg width="${sz}" height="${sz}" viewBox="0 0 36 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M17 12C12 5 4 4 3 11c-1 6 6 9 14 2Z" fill="#FF9EC7" stroke="#2B1B24" stroke-width="2" stroke-linejoin="round"/><path d="M19 12c5-7 13-8 14-1 1 6-6 9-14 2Z" fill="#FF9EC7" stroke="#2B1B24" stroke-width="2" stroke-linejoin="round"/><circle cx="18" cy="12.5" r="3.4" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2"/></svg>`,
  sun: (sz = 24) => `<svg width="${sz}" height="${sz}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="16" cy="16" r="6.5" fill="#FFE869" stroke="#2B1B24" stroke-width="2"/><path d="M16 3.5v3M16 25.5v3M3.5 16h3M25.5 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M24.8 7.2l-2.1 2.1M9.3 22.7l-2.1 2.1" stroke="#FF9E1B" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  cloud: (sz = 34) => `<svg width="${sz}" height="${Math.round(sz * 0.65)}" viewBox="0 0 44 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 24h21a7 7 0 0 0 1.4-13.86A9.5 9.5 0 0 0 16 7.5a7.5 7.5 0 0 0-7.2 5.4A5.8 5.8 0 0 0 12 24Z" fill="#FFFFFF" stroke="#FF9EC7" stroke-width="2" stroke-linejoin="round"/></svg>`
};

export const DEFAULT_PROFILE = {
  name: 'Lâm Vũ',
  quote: 'Everyday is a chance to try again',
  xp: 0,
  streakCount: 0,
  lastStudyDate: '',
  dailyGoal: 20,
  dailyGoalMode: 'questions',
  dailyDone: 0,
  dailyDoneDate: '',
  heartsMode: true,
  kidMode: false,
  soundEnabled: true,
  langFilter: 'ALL',
  ttsAccent: 'US'
};

export const isCjk = (s = '') => /[\u3400-\u9fff\uf900-\ufaff]/.test(String(s));
