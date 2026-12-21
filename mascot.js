// ---- Global Persistent 60fps 9-Layer Frog Mascot (6 States + Variants, 30 Lines, Lip-Sync, Pudding Poke, ±2.5px Eye-Track) ----
import { sfxRibbit } from './audio.js';

let mascotContextGetter = () => ({
  questions: [],
  combo: 0,
  streakCount: 0,
  splashActive: false
});

export function configureMascot({ getContext } = {}) {
  if (typeof getContext === 'function') {
    mascotContextGetter = getContext;
  }
}

export const VALID_MASCOT_STATES = ['start', 'correct', 'wrong', 'thinking', 'complete', 'late_night'];
export const MASCOT_STATE_ALIAS = {
  idle: 'thinking',
  happy: 'start',
  excited: 'correct',
  combo: 'correct',
  oops: 'wrong',
  celebrate: 'complete',
  levelup: 'complete',
  crown: 'complete',
  sleep: 'late_night'
};

export const MASCOT_LINES = {
  start: [
    'Trời ơi, rồng đến nhà tôm! Học xíu nha~',
    'Dạ em ếch chào thiên tài! Vào việc nè~',
    'Quý hóa quá! Cho em xin 5 phút thôi ạ~',
    'Vừa xinh vừa chăm, mê chữ ê kéo dài!',
    'Giỏi sẵn rồi, học xíu nữa cho ai chơi lại!'
  ],
  correct: [
    'Đúng nữa rồi! Ăn gì thông minh dữ vậy?',
    'Xỉu ngang luôn á! 100 điểm trí tuệ!',
    'Ủa thần đồng hả trời? Ngưỡng mộ ghê~',
    'Combo cháy khét! Vỗ rát cả chân màng!',
    'Xuất sắc! Định ôm trọn từ điển luôn hả?',
    'Não dát vàng hay gì mà nhớ dai dữ!'
  ],
  wrong: [
    'Chắc web lag chứ bạn làm gì biết sai!',
    'Trượt tay xíu thôi, em vờ chưa thấy nha~',
    'Ông trời sợ bạn giỏi quá nên cho vấp nhẹ~',
    'Sai xíu cho khiêm tốn đúng không? Làm lại nè!',
    'Từ này hỗn ghê! Bấm lại cho nó biết mặt!',
    'Sơ suất nhẹ thôi, thử lại là đúng liền!'
  ],
  thinking: [
    'Dáng suy nghĩ thôi cũng thấy khí chất!',
    'Bấm gợi ý đi, em hứa giữ bí mật~',
    'Cân nhắc kỹ quá, đúng phong thái người giàu!',
    'Đọc khẽ xem, giọng hay là ra đáp án liền!',
    'Chăm chú nhìn cưng xỉu! Cứ tự tin chọn nha~'
  ],
  complete: [
    'Phước mấy đời mới được học cùng nhân tài!',
    "Lên cấp rồi! Gọi bạn là 'Đỉnh lưu từ vựng' nha~",
    'Xong bài rồi! Mai nhớ ghé, không là em nhớ xỉu!',
    'Level up! Mai mốt nổi tiếng đừng quên em nha~'
  ],
  lateNight: [
    'Khuya rồi vẫn học, thương ghê! Ngủ sớm đẹp da nha~',
    'Bận vậy mà vẫn ghé thăm em, cảm động quá trời!',
    'Chăm chỉ cỡ này, em ếch xin cúi đầu bái phục!',
    'Giữ chuỗi nha người đẹp, web sáng bừng nhờ bạn á!'
  ]
};

let lastMascotLine = '';
let mascotCurrentState = 'thinking';
let mascotCurrentVariant = 'idle';
let mascotResetTimer = null;
let mascotBlinkTimer = null;
let mascotIdleWatchTimer = null;
let mascotBubbleTimer = null;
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

export function pickMascotLine(group = 'start', opts = {}) {
  const allowLateBlend = opts.blendLateNight !== false;
  let pool = MASCOT_LINES[group] ? [...MASCOT_LINES[group]] : [...MASCOT_LINES.start];
  if (group === 'start' && allowLateBlend && isLateNightHour()) {
    // Prioritize lateNight group during normal late-night study (22:00-04:59)
    pool = Math.random() < 0.65 ? [...MASCOT_LINES.lateNight] : [...MASCOT_LINES.start, ...MASCOT_LINES.lateNight];
  }
  const candidates = pool.filter(line => line !== lastMascotLine);
  const list = candidates.length ? candidates : pool;
  const picked = list[Math.floor(Math.random() * list.length)] || MASCOT_LINES.start[0];
  lastMascotLine = picked;
  return picked;
}

export function getRestMascotState() {
  const { questions, combo } = mascotContextGetter();
  if (!Array.isArray(questions) || !questions.length) {
    return { state: 'thinking', variant: 'idle' };
  }
  if (combo >= 3) {
    return { state: 'correct', variant: combo % 2 === 0 ? 'combo-heart' : 'combo-star' };
  }
  if (isLateNightHour()) {
    return { state: 'late_night', variant: 'default' };
  }
  return { state: 'thinking', variant: 'idle' };
}

export function renderFrogMascot(state = 'thinking', idPrefix = '', variant = 'idle') {
  const normalized = MASCOT_STATE_ALIAS[state] || state;
  const safeState = VALID_MASCOT_STATES.includes(normalized) ? normalized : 'thinking';
  const safeVar = variant || (safeState === 'thinking' ? 'idle' : 'default');
  const p = idPrefix || '';
  return `
    <svg class="frog-svg" data-state="${safeState}" data-variant="${safeVar}" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Chú ếch xanh LVUP (${safeState})">
      <!-- 1. #lotus-leaf: Lily pad + soft dynamic body shadow + 2 concentric splash water ripples -->
      <g id="${p}lotus-leaf" class="g-lotus-leaf">
        <ellipse class="splash-ripple-ring" cx="70" cy="116" rx="52" ry="14" stroke="rgba(255,255,255,0.78)" stroke-width="1.8" fill="none" />
        <ellipse class="splash-ripple-ring-2" cx="70" cy="116" rx="52" ry="14" stroke="#CCFF00" stroke-width="1.6" fill="none" />
        <ellipse class="frog-shadow" cx="70" cy="126" rx="44" ry="8.5" fill="#131313" opacity="0.24" />
        <path d="M117 115 C114 125 94 130 68 130 C40 130 21 123 21 114 C21 105 42 99 70 99 C91 99 108 102 115 108 L96 113 L117 115 Z"
          fill="#1E8242" stroke="#131313" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M38 115 Q56 112 74 114" stroke="#36B35C" stroke-width="2.8" stroke-linecap="round" />
      </g>

      <!-- 2. #frog-body: Chubby frog torso + head root (center bottom Squash & Stretch) -->
      <g id="${p}frog-body" class="g-frog-body">
        <!-- 7. #arm-left: Independent left arm anchored at shoulder -->
        <g id="${p}arm-left" class="g-arm-left">
          <path d="M38 74 C27 71 18 75 18 82 C18 88 27 90 37 84"
            fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- 8. #arm-right: Independent right arm anchored at shoulder -->
        <g id="${p}arm-right" class="g-arm-right">
          <path d="M102 74 C113 71 122 75 122 82 C122 88 113 90 103 84"
            fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- Stubby feet -->
        <path d="M39 103 C37 112 44 117 53 116 C59 115 62 110 62 104"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M101 103 C103 112 96 117 87 116 C81 115 78 110 78 104"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Plump organic torso + soft lime belly -->
        <path d="M39 64 C31 74 31 94 38 105 C48 111 92 111 102 105 C109 94 109 74 101 64 C92 56 48 56 39 64 Z"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        <ellipse cx="70" cy="91" rx="22" ry="13.5" fill="#C7FF84" opacity="0.78" />

        <!-- Cute rounded frog head with M-eye domes -->
        <path d="M40 60 C38 40 61 36 64 49 Q70 51 76 49 C79 36 102 40 100 60 C105 69 98 81 70 81 C42 81 35 69 40 60 Z"
          fill="#8CEB34" stroke="#131313" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" />
        <ellipse cx="70" cy="76" rx="26" ry="7" fill="#8CEB34" />

        <!-- 6. #blush: Rosy pink cheeks (scale & opacity controllable) -->
        <g id="${p}blush" class="g-blush">
          <ellipse cx="47" cy="64.5" rx="6.2" ry="3.5" fill="#FF8DA1" />
          <ellipse cx="93" cy="64.5" rx="6.2" ry="3.5" fill="#FF8DA1" />
        </g>

        <!-- 3. #eyes: 5 distinct eye variants + independent cursor-tracking pupils -->
        <g id="${p}eyes" class="g-eyes">
          <!-- Normal round eyes + pupils + twin specular highlights -->
          <g class="eye-var eye-normal">
            <circle cx="56" cy="51.5" r="6.4" fill="#FFFFFF" stroke="#131313" stroke-width="2.2" />
            <circle cx="84" cy="51.5" r="6.4" fill="#FFFFFF" stroke="#131313" stroke-width="2.2" />
            <g class="eye-pupils">
              <circle cx="56" cy="51.5" r="4.5" fill="#131313" />
              <circle cx="84" cy="51.5" r="4.5" fill="#131313" />
              <g class="eye-spec-group">
                <circle cx="54.4" cy="49.8" r="1.85" fill="#FFFFFF" />
                <circle cx="57.8" cy="53.3" r="0.85" fill="#FFFFFF" opacity="0.9" />
                <circle cx="82.4" cy="49.8" r="1.85" fill="#FFFFFF" />
                <circle cx="85.8" cy="53.3" r="0.85" fill="#FFFFFF" opacity="0.9" />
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
          <!-- Complete Anime Sparkle eyes (twin 4-point cross glints) -->
          <g class="eye-var eye-anime">
            <circle cx="56" cy="51.5" r="6.4" fill="#131313" />
            <circle cx="84" cy="51.5" r="6.4" fill="#131313" />
            <path d="M55 46.2 L55.9 49.5 L59.2 50.4 L55.9 51.3 L55 54.6 L54.1 51.3 L50.8 50.4 L54.1 49.5 Z" fill="#FFFFFF" />
            <circle cx="58.6" cy="54.2" r="1.2" fill="#CCFF00" />
            <path d="M83 46.2 L83.9 49.5 L87.2 50.4 L83.9 51.3 L83 54.6 L82.1 51.3 L78.8 50.4 L82.1 49.5 Z" fill="#FFFFFF" />
            <circle cx="86.6" cy="54.2" r="1.2" fill="#CCFF00" />
          </g>
        </g>

        <!-- 4. #eyelids: Blink lids, sleepy droopy lids, defending squint lids, and 1-eye cheeky wink lid -->
        <g id="${p}eyelids" class="g-eyelids">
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
        </g>

        <!-- 5. #mouth: 6 mouth variants (smile-w, open-D, small-o, tilde ~, yawn-O, talk-open lip-sync) -->
        <g id="${p}mouth" class="g-mouth">
          <path class="mouth-var m-smile-w" d="M61 66.5 Q65.5 71 70 66.8 Q74.5 71 79 66.5"
            stroke="#131313" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
          <g class="mouth-var m-open-d">
            <path d="M59.5 64.8 Q70 77.5 80.5 64.8 Z" fill="#FF8DA1" stroke="#131313" stroke-width="3" stroke-linejoin="round" />
          </g>
          <circle class="mouth-var m-small-o" cx="70" cy="68" r="3.4"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
          <path class="mouth-var m-tilde" d="M62 67.5 Q66 64.5 70 67.5 Q74 70.5 78 67.5"
            stroke="#131313" stroke-width="3.3" stroke-linecap="round" fill="none" />
          <ellipse class="mouth-var m-yawn-o" cx="70" cy="68.5" rx="4.5" ry="5.6"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
          <ellipse class="mouth-var m-talk-open" cx="70" cy="68" rx="6.2" ry="4.4"
            fill="#FF8DA1" stroke="#131313" stroke-width="2.8" />
        </g>
      </g>

      <!-- Front lotus rim occlusion used ONLY during Splash Beat 1-2 behind-leaf peek -->
      <path class="lotus-front-rim" d="M117 115 C114 125 94 130 68 130 C40 130 21 123 21 114 C21 107 40 101 69 101 C90 101 107 104 115 108 L96 113 L117 115 Z"
        fill="#1E8242" stroke="#131313" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" />

      <!-- 9. #fx-layer: All expressive FX (stars, 3-color confetti, dashed halo, sweat, ?!, dots/bulb, crown, sunrays, Zzz & crescent moon) -->
      <g id="${p}fx-layer" class="g-fx-layer">
        <!-- Complete rotating 8-ray golden sunbeams (framing frog cleanly) -->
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

        <!-- Combo rotating dashed halo ring -->
        <g class="fx-var fx-halo">
          <circle cx="70" cy="64" r="52" stroke="#1C46F5" stroke-width="2.8" stroke-dasharray="7 7" stroke-linecap="round" fill="none" />
        </g>

        <!-- Start 3 four-point #CCFF00 stars -->
        <g class="fx-var fx-stars">
          <path class="fx-star fx-star-1" d="M22 24 L24.5 30.5 L31 33 L24.5 35.5 L22 42 L19.5 35.5 L13 33 L19.5 30.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path class="fx-star fx-star-2" d="M118 22 L120.5 28.5 L127 31 L120.5 33.5 L118 40 L115.5 33.5 L109 31 L115.5 28.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <path class="fx-star fx-star-3" d="M70 10 L71.8 14.5 L76.3 16.3 L71.8 18.1 L70 22.6 L68.2 18.1 L63.7 16.3 L68.2 14.5 Z"
            fill="#CCFF00" stroke="#131313" stroke-width="2" stroke-linejoin="round" />
        </g>

        <!-- Correct 3-color mini confetti (Cobalt, Lime, White) -->
        <g class="fx-var fx-confetti">
          <rect class="fx-conf fx-conf-1" x="48" y="34" width="8" height="5" rx="1.5" fill="#1C46F5" stroke="#131313" stroke-width="1.5" />
          <rect class="fx-conf fx-conf-2" x="84" y="32" width="8" height="5" rx="1.5" fill="#D2FF52" stroke="#131313" stroke-width="1.5" />
          <circle class="fx-conf fx-conf-3" cx="70" cy="28" r="3.6" fill="#FFFFFF" stroke="#131313" stroke-width="1.5" />
          <circle class="fx-conf fx-conf-4" cx="56" cy="40" r="3.2" fill="#D2FF52" stroke="#131313" stroke-width="1.5" />
          <rect class="fx-conf fx-conf-5" x="78" y="40" width="7" height="4.5" rx="1.5" fill="#1C46F5" stroke="#131313" stroke-width="1.5" />
        </g>

        <!-- Wrong: Pale-blue sweat drop sliding down temple -->
        <g class="fx-var fx-sweat">
          <path d="M104 42 C104 42 110 50 110 54 C110 57.3 107.3 60 104 60 C100.7 60 98 57.3 98 54 C98 50 104 42 104 42 Z"
            fill="#7DD3FC" stroke="#131313" stroke-width="2.2" stroke-linejoin="round" />
          <circle cx="102.5" cy="53" r="1.2" fill="#FFFFFF" />
        </g>

        <!-- Wrong (defend): Bouncing ?! mark -->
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

        <!-- Complete: Gold Crown dropping from top -->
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
}

// ---- MICRO-INTERACTION 1: Lip-sync (mouth toggles open/closed 3-5 beats) ----
export function triggerMascotLipSync(targetSvg = null, beats = 4, stepMs = 120) {
  const svg = targetSvg || getGlobalMascotSvg();
  if (!svg) return;
  clearMascotLipSyncTimers();
  svg.classList.remove('is-talking');
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < beats * 2; i++) {
    const open = i % 2 === 0;
    mascotLipSyncTimers.push(setTimeout(() => {
      if (svg) svg.classList.toggle('is-talking', open);
    }, i * stepMs));
  }
  mascotLipSyncTimers.push(setTimeout(() => {
    if (svg) svg.classList.remove('is-talking');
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

export function showMascotBubble(msg, durationMs = 3000) {
  const bubble = document.getElementById('mascot-bubble');
  const txt = document.getElementById('mascot-bubble-txt');
  if (!bubble || !txt || !msg) return;
  clearTimeout(mascotBubbleTimer);
  txt.textContent = msg;
  bubble.style.setProperty('--bubble-shift-x', '0px');
  bubble.classList.add('is-visible');
  requestAnimationFrame(() => clampMascotBubbleInViewport());
  triggerMascotLipSync(getGlobalMascotSvg(), 4);
  if (durationMs > 0) {
    mascotBubbleTimer = setTimeout(() => {
      bubble.classList.remove('is-visible');
    }, durationMs);
  }
}

export function hideMascotBubble(e) {
  if (e) e.stopPropagation();
  clearTimeout(mascotBubbleTimer);
  document.getElementById('mascot-bubble')?.classList.remove('is-visible');
}

export function launchMascotBurst(includeHeart = false) {
  const layer = document.getElementById('mascot-burst-layer');
  if (!layer) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  layer.innerHTML = '';
  const colors = ['#CCFF00', '#1C46F5', '#FFFFFF', '#8CEB34'];
  const sparks = Array.from({ length: includeHeart ? 6 : 9 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / (includeHeart ? 6 : 9) + (Math.random() - 0.5) * 0.35;
    const dist = 32 + Math.random() * 32;
    const dx = Math.round(Math.cos(angle) * dist);
    const dy = Math.round(Math.sin(angle) * dist - 14);
    const rot = Math.round((Math.random() - 0.5) * 280);
    const dur = Math.round(480 + Math.random() * 220);
    const bg = colors[i % colors.length];
    return `<span class="mascot-spark-dot" style="background:${bg};--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--dur:${dur}ms"></span>`;
  }).join('');
  const heartHtml = includeHeart
    ? `<span class="mascot-poke-heart" style="--hx:${Math.round((Math.random() - 0.5) * 18)}px"><svg width="22" height="22" viewBox="0 0 24 24" fill="#FF5D8F" stroke="#131313" stroke-width="2.1" stroke-linejoin="round"><path d="M12 20.5 C12 20.5 3.5 15 3.5 9.2 C3.5 6.2 5.9 4 8.7 4 C10.4 4 11.4 4.9 12 6 C12.6 4.9 13.6 4 15.3 4 C18.1 4 20.5 6.2 20.5 9.2 C20.5 15 12 20.5 12 20.5 Z"/></svg></span>`
    : '';
  layer.innerHTML = sparks + heartHtml;
  setTimeout(() => { if (layer) layer.innerHTML = ''; }, 820);
}

export function mascotGreetBounce() {
  const svg = getGlobalMascotSvg();
  if (!svg) return;
  svg.classList.remove('is-greeting');
  void svg.getBoundingClientRect();
  svg.classList.add('is-greeting');
  setTimeout(() => svg.classList.remove('is-greeting'), 440);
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
    if (!modalOpen && !splashActive && (mascotCurrentState === 'thinking' || mascotCurrentState === 'late_night')) {
      setMascotState('thinking', 0, 'nudge');
      showMascotBubble(pickMascotLine('thinking'), 3200);
    }
  }, 15000);
}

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
      }, 95);
    }
  }, 120);
}

function scheduleMascotBlink() {
  clearTimeout(mascotBlinkTimer);
  // Natural blink every 3-4s (0.12s eyelid close; occasional cute double-blink)
  const delay = 3000 + Math.random() * 1000;
  mascotBlinkTimer = setTimeout(() => {
    const svg = getGlobalMascotSvg();
    if (svg && !['correct', 'complete'].includes(mascotCurrentState)) {
      const isDouble = mascotCurrentState === 'late_night' || Math.random() < 0.25;
      triggerMascotBlink(svg, isDouble);
      if (mascotCurrentState === 'late_night') {
        svg.classList.toggle('is-sleepy-smile');
      }
    }
    scheduleMascotBlink();
  }, delay);
}

function initMascotEyeTracking() {
  if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.addEventListener('pointermove', e => {
    if (mascotRafEye) return;
    const cx = e.clientX;
    const cy = e.clientY;
    mascotRafEye = requestAnimationFrame(() => {
      mascotRafEye = null;
      const btn = document.getElementById('global-mascot-btn');
      const svg = getGlobalMascotSvg();
      const pupils = svg?.querySelector('.eye-pupils');
      if (!btn || !svg || !pupils || mascotCurrentState === 'wrong') return;
      const rect = btn.getBoundingClientRect();
      const mx = rect.left + rect.width * 0.5;
      const my = rect.top + rect.height * 0.42;
      const dx = cx - mx;
      const dy = cy - my;
      const dist = Math.hypot(dx, dy) || 1;
      // Strictly clamped within ±2.5px so eyes never look cross-eyed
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
      safeState === 'start' ? 'wave' :
      safeState === 'wrong' ? 'peek' :
      safeState === 'correct' ? 'normal' :
      safeState === 'complete' ? 'jump' : 'default'
    );
    mascotCurrentState = safeState;
    mascotCurrentVariant = safeVariant;
    clearTimeout(mascotResetTimer);
    mascotResetTimer = null;

    const slot = document.getElementById('global-mascot-slot');
    if (slot) {
      let svg = slot.querySelector('.frog-svg');
      if (!svg) {
        slot.innerHTML = renderFrogMascot(safeState, '', safeVariant);
        svg = slot.querySelector('.frog-svg');
      }
      if (svg) {
        if (svg.getAttribute('data-state') === safeState && ['start', 'correct', 'wrong', 'complete'].includes(safeState)) {
          svg.setAttribute('data-state', 'thinking');
          void svg.getBoundingClientRect();
        }
        svg.setAttribute('data-state', safeState);
        svg.setAttribute('data-variant', safeVariant);
      }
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

  // MICRO-INTERACTION 2: Pudding jelly squish (scaleX 1.18, scaleY 0.82) -> Spring bounce + floating heart
  svg.classList.remove('is-poked');
  void svg.getBoundingClientRect();
  svg.classList.add('is-poked');
  setTimeout(() => svg.classList.remove('is-poked'), 560);

  launchMascotBurst(true);
  const { combo, streakCount } = mascotContextGetter();
  const reportOpen = !document.getElementById('report-modal')?.classList.contains('hidden');
  let tapGroup = 'start';
  if (reportOpen) {
    tapGroup = 'complete';
  } else if (isLateNightHour() && Math.random() < 0.55) {
    tapGroup = 'lateNight';
  } else if ((Number(streakCount) || 0) >= 3 && Math.random() < 0.35) {
    tapGroup = 'lateNight';
  } else if (combo >= 3) {
    tapGroup = 'correct';
  } else if (mascotCurrentState === 'thinking' && mascotCurrentVariant === 'nudge') {
    tapGroup = 'thinking';
  }
  const quote = pickMascotLine(tapGroup, { blendLateNight: tapGroup === 'start' });
  mascotTapIdx++;
  showMascotBubble(quote, 3000);

  const tapState = mascotTapIdx % 3 === 0 ? 'start' : (combo >= 3 ? 'correct' : 'start');
  const tapVariant = tapState === 'start' ? (mascotTapIdx % 2 === 0 ? 'bow' : 'wave') : 'combo-heart';
  setMascotState(tapState, 1450, tapVariant);
}
