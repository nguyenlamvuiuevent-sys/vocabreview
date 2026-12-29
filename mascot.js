// ---- Global Persistent 60fps 10-Layer Frog Mascot ----
// Explicit Rigging (#frog-ripple, #frog-shadow, #frog-lotus, #frog-body, #frog-belly, #frog-hands, #frog-eyes/#frog-pupils/#frog-eyelids, #frog-mouth, #frog-blush, #frog-fx)
// Phase-shifted Follow-Through Physics, Spring Squash & Stretch, 10 Expression States, Safe Desktop/Mobile Eye-Tracking, Randomized Idle Life & Typewriter Lip-Sync
import { sfxRibbit } from './audio.js';
import { renderBibiMascot, renderLunaMascot, renderPaimonMascot, BIBI_LINES, LUNA_LINES, PAIMON_LINES } from './mascots-kids.js';

let activeMascotTheme = 'bibi'; // 'default' | 'bibi' | 'luna' | 'paimon'

export function getMascotTheme() {
  return activeMascotTheme;
}

export function setMascotTheme(theme = 'bibi') {
  activeMascotTheme = ['default', 'bibi', 'luna', 'paimon'].includes(theme) ? theme : 'bibi';
  const slot = document.getElementById('global-mascot-slot');
  if (slot) {
    slot.innerHTML = renderFrogMascot(mascotCurrentState, '', mascotCurrentVariant);
  }
}

let mascotContextGetter = () => ({
  questions: [],
  combo: 0,
  streakCount: 0,
  splashActive: false,
  queueMode: 'ALL',
  hearts: 5,
  heartsMode: true,
  currentMod: 1,
  currentIsRetry: false
});

export function configureMascot({ getContext } = {}) {
  if (typeof getContext === 'function') {
    mascotContextGetter = getContext;
  }
}

// 10 Expressive Mascot States (with backward-compatible aliases)
export const VALID_MASCOT_STATES = [
  'ready',       // 1. Sẵn sàng
  'reading',     // 2. Đọc sách
  'thinking',    // 3. Suy nghĩ
  'focus',       // 4. Tập trung
  'determined',  // 5. Quyết tâm
  'combo',       // 6. Đạt điểm 10 / Combo
  'confused',    // 7. Bối rối
  'retry',       // 8. Thử lại
  'late_night',  // 9. Buồn ngủ học khuya
  'trophy',      // 10. Nhận cúp
  'crying'       // 11. Khóc (Kitty Luna khi chưa nhận được gà con)
];

export const MASCOT_STATE_ALIAS = {
  start: 'ready',
  idle: 'thinking',
  happy: 'ready',
  correct: 'combo',
  excited: 'combo',
  wrong: 'confused',
  oops: 'confused',
  complete: 'trophy',
  celebrate: 'trophy',
  levelup: 'trophy',
  crown: 'trophy',
  sleep: 'late_night'
};

export const MASCOT_LINES = {
  ready: [
    'Chào Bo nha! Ferb ngồi lá sen chờ muốn mọc rễ luôn rồi đó!',
    'Ơ kìa Bo tới rồi hả? Học 5 phút thôi, đừng để Ferb phải nhắc nè!',
    'Ốp ộp! Không học là Ferb giận, mà học giỏi là Ferb khen liền á Bo!',
    'Bo ơi, chứng minh cho cả cái ao thấy Bo đỉnh cỡ nào đi!'
  ],
  reading: [
    'Đọc kỹ câu ví dụ đi Bo, đáp án lộ liễu ở đó luôn á!',
    'Mở sách ra xem cùng Ferb nè Bo, dễ ợt à!'
  ],
  thinking: [
    'Nghĩ gì mà lâu dữ vậy Bo? Bấm gợi ý đi, Ferb không mách ai đâu~',
    'Cứ mạnh dạn chọn đi Bo, Ferb đứng sau chống lưng cho!'
  ],
  focus: [
    'Suỵt! Bo đang bật chế độ thiên tài, Ferb ngồi im xem diễn nè!',
    'Từng chữ một nha Bo, đừng để sai mấy lỗi nhỏ xíu đó!'
  ],
  determined: [
    'Ốp ộp! Không phục hả Bo? Xử đẹp từ này cho Ferb coi!',
    'Lần này mà đúng nữa là Ferb bái Bo làm sư phụ luôn!'
  ],
  combo: [
    'Ủa Bo ăn gì mà thông minh dữ vậy trời? Đỉnh quá!',
    'Ộp ộp! Chuẩn không cần chỉnh luôn Bo ơi, Ferb nể nhẹ nha!',
    'Giỏi cỡ này ai chơi lại Bo nữa, vỗ tay rát cả chân màng!'
  ],
  confused: [
    'Trượt tay xíu thôi đúng không Bo? Ferb vờ như chưa thấy nha~',
    'Suýt trúng rồi á Bo ơi! Nhìn kỹ thêm 1 giây là ăn chắc!'
  ],
  retry: [
    'Từ này dám làm khó Bo hả? Bấm lại cho nó biết mặt đi Bo!',
    'Thử lại phát nữa đi Bo, sai lần này nữa là Ferb trêu đó nha~'
  ],
  lateNight: [
    'Khuya rồi vẫn chăm ghê, Bo đỉnh thiệt nhưng nhớ ngủ sớm nha!',
    'Ốp ộp! Giờ này vẫn ghé ao thăm Ferb, cảm động muốn xỉu luôn Bo!'
  ],
  trophy: [
    'Xong bài rồi! Bo đỉnh lưu từ vựng luôn, mai nhớ quay lại nha!',
    'Ộp ộp! Lên cấp rồi Bo ơi, nổi tiếng đừng quên Ferb trên lá sen nha!'
  ]
};

function escapeMascotHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatBilingualLineHtml(line) {
  const raw = String(line || '');
  const parts = raw.split('\n');
  if (parts.length <= 1) return escapeMascotHtml(raw);
  return `<span>${escapeMascotHtml(parts[0])}</span><span class="bilingual-sub">${escapeMascotHtml(parts.slice(1).join(' '))}</span>`;
}

// Backward-compatible line-group aliases
const LINE_GROUP_ALIAS = {
  start: 'ready',
  correct: 'combo',
  wrong: 'confused',
  complete: 'trophy',
  late_night: 'lateNight'
};

let lastMascotLine = '';
let mascotCurrentState = 'thinking';
let mascotCurrentVariant = 'idle';
let mascotResetTimer = null;
let mascotBlinkTimer = null;
let mascotIdleWatchTimer = null;
let mascotIdleMicroTimer = null;
let mascotBubbleTimer = null;
let mascotTypeTimer = null;
let mascotLipSyncTimers = [];
let mascotEyeIdleTimer = null;
let mascotDragOffset = { x: 0, y: 0 };
let mascotFbOffsetY = 0;
let mascotKbAvoid = false;
let mascotKbHidden = false;
let mascotRafEye = null;
let mascotTapIdx = 0;

export function isLateNightHour() {
  const h = new Date().getHours();
  return h >= 22 || h < 5;
}

export function pickMascotLine(group = 'ready', opts = {}) {
  const mappedGroup = LINE_GROUP_ALIAS[group] || group;
  const allowLateBlend = opts.blendLateNight !== false;
  const bank = activeMascotTheme === 'luna'
    ? LUNA_LINES
    : (activeMascotTheme === 'paimon'
      ? PAIMON_LINES
      : (activeMascotTheme === 'default' ? MASCOT_LINES : BIBI_LINES));
  let pool = bank[mappedGroup] ? [...bank[mappedGroup]] : [...bank.ready];
  if (mappedGroup === 'ready' && allowLateBlend && isLateNightHour()) {
    // Prioritize lateNight group during late-night study (22:00-04:59)
    pool = Math.random() < 0.65 ? [...bank.lateNight] : [...bank.ready, ...bank.lateNight];
  }
  const candidates = pool.filter(line => line !== lastMascotLine);
  const list = candidates.length ? candidates : pool;
  const picked = list[Math.floor(Math.random() * list.length)] || bank.ready[0];
  lastMascotLine = picked;
  return picked;
}

export function getRestMascotState() {
  const ctx = mascotContextGetter();
  const { questions, combo, queueMode, hearts, heartsMode, currentMod, currentIsRetry } = ctx;
  if (!Array.isArray(questions) || !questions.length) {
    return { state: 'thinking', variant: 'idle' };
  }
  if (combo >= 3) {
    return { state: 'combo', variant: combo % 2 === 0 ? 'combo-heart' : 'combo-star' };
  }
  if (isLateNightHour()) {
    return { state: 'late_night', variant: 'default' };
  }
  if (currentIsRetry || queueMode === 'WEAK' || (heartsMode && Number(hearts) <= 2 && Number(hearts) > 0)) {
    return { state: 'determined', variant: 'default' };
  }
  if ([10, 11].includes(Number(currentMod))) {
    return { state: 'reading', variant: 'default' };
  }
  if ([2, 5, 9].includes(Number(currentMod))) {
    return { state: 'focus', variant: 'default' };
  }
  return { state: 'thinking', variant: 'idle' };
}

export function renderFrogMascot(state = 'thinking', idPrefix = '', variant = 'idle') {
  const normalized = MASCOT_STATE_ALIAS[state] || state;
  const safeState = VALID_MASCOT_STATES.includes(normalized) ? normalized : 'thinking';
  const safeVar = variant || (safeState === 'thinking' ? 'idle' : 'default');
  if (activeMascotTheme === 'paimon') {
    return renderPaimonMascot(safeState, idPrefix, safeVar);
  }
  if (activeMascotTheme === 'default') {
    return _legacyRenderFrogMascot(safeState, idPrefix, safeVar);
  }
  if (activeMascotTheme === 'luna') {
    return renderLunaMascot(safeState, idPrefix, safeVar);
  }
  return renderBibiMascot(safeState, idPrefix, safeVar);
}

export function _legacyRenderFrogMascot(state = 'thinking', idPrefix = '', variant = 'idle') {
  const normalized = MASCOT_STATE_ALIAS[state] || state;
  const safeState = VALID_MASCOT_STATES.includes(normalized) ? normalized : 'thinking';
  const safeVar = variant || (safeState === 'thinking' ? 'idle' : 'default');
  const p = idPrefix || '';
  return `
    <svg class="frog-svg" data-state="${safeState}" data-variant="${safeVar}" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ferb the Frog (${safeState})">
      <!-- 1. #frog-ripple: Concentric water ripple rings around lotus pad -->
      <g id="${p}frog-ripple" class="g-frog-ripple">
        <ellipse class="splash-ripple-ring" cx="70" cy="122" rx="52" ry="13" stroke="rgba(28,70,245,0.45)" stroke-width="2" fill="none" />
        <ellipse class="splash-ripple-ring-2" cx="70" cy="122" rx="52" ry="13" stroke="#CCFF00" stroke-width="1.8" fill="none" />
        <ellipse class="idle-ripple-ring" cx="70" cy="122" rx="49" ry="12" stroke="#1C46F5" stroke-width="1.8" fill="none" />
      </g>

      <!-- 2. #frog-shadow: Dynamic ground contact shadow -->
      <g id="${p}frog-shadow" class="g-frog-shadow">
        <ellipse class="frog-shadow" cx="70" cy="131" rx="44" ry="7.5" fill="#131313" opacity="0.22" />
      </g>

      <!-- 3. #frog-lotus: Always drawn strictly BELOW Ferb so he sits cleanly on top of the lilypad -->
      <g id="${p}frog-lotus" class="g-lotus-leaf g-frog-lotus">
        <g transform="translate(0, 7)">
          <path d="M117 115 C114 125 94 130 68 130 C40 130 21 123 21 114 C21 105 42 99 70 99 C91 99 108 102 115 108 L96 113 L117 115 Z"
            fill="#1E8242" stroke="#131313" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M38 115 Q56 112 74 114" stroke="#36B35C" stroke-width="2.8" stroke-linecap="round" />
          <path d="M52 106 Q68 104 82 106" stroke="#8CEB34" stroke-width="1.8" stroke-linecap="round" opacity="0.65" />
        </g>
      </g>

      <!-- 4. #frog-body: Ferb sitting firmly ON TOP of the lilypad -->
      <g id="${p}frog-body" class="g-frog-body">
        <!-- Stubby feet -->
        <path d="M39 103 C37 112 44 117 53 116 C59 115 62 110 62 104"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M101 103 C103 112 96 117 87 116 C81 115 78 110 78 104"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Plump organic torso + independent breathing belly/vocal-sac -->
        <path d="M39 64 C31 74 31 94 38 105 C48 111 92 111 102 105 C109 94 109 74 101 64 C92 56 48 56 39 64 Z"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        <g id="${p}frog-belly" class="frog-belly-throat">
          <ellipse cx="70" cy="91" rx="22" ry="13.5" fill="#C7FF84" opacity="0.82" />
          <ellipse cx="70" cy="77" rx="13" ry="5.5" fill="#C7FF84" opacity="0.5" />
        </g>

        <!-- Cute rounded frog head with M-eye domes -->
        <path d="M40 60 C38 40 61 36 64 49 Q70 51 76 49 C79 36 102 40 100 60 C105 69 98 81 70 81 C42 81 35 69 40 60 Z"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Ferb's Cute 2-Leaf Green Sprout (Sways in the breeze!) -->
        <g class="ferb-sprout">
          <path d="M70 49 Q70 39 70 34" stroke="#2E6F20" stroke-width="3" stroke-linecap="round" />
          <path d="M70 36 C64 28, 56 30, 58 37 C60 41, 67 40, 70 36 Z" fill="#A3E635" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path d="M70 35 C76 27, 84 29, 82 36 C80 40, 73 39, 70 35 Z" fill="#84CC16" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
        </g>
        <ellipse cx="70" cy="76" rx="26" ry="7" fill="#8CEB34" />

        <!-- 5. #frog-hands: Independent left/right arms anchored at shoulders + contextual reading book & trophy cup -->
        <g id="${p}frog-hands" class="g-frog-hands">
          <g id="${p}arm-left" class="g-arm-left">
            <path d="M38 74 C27 71 18 75 18 82 C18 88 27 90 37 84"
              fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g id="${p}arm-right" class="g-arm-right">
            <path d="M102 74 C113 71 122 75 122 82 C122 88 113 90 103 84"
              fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
          </g>

          <!-- Contextual Prop: Open Mini Book (reading state) -->
          <g class="prop-var prop-book">
            <path d="M45 84 Q57 79 70 85 Q83 79 95 84 L93 102 Q82 98 70 103 Q58 98 47 102 Z"
              fill="#FFFFFF" stroke="#131313" stroke-width="3.2" stroke-linejoin="round" />
            <path d="M45 84 L47 102 Q58 98 70 103 L70 85 Q57 79 45 84 Z"
              fill="#F7F7F7" stroke="#131313" stroke-width="2.8" stroke-linejoin="round" />
            <line x1="70" y1="85" x2="70" y2="103" stroke="#1C46F5" stroke-width="2.6" stroke-linecap="round" />
            <line x1="52" y1="90" x2="64" y2="91" stroke="#131313" stroke-width="2" stroke-linecap="round" />
            <line x1="52" y1="95" x2="62" y2="96" stroke="#131313" stroke-width="2" stroke-linecap="round" />
            <line x1="76" y1="91" x2="88" y2="90" stroke="#1C46F5" stroke-width="2" stroke-linecap="round" />
            <line x1="76" y1="96" x2="86" y2="95" stroke="#131313" stroke-width="2" stroke-linecap="round" />
          </g>

          <!-- Contextual Prop: Golden Trophy Cup (trophy state) -->
          <g class="prop-var prop-trophy">
            <path d="M97 57 C92 57 90 62 93 66 C95 68 97 68 99 67" fill="none" stroke="#131313" stroke-width="2.8" stroke-linecap="round" />
            <path d="M121 57 C126 57 128 62 125 66 C123 68 121 68 119 67" fill="none" stroke="#131313" stroke-width="2.8" stroke-linecap="round" />
            <path d="M98 53 L120 53 L118 68 C117 73 113 76 109 76 C105 76 101 73 100 68 Z"
              fill="#FFD84D" stroke="#131313" stroke-width="3" stroke-linejoin="round" />
            <path d="M109 76 L109 82 M102 82 L116 82" stroke="#131313" stroke-width="3.2" stroke-linecap="round" />
            <rect x="101" y="82" width="16" height="5" rx="2" fill="#131313" />
            <path d="M109 58 L110.4 61.2 L113.8 61.5 L111.2 63.7 L112 67 L109 65.2 L106 67 L106.8 63.7 L104.2 61.5 L107.6 61.2 Z"
              fill="#FFFFFF" />
          </g>
        </g>

        <!-- 6. #frog-blush: Rosy pink cheeks (scale & opacity controllable) -->
        <g id="${p}frog-blush" class="g-blush">
          <ellipse cx="47" cy="64.5" rx="6.2" ry="3.5" fill="#FF8DA1" />
          <ellipse cx="93" cy="64.5" rx="6.2" ry="3.5" fill="#FF8DA1" />
        </g>

        <!-- 7. #frog-eyes: Sclera + #frog-pupils (safe ±2.5px tracking) + 6 eye variants + #frog-eyelids -->
        <g id="${p}frog-eyes" class="g-eyes">
          <!-- Normal round eyes + tracked pupils + twin specular highlights -->
          <g class="eye-var eye-normal">
            <circle cx="56" cy="51.5" r="6.4" fill="#FFFFFF" stroke="#131313" stroke-width="2.2" />
            <circle cx="84" cy="51.5" r="6.4" fill="#FFFFFF" stroke="#131313" stroke-width="2.2" />
            <g id="${p}frog-pupils" class="eye-pupils">
              <circle cx="56" cy="51.5" r="4.3" fill="#131313" />
              <circle cx="84" cy="51.5" r="4.3" fill="#131313" />
              <g class="eye-spec-group">
                <circle cx="54.4" cy="49.8" r="1.8" fill="#FFFFFF" />
                <circle cx="57.7" cy="53.2" r="0.85" fill="#FFFFFF" opacity="0.9" />
                <circle cx="82.4" cy="49.8" r="1.8" fill="#FFFFFF" />
                <circle cx="85.7" cy="53.2" r="0.85" fill="#FFFFFF" opacity="0.9" />
              </g>
            </g>
          </g>
          <!-- Happy arc eyes (^ ^) -->
          <g class="eye-var eye-arc">
            <path d="M50 53.5 Q56 45.5 62 53.5" stroke="#131313" stroke-width="3.6" stroke-linecap="round" fill="none" />
            <path d="M78 53.5 Q84 45.5 90 53.5" stroke="#131313" stroke-width="3.6" stroke-linecap="round" fill="none" />
          </g>
          <!-- Combo Star eyes (★ ★) -->
          <g class="eye-var eye-star">
            <path d="M56 44.5 L57.9 49.4 L63 49.8 L59 53 L60.2 58 L56 55.2 L51.8 58 L53 53 L49 49.8 L54.1 49.4 Z"
              fill="#FFD84D" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
            <path d="M84 44.5 L85.9 49.4 L91 49.8 L87 53 L88.2 58 L84 55.2 L79.8 58 L81 53 L77 49.8 L82.1 49.4 Z"
              fill="#FFD84D" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
          </g>
          <!-- Combo Heart eyes (♥ ♥) -->
          <g class="eye-var eye-heart">
            <path d="M56 57.5 C56 57.5 49.2 53.3 49.2 49.3 C49.2 46.8 51.4 45.3 53.6 46.5 C54.7 47.1 55.5 48 56 48.9 C56.5 48 57.3 47.1 58.4 46.5 C60.6 45.3 62.8 46.8 62.8 49.3 C62.8 53.3 56 57.5 56 57.5 Z"
              fill="#FF5D8F" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
            <path d="M84 57.5 C84 57.5 77.2 53.3 77.2 49.3 C77.2 46.8 79.4 45.3 81.6 46.5 C82.7 47.1 83.5 48 84 48.9 C84.5 48 85.3 47.1 86.4 46.5 C88.6 45.3 90.8 46.8 90.8 49.3 C90.8 53.3 84 57.5 84 57.5 Z"
              fill="#FF5D8F" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
          </g>
          <!-- Trophy Anime Sparkle eyes (twin 4-point cross glints) -->
          <g class="eye-var eye-anime">
            <circle cx="56" cy="51.5" r="6.4" fill="#131313" />
            <circle cx="84" cy="51.5" r="6.4" fill="#131313" />
            <path d="M55 46.2 L55.9 49.5 L59.2 50.4 L55.9 51.3 L55 54.6 L54.1 51.3 L50.8 50.4 L54.1 49.5 Z" fill="#FFFFFF" />
            <circle cx="58.6" cy="54.2" r="1.2" fill="#CCFF00" />
            <path d="M83 46.2 L83.9 49.5 L87.2 50.4 L83.9 51.3 L83 54.6 L82.1 51.3 L78.8 50.4 L82.1 49.5 Z" fill="#FFFFFF" />
            <circle cx="86.6" cy="54.2" r="1.2" fill="#CCFF00" />
          </g>

          <!-- #frog-eyelids: Blink lids, sleepy droopy lids, squint lids, focus/determined brows, 1-eye wink -->
          <g id="${p}frog-eyelids" class="g-eyelids">
            <g class="eyelid-blink">
              <rect x="48.5" y="44.2" width="15" height="14.6" rx="5" fill="#8CEB34" stroke="#131313" stroke-width="2.4" />
              <rect x="76.5" y="44.2" width="15" height="14.6" rx="5" fill="#8CEB34" stroke="#131313" stroke-width="2.4" />
            </g>
            <g class="eyelid-wink-r">
              <rect x="76.5" y="44.2" width="15" height="14.6" rx="5" fill="#8CEB34" stroke="#131313" stroke-width="2.4" />
              <path d="M78.5 52.5 Q84 49 89.5 52.5" stroke="#131313" stroke-width="2.8" stroke-linecap="round" fill="none" />
            </g>
            <g class="eyelid-squint">
              <path d="M49 46.5 L62.5 49.5" stroke="#131313" stroke-width="3.2" stroke-linecap="round" />
              <path d="M91 46.5 L77.5 49.5" stroke="#131313" stroke-width="3.2" stroke-linecap="round" />
            </g>
            <g class="eyelid-focus">
              <path d="M49.5 44.5 L62 46" stroke="#131313" stroke-width="2.8" stroke-linecap="round" />
              <path d="M90.5 44.5 L78 46" stroke="#131313" stroke-width="2.8" stroke-linecap="round" />
            </g>
            <g class="eyelid-determined">
              <path d="M48.5 43.2 L62.5 47.4" stroke="#131313" stroke-width="3.4" stroke-linecap="round" />
              <path d="M91.5 43.2 L77.5 47.4" stroke="#131313" stroke-width="3.4" stroke-linecap="round" />
            </g>
          </g>
        </g>

        <!-- 8. #frog-mouth: 8 mouth shapes + 2-frame natural talking lip-sync -->
        <g id="${p}frog-mouth" class="g-mouth">
          <path class="mouth-var m-smile-w" d="M61 66.5 Q65.5 71 70 66.8 Q74.5 71 79 66.5"
            stroke="#131313" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <g class="mouth-var m-open-d">
            <path d="M59.5 64.8 Q70 77.5 80.5 64.8 Z" fill="#FF8DA1" stroke="#131313" stroke-width="3" stroke-linejoin="round" />
          </g>
          <circle class="mouth-var m-small-o" cx="70" cy="68" r="3.4"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
          <path class="mouth-var m-tilde" d="M62 67.5 Q66 64.5 70 67.5 Q74 70.5 78 67.5"
            stroke="#131313" stroke-width="3.3" stroke-linecap="round" fill="none" />
          <path class="mouth-var m-determined" d="M61.5 68 Q70 71.5 79 65.5"
            stroke="#131313" stroke-width="3.5" stroke-linecap="round" fill="none" />
          <path class="mouth-var m-confused" d="M61 68.5 Q64.5 65 67.5 68.5 Q70.5 71.5 73.5 68 Q76.5 65 79 68"
            stroke="#131313" stroke-width="3.2" stroke-linecap="round" fill="none" />
          <ellipse class="mouth-var m-yawn-o" cx="70" cy="68.5" rx="4.5" ry="5.6"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
          <ellipse class="mouth-var m-talk-open" cx="70" cy="68" rx="6.2" ry="4.4"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
          <ellipse class="mouth-var m-talk-mid" cx="70" cy="67.8" rx="4.6" ry="2.2"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.6" />
        </g>
      </g>

      <!-- 9. #frog-fx: All expressive FX overlays -->
      <!-- 5. #frog-fx: Hand-drawn ambient FX + Speaking Sound Waves -->
      <g id="${p}frog-fx" class="g-fx-layer">
        <g class="mascot-speech-waves" aria-hidden="true">
          <path class="sw-1" d="M111 58 Q117 64 111 70" stroke="#2E3440" stroke-width="2.4" stroke-linecap="round" fill="none" />
          <path class="sw-2" d="M117 53 Q125 64 117 75" stroke="#2E3440" stroke-width="2.2" stroke-linecap="round" fill="none" />
          <path class="sw-3" d="M123 48 Q133 64 123 80" stroke="#2E3440" stroke-width="2" stroke-linecap="round" fill="none" />
        </g>
        <!-- Trophy: Rotating 8-ray golden + #CCFF00 sunbeams -->
        <g class="fx-var fx-sunrays">
          <line x1="70" y1="6" x2="70" y2="18" stroke="#FFD84D" stroke-width="3.4" stroke-linecap="round" />
          <line x1="70" y1="122" x2="70" y2="134" stroke="#FFD84D" stroke-width="3.4" stroke-linecap="round" />
          <line x1="6" y1="68" x2="18" y2="68" stroke="#FFD84D" stroke-width="3.4" stroke-linecap="round" />
          <line x1="122" y1="68" x2="134" y2="68" stroke="#FFD84D" stroke-width="3.4" stroke-linecap="round" />
          <line x1="22" y1="20" x2="31" y2="29" stroke="#CCFF00" stroke-width="3.4" stroke-linecap="round" />
          <line x1="118" y1="20" x2="109" y2="29" stroke="#CCFF00" stroke-width="3.4" stroke-linecap="round" />
          <line x1="22" y1="114" x2="31" y2="105" stroke="#CCFF00" stroke-width="3.4" stroke-linecap="round" />
          <line x1="118" y1="114" x2="109" y2="105" stroke="#CCFF00" stroke-width="3.4" stroke-linecap="round" />
        </g>

        <!-- Combo: Rotating dashed Cobalt halo ring -->
        <g class="fx-var fx-halo">
          <circle cx="70" cy="64" r="52" stroke="#1C46F5" stroke-width="2.8" stroke-dasharray="7 7" stroke-linecap="round" fill="none" />
        </g>

        <!-- Ready: 3 four-point #CCFF00 stars -->
        <g class="fx-var fx-stars">
          <path class="fx-star fx-star-1" d="M22 24 L24.5 30.5 L31 33 L24.5 35.5 L22 42 L19.5 35.5 L13 33 L19.5 30.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path class="fx-star fx-star-2" d="M118 22 L120.5 28.5 L127 31 L120.5 33.5 L118 40 L115.5 33.5 L109 31 L115.5 28.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path class="fx-star fx-star-3" d="M70 10 L71.8 14.5 L76.3 16.3 L71.8 18.1 L70 22.6 L68.2 18.1 L63.7 16.3 L68.2 14.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
        </g>

        <!-- Reading: Soft floating learning sparkles -->
        <g class="fx-var fx-book-spark">
          <path class="fx-star fx-star-1" d="M112 22 L114 27 L119 29 L114 31 L112 36 L110 31 L105 29 L110 27 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
          <circle class="fx-dot fx-dot-2" cx="26" cy="30" r="3.4" fill="#1C46F5" stroke="#131313" stroke-width="1.8" />
        </g>

        <!-- Determined: Energetic Neo-Editorial #CCFF00 & Cobalt sparks -->
        <g class="fx-var fx-fire">
          <path class="fx-spark-up-1" d="M23 48 C18 41 22 33 27 29 C26 35 30 37 31 42 C32 46 28 50 23 48 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path class="fx-spark-up-2" d="M117 48 C122 41 118 33 113 29 C114 35 110 37 109 42 C108 46 112 50 117 48 Z"
            fill="#1C46F5" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
        </g>

        <!-- Combo: 3-color mini confetti (Cobalt, Lime, White) -->
        <g class="fx-var fx-confetti">
          <rect class="fx-conf fx-conf-1" x="48" y="34" width="8" height="5" rx="1.5" fill="#1C46F5" stroke="#131313" stroke-width="1.5" />
          <rect class="fx-conf fx-conf-2" x="84" y="32" width="8" height="5" rx="1.5" fill="#D2FF52" stroke="#131313" stroke-width="1.5" />
          <circle class="fx-conf fx-conf-3" cx="70" cy="28" r="3.6" fill="#FFFFFF" stroke="#131313" stroke-width="1.5" />
          <circle class="fx-conf fx-conf-4" cx="56" cy="40" r="3.2" fill="#D2FF52" stroke="#131313" stroke-width="1.5" />
          <rect class="fx-conf fx-conf-5" x="78" y="40" width="7" height="4.5" rx="1.5" fill="#1C46F5" stroke="#131313" stroke-width="1.5" />
        </g>

        <!-- Confused: Pale-blue sweat drop + bouncing ? -->
        <g class="fx-var fx-sweat">
          <path d="M104 42 C104 42 110 50 110 54 C110 57.3 107.3 60 104 60 C100.7 60 98 57.3 98 54 C98 50 104 42 104 42 Z"
            fill="#7DD3FC" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <circle cx="102.5" cy="53" r="1.2" fill="#FFFFFF" />
        </g>
        <g class="fx-var fx-qmark-single">
          <text x="102" y="36" font-family="'Bricolage Grotesque', sans-serif" font-size="22" font-weight="800" fill="#CCFF00" stroke="#131313" stroke-width="1.6">?</text>
        </g>

        <!-- Retry: Bouncing ?! mark -->
        <g class="fx-var fx-qmark">
          <text x="100" y="44" font-family="'Bricolage Grotesque', sans-serif" font-size="22" font-weight="800" fill="#1C46F5" stroke="#131313" stroke-width="1.3">?!</text>
        </g>

        <!-- Thinking/Idle: Floating ... dots -->
        <g class="fx-var fx-dots">
          <circle class="fx-dot fx-dot-1" cx="100" cy="42" r="3" fill="#FFFFFF" stroke="#131313" stroke-width="2" />
          <circle class="fx-dot fx-dot-2" cx="110" cy="34" r="3.8" fill="#CCFF00" stroke="#131313" stroke-width="2" />
          <circle class="fx-dot fx-dot-3" cx="121" cy="25" r="4.6" fill="#FFFFFF" stroke="#131313" stroke-width="2.2" />
        </g>

        <!-- Thinking (hint): Glowing mini lightbulb -->
        <g class="fx-var fx-bulb">
          <path d="M113 18 C108 18 104.5 21.8 104.5 26.2 C104.5 29.3 106.4 31.6 108.5 33.4 L108.5 36.2 L117.5 36.2 L117.5 33.4 C119.6 31.6 121.5 29.3 121.5 26.2 C121.5 21.8 118 18 113 18 Z"
            fill="#FFD84D" stroke="#131313" stroke-width="2.3" stroke-linejoin="round" />
          <line x1="109.5" y1="39.5" x2="116.5" y2="39.5" stroke="#131313" stroke-width="2.4" stroke-linecap="round" />
        </g>

        <!-- Trophy: Gold Crown dropping from top -->
        <g class="fx-var fx-crown">
          <path d="M53 40 L50 20 L62 29 L70 14 L78 29 L90 20 L87 40 Z"
            fill="#FFD84D" stroke="#131313" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="70" cy="31.5" r="2.5" fill="#1C46F5" />
          <circle cx="60" cy="33.5" r="1.9" fill="#CCFF00" stroke="#131313" stroke-width="1.1" />
          <circle cx="80" cy="33.5" r="1.9" fill="#CCFF00" stroke="#131313" stroke-width="1.1" />
        </g>

        <!-- Late Night: Floating diagonal Z z z + crescent moon & 2 mini stars -->
        <g class="fx-var fx-sleep">
          <g class="fx-moon">
            <path d="M26 16 C19 17.5 15 24.5 17 31.5 C19 38.5 26.5 42 33 39.5 C27 39.5 22.5 34.8 22.5 28.5 C22.5 23.2 24.4 18.8 26 16 Z"
              fill="#FFD84D" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
            <circle cx="35" cy="18" r="2.2" fill="#CCFF00" stroke="#131313" stroke-width="1.2" />
            <circle cx="14" cy="16" r="1.6" fill="#FFFFFF" stroke="#131313" stroke-width="1.1" />
          </g>
          <text class="fx-zzz fx-zzz-1" x="98" y="45" font-family="'Bricolage Grotesque', sans-serif" font-size="11" font-weight="800" fill="#1C46F5">z</text>
          <text class="fx-zzz fx-zzz-2" x="106" y="34" font-family="'Bricolage Grotesque', sans-serif" font-size="14" font-weight="800" fill="#1C46F5">z</text>
          <text class="fx-zzz fx-zzz-3" x="115" y="23" font-family="'Bricolage Grotesque', sans-serif" font-size="17" font-weight="800" fill="#1C46F5">Z</text>
        </g>
      </g>
    </svg>`;
}

export function getGlobalMascotSvg() {
  return document.querySelector('#global-mascot-slot .frog-svg');
}

export function clearMascotLipSyncTimers() {
  mascotLipSyncTimers.forEach(id => clearTimeout(id));
  mascotLipSyncTimers = [];
  if (mascotTypeTimer) {
    clearTimeout(mascotTypeTimer);
    mascotTypeTimer = null;
  }
  const svg = getGlobalMascotSvg();
  if (svg) {
    svg.classList.remove('is-talking', 'is-talk-mid');
  }
}

// ---- MICRO-INTERACTION 1: Natural 2-Frame Lip-Sync (used directly by Splash Intro & synced to Speech Bubble Typewriter) ----
export function triggerMascotLipSync(targetSvg = null, beats = 4, stepMs = 115) {
  const svg = targetSvg || getGlobalMascotSvg();
  if (!svg) return;
  mascotLipSyncTimers.forEach(id => clearTimeout(id));
  mascotLipSyncTimers = [];
  svg.classList.remove('is-talking', 'is-talk-mid');
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < beats * 2; i++) {
    const isOpen = i % 2 === 0;
    const isMid = !isOpen && i < beats * 2 - 1;
    mascotLipSyncTimers.push(setTimeout(() => {
      if (!svg) return;
      svg.classList.toggle('is-talking', isOpen);
      svg.classList.toggle('is-talk-mid', isMid);
    }, i * stepMs));
  }
  mascotLipSyncTimers.push(setTimeout(() => {
    if (svg) svg.classList.remove('is-talking', 'is-talk-mid');
  }, beats * 2 * stepMs + 20));
}

export function isMobileMascotDocked() {
  return window.matchMedia ? window.matchMedia('(max-width: 768px)').matches : window.innerWidth <= 768;
}

export function syncMascotDockHost() {
  const dock = document.getElementById('global-mascot-dock');
  const mobileBar = document.getElementById('mobile-mascot-bar');
  const desktopLayer = document.getElementById('global-mascot-layer');
  if (!dock || !mobileBar || !desktopLayer) return;

  const wantMobile = isMobileMascotDocked();
  const targetParent = wantMobile ? mobileBar : desktopLayer;
  if (dock.parentElement !== targetParent) {
    targetParent.appendChild(dock);
  }
  if (wantMobile) {
    mascotDragOffset = { x: 0, y: 0 };
    mascotFbOffsetY = 0;
    dock.style.transform = '';
  } else {
    syncMascotFeedbackClearance();
  }
}

export function updateMascotDockTransform() {
  const dock = document.getElementById('global-mascot-dock');
  if (!dock) return;
  if (isMobileMascotDocked()) {
    dock.classList.remove('is-kb-avoid', 'is-kb-hidden');
    dock.style.transform = '';
    return;
  }
  dock.classList.toggle('is-kb-avoid', mascotKbAvoid);
  dock.classList.toggle('is-kb-hidden', mascotKbHidden);
  const kbShiftY = mascotKbAvoid && !mascotKbHidden ? -Math.min(180, Math.round(window.innerHeight * 0.24)) : 0;
  const totalY = mascotDragOffset.y + mascotFbOffsetY + kbShiftY;
  dock.style.transform = `translate3d(${Math.round(mascotDragOffset.x)}px, ${Math.round(totalY)}px, 0)`;
}

export function setMascotMode(mode = 'study') {
  const dock = document.getElementById('global-mascot-dock');
  if (!dock) return;
  const safeMode = mode === 'prominent' ? 'prominent' : 'study';
  dock.setAttribute('data-mode', safeMode);
  if (safeMode === 'prominent') {
    mascotDragOffset = { x: 0, y: 0 };
    mascotFbOffsetY = 0;
    updateMascotDockTransform();
  }
}

export function syncMascotFeedbackClearance() {
  const fb = document.getElementById('feedback');
  const dock = document.getElementById('global-mascot-dock');
  const vw = window.innerWidth;
  if (vw <= 768) {
    mascotFbOffsetY = 0;
    if (dock) updateMascotDockTransform();
    return;
  }
  if (fb && !fb.classList.contains('hidden') && vw < 1280) {
    const fbRect = fb.getBoundingClientRect();
    const dockBottomY = window.innerHeight - 22;
    const overlap = dockBottomY - fbRect.top;
    mascotFbOffsetY = overlap > -6 ? -(overlap + 8) : 0;
  } else {
    mascotFbOffsetY = 0;
  }
  if (dock) updateMascotDockTransform();
}

export function clampMascotBubbleInViewport() {
  const bubble = document.getElementById('mascot-bubble');
  if (!bubble) return;
  bubble.style.setProperty('--bubble-shift-x', '0px');
  if (isMobileMascotDocked()) return;
  const rect = bubble.getBoundingClientRect();
  const pad = 12;
  let shiftX = 0;
  if (rect.left < pad) {
    shiftX = Math.ceil(pad - rect.left);
  } else if (rect.right > window.innerWidth - pad) {
    shiftX = Math.floor((window.innerWidth - pad) - rect.right);
  }
  if (shiftX !== 0) {
    bubble.style.setProperty('--bubble-shift-x', `${shiftX}px`);
  }
}

// Typewriter Speech Bubble + Synchronized #frog-mouth Lip-Sync
export function showMascotBubble(msg, durationMs = 3000) {
  const bubble = document.getElementById('mascot-bubble');
  const txt = document.getElementById('mascot-bubble-txt');
  if (!bubble || !txt || !msg) return;

  clearTimeout(mascotBubbleTimer);
  clearMascotLipSyncTimers();

  const fullText = String(msg);
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const svg = getGlobalMascotSvg();

  bubble.style.setProperty('--bubble-shift-x', '0px');
  bubble.classList.add('is-visible');

  if (reducedMotion || fullText.includes('\n')) {
    txt.innerHTML = formatBilingualLineHtml(fullText);
    requestAnimationFrame(() => clampMascotBubbleInViewport());
  } else {
    const chars = [...fullText];
    // Fast, crisp typewriter cadence (finishes in ~420-720ms total)
    const stepMs = Math.max(12, Math.min(22, Math.round(580 / Math.max(1, chars.length))));
    let idx = 0;
    let mouthTick = 0;
    txt.textContent = '';

    const typeStep = () => {
      // Advance 1-2 chars per tick for silky 60fps readability
      const chunk = chars.length > 42 ? 2 : 1;
      idx = Math.min(chars.length, idx + chunk);
      txt.textContent = chars.slice(0, idx).join('');

      if (idx === chunk || idx === chars.length) {
        requestAnimationFrame(() => clampMascotBubbleInViewport());
      }

      const curChar = chars[idx - 1] || '';
      const isPauseChar = /[\s,.!~?…·]/.test(curChar);
      if (svg) {
        if (isPauseChar) {
          svg.classList.remove('is-talking');
          svg.classList.add('is-talk-mid');
        } else {
          mouthTick++;
          const openMouth = mouthTick % 2 === 1;
          svg.classList.toggle('is-talking', openMouth);
          svg.classList.toggle('is-talk-mid', !openMouth);
        }
      }

      if (idx < chars.length) {
        mascotTypeTimer = setTimeout(typeStep, isPauseChar ? stepMs + 22 : stepMs);
      } else {
        mascotTypeTimer = null;
        // Snap #frog-mouth cleanly back to the current state's expression
        if (svg) svg.classList.remove('is-talking', 'is-talk-mid');
      }
    };
    typeStep();
  }

  if (durationMs > 0) {
    mascotBubbleTimer = setTimeout(() => {
      clearMascotLipSyncTimers();
      bubble.classList.remove('is-visible');
    }, durationMs);
  }
}

export function hideMascotBubble(e) {
  if (e) e.stopPropagation();
  clearTimeout(mascotBubbleTimer);
  clearMascotLipSyncTimers();
  document.getElementById('mascot-bubble')?.classList.remove('is-visible');
}

// Fun Bold Neo-Editorial Particle Burst (Hearts, #CCFF00 4-Point Stars, Cobalt Water Drops)
export function launchMascotBurst(includePlayfulFx = false) {
  const layer = document.getElementById('mascot-burst-layer');
  if (!layer) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  layer.innerHTML = '';

  const colors = ['#CCFF00', '#1C46F5', '#FFFFFF', '#8CEB34'];
  const dotCount = includePlayfulFx ? 5 : 8;
  const sparks = Array.from({ length: dotCount }, (_, i) => {
    const angle = (Math.PI * 2 * i) / dotCount + (Math.random() - 0.5) * 0.35;
    const dist = 28 + Math.random() * 28;
    const dx = Math.round(Math.cos(angle) * dist);
    const dy = Math.round(Math.sin(angle) * dist - 14);
    const rot = Math.round((Math.random() - 0.5) * 280);
    const dur = Math.round(460 + Math.random() * 220);
    const bg = colors[i % colors.length];
    return `<span class="mascot-spark-dot" style="background:${bg};--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--dur:${dur}ms"></span>`;
  }).join('');

  let fxHtml = '';
  if (includePlayfulFx) {
    const variant = mascotTapIdx % 3;
    const hx1 = Math.round((Math.random() - 0.5) * 18);
    const hx2 = hx1 >= 0 ? -14 : 14;
    const heartSvg = `<span class="mascot-poke-heart" style="--hx:${hx1}px"><svg width="20" height="20" viewBox="0 0 24 24" fill="#FF5D8F" stroke="#131313" stroke-width="2.2" stroke-linejoin="round"><path d="M12 20.5 C12 20.5 3.5 15 3.5 9.2 C3.5 6.2 5.9 4 8.7 4 C10.4 4 11.4 4.9 12 6 C12.6 4.9 13.6 4 15.3 4 C18.1 4 20.5 6.2 20.5 9.2 C20.5 15 12 20.5 12 20.5 Z"/></svg></span>`;
    const starSvg = `<span class="mascot-poke-heart" style="--hx:${hx2}px;animation-delay:65ms"><svg width="18" height="18" viewBox="0 0 24 24" fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round"><path d="M12 2 L14.8 9.2 L22 12 L14.8 14.8 L12 22 L9.2 14.8 L2 12 L9.2 9.2 Z"/></svg></span>`;
    const dropSvg = `<span class="mascot-poke-heart" style="--hx:${hx2}px;animation-delay:75ms"><svg width="17" height="17" viewBox="0 0 24 24" fill="#7DD3FC" stroke="#131313" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3 C12 3 5 11.2 5 15.5 C5 19.1 8.1 22 12 22 C15.9 22 19 19.1 19 15.5 C19 11.2 12 3 12 3 Z"/></svg></span>`;

    if (variant === 0) fxHtml = heartSvg + starSvg;
    else if (variant === 1) fxHtml = starSvg + dropSvg;
    else fxHtml = heartSvg + dropSvg;
  }

  layer.innerHTML = sparks + fxHtml;
  setTimeout(() => { if (layer) layer.innerHTML = ''; }, 860);
}

export function mascotGreetBounce() {
  const svg = getGlobalMascotSvg();
  if (!svg) return;
  svg.classList.remove('is-greeting');
  void svg.getBoundingClientRect();
  svg.classList.add('is-greeting');
  setTimeout(() => svg.classList.remove('is-greeting'), 560);
}

export function resetMascotIdleWatch() {
  clearTimeout(mascotIdleWatchTimer);
  const { questions } = mascotContextGetter();
  if (mascotCurrentState === 'thinking' && mascotCurrentVariant === 'nudge' && Array.isArray(questions) && questions.length) {
    const rest = getRestMascotState();
    setMascotState(rest.state, 0, rest.variant);
  }
  mascotIdleWatchTimer = setTimeout(() => {
    const { splashActive } = mascotContextGetter();
    const modalOpen = !document.getElementById('report-modal')?.classList.contains('hidden');
    if (!modalOpen && !splashActive && ['thinking', 'reading', 'focus', 'late_night'].includes(mascotCurrentState)) {
      setMascotState('thinking', 0, 'nudge');
      showMascotBubble(pickMascotLine('thinking'), 3200);
    }
  }, 15000);
}

// ---- Living Idle System: Randomized Blink (2.8s-5.5s, 26% Double-Blink) + Random Micro-Behaviors ----
function triggerMascotBlink(targetSvg = null, doubleBlink = false) {
  const svg = targetSvg || getGlobalMascotSvg();
  const eyelids = svg?.querySelector('.g-eyelids');
  if (!eyelids) return;
  eyelids.classList.add('is-blinking');
  setTimeout(() => {
    eyelids.classList.remove('is-blinking');
    if (doubleBlink) {
      setTimeout(() => {
        eyelids.classList.add('is-blinking');
        setTimeout(() => eyelids.classList.remove('is-blinking'), 115);
      }, 90);
    }
  }, 115);
}

function scheduleMascotBlink() {
  clearTimeout(mascotBlinkTimer);
  // Natural random interval: 2.8s to 5.5s
  const delay = 2800 + Math.random() * 2700;
  mascotBlinkTimer = setTimeout(() => {
    const svg = getGlobalMascotSvg();
    if (svg && !['combo', 'trophy'].includes(mascotCurrentState)) {
      const isDouble = mascotCurrentState === 'late_night' || Math.random() < 0.26;
      triggerMascotBlink(svg, isDouble);
      if (mascotCurrentState === 'late_night') {
        svg.classList.toggle('is-sleepy-smile');
      }
    }
    scheduleMascotBlink();
  }, delay);
}

export function pulseMascotSinging(durationMs = 1500) {
  const svg = getGlobalMascotSvg();
  if (!svg) return;
  svg.classList.add('is-singing');
  clearTimeout(svg._singTid);
  svg._singTid = setTimeout(() => {
    const cur = getGlobalMascotSvg();
    if (cur) cur.classList.remove('is-singing');
  }, durationMs);
}

function scheduleMascotIdleMicro() {
  clearTimeout(mascotIdleMicroTimer);
  const delay = 4200 + Math.random() * 3400;
  mascotIdleMicroTimer = setTimeout(() => {
    const { splashActive } = mascotContextGetter();
    const svg = getGlobalMascotSvg();
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (svg && !splashActive && !reducedMotion && ['thinking', 'reading', 'focus', 'ready'].includes(mascotCurrentState)) {
      const r = Math.random();
      if (r < 0.42) {
        // Curious head tilt (left-right organic look)
        svg.classList.remove('is-curious-tilt');
        void svg.getBoundingClientRect();
        svg.classList.add('is-curious-tilt');
        setTimeout(() => svg.classList.remove('is-curious-tilt'), 1400);
      } else if (r < 0.76) {
        // Gentle side-glance within safe ±2.2px bounds
        const dirX = Math.random() < 0.5 ? -2.2 : 2.2;
        const dirY = isMobileMascotDocked() ? 1.4 : -0.8;
        glanceMascotToward(dirX, dirY, 920);
      } else {
        // Subtle lotus leaf bob + water ripple
        svg.classList.remove('is-lotus-rustle');
        void svg.getBoundingClientRect();
        svg.classList.add('is-lotus-rustle');
        setTimeout(() => svg.classList.remove('is-lotus-rustle'), 920);
      }
    }
    scheduleMascotIdleMicro();
  }, delay);
}

// ---- Safe Eye Tracking (Desktop Cursor ±2.5px + Mobile Contextual Glance) ----
export function glanceMascotToward(tx = 0, ty = 0, durationMs = 900) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const svg = getGlobalMascotSvg();
  const pupils = svg?.querySelector('.eye-pupils');
  if (!svg || !pupils || ['confused', 'combo', 'trophy'].includes(mascotCurrentState)) return;
  const clampedX = Math.max(-2.5, Math.min(2.5, Number(tx) || 0));
  const clampedY = Math.max(-2.5, Math.min(2.5, Number(ty) || 0));
  svg.classList.add('is-cursor-tracking');
  pupils.style.transform = `translate3d(${clampedX.toFixed(2)}px, ${clampedY.toFixed(2)}px, 0)`;
  clearTimeout(mascotEyeIdleTimer);
  if (durationMs > 0) {
    mascotEyeIdleTimer = setTimeout(() => {
      if (svg) svg.classList.remove('is-cursor-tracking');
      if (pupils) pupils.style.transform = '';
    }, durationMs);
  }
}

export function glanceMascotAtElement(targetEl, durationMs = 900) {
  if (!targetEl || typeof targetEl.getBoundingClientRect !== 'function') return;
  const btn = document.getElementById('global-mascot-btn');
  if (!btn) return;
  const mRect = btn.getBoundingClientRect();
  const tRect = targetEl.getBoundingClientRect();
  if (!mRect.width || !tRect.width) return;
  const mx = mRect.left + mRect.width * 0.5;
  const my = mRect.top + mRect.height * 0.42;
  const tx = tRect.left + tRect.width * 0.5;
  const ty = tRect.top + tRect.height * 0.5;
  const dx = tx - mx;
  const dy = ty - my;
  const dist = Math.hypot(dx, dy) || 1;
  const maxR = 2.5;
  const factor = Math.min(1, dist / 160) * maxR;
  glanceMascotToward((dx / dist) * factor, (dy / dist) * factor, durationMs);
}

function initMascotEyeTracking() {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Desktop cursor tracking (hover: hover + pointer: fine)
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.addEventListener('pointermove', e => {
      if (mascotRafEye) return;
      const cx = e.clientX;
      const cy = e.clientY;
      mascotRafEye = requestAnimationFrame(() => {
        mascotRafEye = null;
        const btn = document.getElementById('global-mascot-btn');
        const svg = getGlobalMascotSvg();
        const pupils = svg?.querySelector('.eye-pupils');
        if (!btn || !svg || !pupils || ['confused', 'combo', 'trophy'].includes(mascotCurrentState)) return;
        const rect = btn.getBoundingClientRect();
        const mx = rect.left + rect.width * 0.5;
        const my = rect.top + rect.height * 0.42;
        const dx = cx - mx;
        const dy = cy - my;
        const dist = Math.hypot(dx, dy) || 1;
        // Strictly clamped within ±2.5px so pupils never clip outside sclera
        const maxR = 2.5;
        const factor = Math.min(1, dist / 180) * maxR;
        const tx = Math.max(-2.5, Math.min(2.5, (dx / dist) * factor));
        const ty = Math.max(-2.5, Math.min(2.5, (dy / dist) * factor));
        svg.classList.add('is-cursor-tracking');
        pupils.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
        clearTimeout(mascotEyeIdleTimer);
        mascotEyeIdleTimer = setTimeout(() => {
          if (svg) svg.classList.remove('is-cursor-tracking');
          if (pupils) pupils.style.transform = '';
        }, 2200);
      });
    }, { passive: true });
  }

  // Mobile / Touch contextual eye-glance toward the tapped option or stage prompt
  document.addEventListener('pointerdown', e => {
    if (!isMobileMascotDocked() && e.pointerType === 'mouse') return;
    const trg = e.target?.closest?.('.mcq-btn, #spell-pool button, [data-action="pick-chip"], [data-action="tap-grid"], .flip-scene, #dict-inp');
    if (trg) {
      glanceMascotAtElement(trg, 950);
    }
  }, { passive: true });
}

function initMascotDragAndTap() {
  const btn = document.getElementById('global-mascot-btn');
  const dock = document.getElementById('global-mascot-dock');
  if (!btn || !dock) return;

  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0, baseX = 0, baseY = 0;

  btn.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (isMobileMascotDocked()) {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      return;
    }
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    baseX = mascotDragOffset.x;
    baseY = mascotDragOffset.y;
    dock.classList.add('is-dragging');
    try { btn.setPointerCapture(e.pointerId); } catch (_) {}
  });

  btn.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.hypot(dx, dy) >= 6) moved = true;
    if (!moved || isMobileMascotDocked()) return;

    // Clamp inside viewport bounds safely
    const maxLeft = -(window.innerWidth - 96);
    const maxUp = -(window.innerHeight - 170);
    mascotDragOffset.x = Math.max(maxLeft, Math.min(8, baseX + dx));
    mascotDragOffset.y = Math.max(maxUp, Math.min(48, baseY + dy));
    updateMascotDockTransform();
  });

  const endPointer = e => {
    if (!dragging) return;
    dragging = false;
    dock.classList.remove('is-dragging');
    try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
    if (!moved) {
      tapMascot(btn);
    }
  };
  btn.addEventListener('pointerup', endPointer);
  btn.addEventListener('pointercancel', endPointer);

  // Keyboard accessibility (Enter/Space on focused mascot button)
  btn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      tapMascot(btn);
    }
  });
}

function initMascotKeyboardAvoidance() {
  let kbBaselineH = Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : window.innerHeight);

  const syncVirtualKeyboardVisibility = () => {
    const vv = window.visualViewport;
    const vvH = vv ? vv.height : window.innerHeight;
    const vvOffsetTop = vv ? vv.offsetTop : 0;
    const active = document.activeElement;
    const activeTag = (active && active.tagName) ? active.tagName.toUpperCase() : '';
    const inputFocused = ['INPUT', 'TEXTAREA'].includes(activeTag);
    if (!inputFocused && vvH > kbBaselineH) {
      kbBaselineH = vvH;
    }
    const heightDrop = Math.max(0, kbBaselineH - vvH);
    const rawKbBottom = Math.max(0, Math.round(window.innerHeight - vvH - vvOffsetTop));
    const isMobile = window.innerWidth <= 768;
    const isKbOpen = isMobile && (heightDrop > 120 || rawKbBottom > 120);

    document.body.classList.toggle('kb-active', isKbOpen);
    const kbOffsetPx = isKbOpen ? Math.max(0, rawKbBottom) : 0;
    document.documentElement.style.setProperty('--kb-offset', `${kbOffsetPx}px`);
    const dockBar = document.querySelector('.kb-dock-bar');
    const dockBarH = (isKbOpen && dockBar) ? Math.round(dockBar.getBoundingClientRect().height) : 0;
    document.documentElement.style.setProperty('--kb-fb-offset', `${kbOffsetPx + dockBarH}px`);

    if (isKbOpen !== mascotKbHidden) {
      mascotKbHidden = isKbOpen;
      if (mascotKbHidden) hideMascotBubble();
      updateMascotDockTransform();
    }
  };

  document.addEventListener('focusin', e => {
    const el = e.target;
    const tag = (el && el.tagName) ? el.tagName.toUpperCase() : '';
    if (['INPUT', 'TEXTAREA'].includes(tag)) {
      mascotKbAvoid = true;
      updateMascotDockTransform();
      syncVirtualKeyboardVisibility();
      if (el.id === 'dict-inp' && !['combo', 'confused', 'retry', 'trophy'].includes(mascotCurrentState)) {
        setMascotState('focus', 0, 'default');
      }
      if (window.innerWidth <= 768 && typeof el.scrollIntoView === 'function') {
        setTimeout(() => {
          syncVirtualKeyboardVisibility();
          if (document.activeElement === el) {
            try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          }
        }, 240);
      }
    }
  });
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      const active = document.activeElement;
      const tag = (active && active.tagName) ? active.tagName.toUpperCase() : '';
      mascotKbAvoid = ['INPUT', 'TEXTAREA'].includes(tag);
      if (!mascotKbAvoid) {
        mascotKbHidden = false;
        document.body.classList.remove('kb-active');
        document.documentElement.style.setProperty('--kb-offset', '0px');
        document.documentElement.style.setProperty('--kb-fb-offset', '0px');
        kbBaselineH = Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : window.innerHeight);
      }
      updateMascotDockTransform();
      syncVirtualKeyboardVisibility();
    }, 120);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncVirtualKeyboardVisibility);
    window.visualViewport.addEventListener('scroll', syncVirtualKeyboardVisibility);
  }
  window.addEventListener('resize', () => {
    const activeTag = (document.activeElement && document.activeElement.tagName)
      ? document.activeElement.tagName.toUpperCase()
      : '';
    if (!['INPUT', 'TEXTAREA'].includes(activeTag)) {
      kbBaselineH = Math.max(window.innerHeight, window.visualViewport ? window.visualViewport.height : window.innerHeight);
      mascotKbHidden = false;
      document.body.classList.remove('kb-active');
      document.documentElement.style.setProperty('--kb-offset', '0px');
      document.documentElement.style.setProperty('--kb-fb-offset', '0px');
    }
    mascotDragOffset = { x: 0, y: 0 };
    syncMascotDockHost();
    syncMascotFeedbackClearance();
  });
}

export function initFrogMascots() {
  const slot = document.getElementById('global-mascot-slot');
  const initial = isLateNightHour() ? { state: 'late_night', variant: 'default' } : { state: 'thinking', variant: 'idle' };
  mascotCurrentState = initial.state;
  mascotCurrentVariant = initial.variant;
  if (slot && !slot.querySelector('.frog-svg')) {
    slot.innerHTML = renderFrogMascot(initial.state, '', initial.variant);
  }
  syncMascotDockHost();
  if (window.matchMedia) {
    const mq = window.matchMedia('(max-width: 768px)');
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', syncMascotDockHost);
    } else if (typeof mq.addListener === 'function') {
      mq.addListener(syncMascotDockHost);
    }
  }
  initMascotDragAndTap();
  initMascotEyeTracking();
  initMascotKeyboardAvoidance();
  scheduleMascotBlink();
  scheduleMascotIdleMicro();

  ['pointerdown', 'keydown'].forEach(ev => {
    document.addEventListener(ev, () => resetMascotIdleWatch(), { passive: true });
  });
  resetMascotIdleWatch();
}

export function setMascotState(state = 'thinking', resetAfterMs = 0, variant = '') {
  try {
    const mapped = MASCOT_STATE_ALIAS[state] || state;
    const safeState = VALID_MASCOT_STATES.includes(mapped) ? mapped : 'thinking';
    const safeVariant = variant || (
      safeState === 'thinking' ? 'idle' :
      safeState === 'ready' ? 'wave' :
      safeState === 'confused' ? 'peek' :
      safeState === 'retry' ? 'defend' :
      safeState === 'combo' ? 'normal' :
      safeState === 'trophy' ? 'jump' : 'default'
    );
    mascotCurrentState = safeState;
    mascotCurrentVariant = safeVariant;
    clearTimeout(mascotResetTimer);
    mascotResetTimer = null;

    const slot = document.getElementById('global-mascot-slot');
    if (slot) {
      slot.innerHTML = renderFrogMascot(safeState, '', safeVariant);
    }

    // Subtle mobile gaze toward study card when thinking/reading/focusing
    if (isMobileMascotDocked() && ['thinking', 'reading', 'focus'].includes(safeState)) {
      const stageEl = document.getElementById('stage-card');
      if (stageEl) glanceMascotAtElement(stageEl, 1400);
    }

    if (Number(resetAfterMs) > 0) {
      mascotResetTimer = setTimeout(() => {
        mascotResetTimer = null;
        const rest = getRestMascotState();
        setMascotState(rest.state, 0, rest.variant);
      }, Number(resetAfterMs));
    }
  } catch (err) {
    console.error('[LVUP Mascot Error]', err);
  }
}

export function tapMascot(btnEl) {
  const svg = (btnEl && btnEl.querySelector('.frog-svg')) || getGlobalMascotSvg();
  if (!svg) return;
  sfxRibbit();
  resetMascotIdleWatch();

  // MICRO-INTERACTION 2: Pudding jelly squish (scaleX 1.18, scaleY 0.82) -> Spring bounce + phase-shifted lotus dip + water ripple + playful FX
  svg.classList.remove('is-poked');
  void svg.getBoundingClientRect();
  svg.classList.add('is-poked');
  setTimeout(() => svg.classList.remove('is-poked'), 660);

  mascotTapIdx++;
  launchMascotBurst(true);

  const { combo, streakCount, queueMode } = mascotContextGetter();
  const reportOpen = !document.getElementById('report-modal')?.classList.contains('hidden');
  let tapGroup = 'ready';
  if (reportOpen) {
    tapGroup = 'trophy';
  } else if (isLateNightHour() && Math.random() < 0.55) {
    tapGroup = 'lateNight';
  } else if ((Number(streakCount) || 0) >= 3 && Math.random() < 0.35) {
    tapGroup = 'lateNight';
  } else if (combo >= 3) {
    tapGroup = 'combo';
  } else if (queueMode === 'WEAK') {
    tapGroup = 'determined';
  } else if (mascotCurrentState === 'reading') {
    tapGroup = 'reading';
  } else if (mascotCurrentState === 'focus') {
    tapGroup = 'focus';
  } else if (mascotCurrentState === 'thinking' && mascotCurrentVariant === 'nudge') {
    tapGroup = 'thinking';
  }
  const quote = pickMascotLine(tapGroup, { blendLateNight: tapGroup === 'ready' });
  showMascotBubble(quote, 3200);

  const tapVariants = ['wink', 'shy', 'wave'];
  const tapState = combo >= 3 ? 'combo' : 'ready';
  const tapVariant = tapState === 'ready' ? tapVariants[mascotTapIdx % tapVariants.length] : 'combo-heart';
  setMascotState(tapState, 1600, tapVariant);
}
