// ---- Kids-Designed Custom Inline SVG Mascots, Brand Icons & Gift Box ----
// Mode 1: Teacher Bibi (Yellow Grumpy Chick in Blue Shirt with Handbag)
// Mode 2: Kitty Luna (White/Pink Cute Girl Chick-Kitty Hybrid with Bow & Tear-Drop Reaction)

export const BIBI_LINES = {
  ready: [
    'Cô Bibi kiểm tra bài đây! Tập trung vào nhé!',
    'Hừm! Mở vở ra, học nghiêm túc nào trò cưng!',
    'Cô mang túi xách tới tận đây rồi, vào việc ngay!',
    'Không được lơ là đâu nha! Bắt đầu nào!'
  ],
  reading: [
    'Đọc kỹ câu ví dụ đi, đáp án ở ngay trước mắt!',
    'Đọc chậm rãi, phát âm cho chuẩn vào nhé!',
    'Cô Bibi đang chấm điểm phần đọc đó!'
  ],
  thinking: [
    'Hừm... suy nghĩ kỹ trước khi bấm nhé!',
    'Nhìn gì mà nhìn? Chọn đáp án đúng đi nào!',
    'Cần gợi ý thì bấm đèn pin, cô không trừ điểm đâu!',
    'Tập trung! Gần ra mô hình gà con rồi đó!'
  ],
  focus: [
    'Tập trung cao độ! Sai là cô nhíu mày đó nha!',
    'Từng chữ một cho chuẩn xác nào!',
    'Ánh mắt quyết tâm thế mới là học trò cô Bibi!'
  ],
  determined: [
    'Ôn lại từ khó nào! Lần này phải đúng 100%!',
    'Gặp lại từ cũ — giải quyết gọn gàng ngay!',
    'Đừng chịu thua nhé, cố lên nào!'
  ],
  combo: [
    'Ối giời ơi! Giỏi quá! Bắn pháo hoa luôn!!',
    'Tuyệt vời! Cô Bibi tự hào phát khóc rồi nè!',
    'Đúng liên tiếp! Quá xuất sắc trò cưng ơi!',
    '10 điểm không có nhưng! Pháo hoa rực rỡ!!'
  ],
  confused: [
    'Hừm! Sai nhẹ một xíu rồi, nhìn kỹ đáp án nhé!',
    'Chưa chuẩn lắm đâu! Ghi nhớ để lần sau phục thù!',
    'Không sao, sai mới nhớ lâu — làm lại nhé!'
  ],
  retry: [
    'Từ này lúc nãy sai đó! Lần này trả lời đúng ngay!',
    'Phục thù nào! Cô Bibi tin bạn làm được!'
  ],
  lateNight: [
    'Khuya rồi vẫn học à? Giỏi lắm nhưng nhớ ngủ sớm nhé!',
    'Học xong vòng này là đi ngủ liền nha trò cưng!'
  ],
  trophy: [
    'HOÀN HẢO! Pháo hoa nổ tung! Nhận mô hình gà con ngay!',
    'Xuất sắc 100%! Cô Bibi tặng thưởng xứng đáng nè!',
    'Đủ 10 mô hình gà con là đổi được Cúp vàng đó!'
  ],
  crying: [
    'Gần đạt 100% rồi! Thử lại một vòng nữa lấy gà con nhé!'
  ]
};

export const LUNA_LINES = {
  ready: [
    'Chào cậu~ Luna chờ cậu nãy giờ nè!',
    'Hôm nay tụi mình cùng mở hộp quà lấy gà con nha!',
    'Cố lên nhé, Luna luôn cổ vũ cho cậu đó~',
    'Trời nắng đẹp quá, học vài từ với Luna nha!'
  ],
  reading: [
    'Đọc nhẹ nhàng từng từ một với Luna nha~',
    'Câu ví dụ dễ thương ghê, đọc kỹ nhé cậu!'
  ],
  thinking: [
    'Cậu cứ thong thả suy nghĩ nha, Luna chờ~',
    'Bấm gợi ý nếu cần nè, Luna không mách ai đâu~',
    'Chọn đáp án cậu thấy đúng nhất nha!'
  ],
  focus: [
    'Suỵt~ Luna giữ im lặng để cậu tập trung nè!',
    'Cậu làm chăm chú nhìn đáng yêu quá đi~'
  ],
  determined: [
    'Tụi mình cùng vượt qua mấy từ khó này nha!',
    'Cố thêm chút nữa là có hộp quà gà con rồi!'
  ],
  combo: [
    'Yayyy! Đúng nữa rồi, cậu siêu đỉnh luôn á~',
    'Giỏi quá chừng! Luna thả tim cho cậu nè!',
    'Combo lấp lánh luôn! Cậu giỏi nhất hệ mặt trời!'
  ],
  confused: [
    'Huhu trượt nhẹ xíu rồi, lần sau cậu sẽ đúng mà~',
    'Không sao đâu nè, Luna ôm cậu cái rồi thử lại nha!'
  ],
  retry: [
    'Mình thử lại từ này nha, lần này chắc chắn đúng!'
  ],
  lateNight: [
    'Khuya rồi đó cậu ơi, học xong nhớ đắp chăn ngủ ngon nha~'
  ],
  trophy: [
    'Yayyy! Mở hộp quà nhận bé gà con siêu cưng đi nào!',
    'Cậu giỏi quá trời! Gà con đang chờ trong hộp quà nè!'
  ],
  crying: [
    'Huhu chưa nhận được bé gà con rồi... Thử lại với Luna nha!',
    'Đừng buồn nhé, học thêm một lượt nữa để đón gà con về nè!'
  ]
};

export function renderBibiMascot(state = 'thinking', idPrefix = '', variant = 'idle') {
  const safeState = state || 'thinking';
  const safeVar = variant || 'default';
  const isHappy = ['combo', 'trophy', 'ready'].includes(safeState) && safeVar !== 'grumpy';
  const isGrumpy = !isHappy && safeState !== 'late_night';
  const isSleepy = safeState === 'late_night';

  return `
    <svg class="frog-svg bibi-svg" data-theme="bibi" data-state="${safeState}" data-variant="${safeVar}" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Teacher Bibi (${safeState})">
      <!-- Ground Shadow -->
      <ellipse class="g-shadow" cx="70" cy="126" rx="34" ry="7" fill="#231F18" opacity="0.16" />

      <!-- Main Teacher Bibi Body Rig -->
      <g class="g-body">
        <!-- Feet -->
        <g class="bibi-feet">
          <path d="M55 113 L53 123 M53 123 L47 125 M53 123 L54 126 M53 123 L59 124" stroke="#FF8A2B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M81 113 L83 123 M83 123 L77 124 M83 123 L83 126 M83 123 L89 125" stroke="#FF8A2B" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
        </g>

        <!-- Head Crest Feathers -->
        <path d="M62 24 C58 12, 70 10, 71 21 C74 11, 85 15, 79 25" fill="#FFE869" stroke="#231F18" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />

        <!-- Round Fluffy Yellow Chick Head & Body Base -->
        <ellipse cx="68" cy="68" rx="37" ry="42" fill="#FFE869" stroke="#231F18" stroke-width="3" />
        <!-- Soft highlight on top of head -->
        <ellipse cx="56" cy="40" rx="12" ry="6" fill="#FFF8B8" opacity="0.7" transform="rotate(-14 56 40)" />

        <!-- BLUE SHIRT (Teacher Bibi's signature outfit!) -->
        <g class="bibi-shirt">
          <path d="M34 80 C34 74, 102 74, 102 80 L104 108 C104 114, 92 118, 68 118 C44 118, 32 114, 32 108 Z" fill="#3B82F6" stroke="#231F18" stroke-width="2.8" stroke-linejoin="round" />
          <!-- Shirt Collar -->
          <path d="M53 76 L68 88 L83 76" fill="#DBEAFE" stroke="#231F18" stroke-width="2.4" stroke-linejoin="round" />
          <path d="M68 88 L68 117" stroke="#1D4ED8" stroke-width="2" />
          <!-- Shirt Buttons -->
          <circle cx="68" cy="96" r="2.2" fill="#FFE869" stroke="#231F18" stroke-width="1.3" />
          <circle cx="68" cy="106" r="2.2" fill="#FFE869" stroke="#231F18" stroke-width="1.3" />
          <!-- Shirt Pocket -->
          <rect x="77" y="92" width="13" height="11" rx="2.5" fill="#2563EB" stroke="#231F18" stroke-width="1.8" />
          <path d="M81 92 L83 87" stroke="#FFE869" stroke-width="2.2" stroke-linecap="round" />
        </g>

        <!-- Left Wing (Blue sleeve + yellow wing tip) -->
        <g class="g-hand-left">
          <path d="M34 82 C21 85, 19 98, 28 103 C34 106, 38 99, 37 92" fill="#3B82F6" stroke="#231F18" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M27 97 C23 101, 27 107, 33 104" fill="#FFE869" stroke="#231F18" stroke-width="2.4" stroke-linecap="round" />
        </g>

        <!-- Right Wing + Cute HANDBAG! -->
        <g class="g-hand-right">
          <path d="M101 82 C114 85, 117 97, 108 102 C102 105, 98 99, 99 92" fill="#3B82F6" stroke="#231F18" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="M109 97 C113 101, 109 107, 103 104" fill="#FFE869" stroke="#231F18" stroke-width="2.4" stroke-linecap="round" />
          <!-- Cute Handbag hanging on Bibi's wing -->
          <g class="bibi-handbag" transform="translate(103, 95)">
            <!-- Handle -->
            <path d="M6 7 C6 -2, 18 -2, 18 7" fill="none" stroke="#9A3412" stroke-width="2.5" stroke-linecap="round" />
            <!-- Bag Body -->
            <rect x="1" y="7" width="22" height="19" rx="5" fill="#F97316" stroke="#231F18" stroke-width="2.3" />
            <!-- Flap -->
            <path d="M2 11 C8 16, 16 16, 22 11" fill="#FB923C" stroke="#231F18" stroke-width="2" />
            <!-- Gold Clasp -->
            <rect x="10" y="13" width="4.5" height="4.5" rx="1.2" fill="#FFE869" stroke="#231F18" stroke-width="1.3" />
          </g>
        </g>

        <!-- Rosy Cheeks -->
        <ellipse cx="44" cy="64" rx="5.5" ry="3.2" fill="#FF8DA1" opacity="${isHappy ? '0.85' : '0.45'}" />
        <ellipse cx="92" cy="64" rx="5.5" ry="3.2" fill="#FF8DA1" opacity="${isHappy ? '0.85' : '0.45'}" />

        <!-- EYES -->
        <g class="g-eyes">
          ${isHappy ? `
            <!-- Happy / Proud Sparkle Arch Eyes -->
            <path d="M47 55 Q54 47 61 55" stroke="#231F18" stroke-width="3.2" stroke-linecap="round" fill="none" />
            <path d="M75 55 Q82 47 89 55" stroke="#231F18" stroke-width="3.2" stroke-linecap="round" fill="none" />
            <g class="eye-pupils" opacity="0"><circle cx="54" cy="54" r="1" /><circle cx="82" cy="54" r="1" /></g>
          ` : isSleepy ? `
            <path d="M47 56 Q54 60 61 56" stroke="#231F18" stroke-width="3" stroke-linecap="round" fill="none" />
            <path d="M75 56 Q82 60 89 56" stroke="#231F18" stroke-width="3" stroke-linecap="round" fill="none" />
            <g class="eye-pupils" opacity="0"><circle cx="54" cy="56" r="1" /><circle cx="82" cy="56" r="1" /></g>
          ` : `
            <!-- Sclera -->
            <circle cx="54" cy="54" r="7.5" fill="#FFFFFF" stroke="#231F18" stroke-width="2.4" />
            <circle cx="82" cy="54" r="7.5" fill="#FFFFFF" stroke="#231F18" stroke-width="2.4" />
            <!-- Trackable Pupils -->
            <g class="eye-pupils">
              <circle cx="55" cy="54.5" r="4.2" fill="#231F18" />
              <circle cx="81" cy="54.5" r="4.2" fill="#231F18" />
              <circle cx="53.4" cy="52.6" r="1.5" fill="#FFFFFF" />
              <circle cx="79.4" cy="52.6" r="1.5" fill="#FFFFFF" />
            </g>
          `}

          <!-- Eyelids for blinking -->
          <g class="g-eyelids">
            <rect class="eyelid-blink" x="45" y="45" width="18" height="18" rx="8" fill="#FFE869" />
            <rect class="eyelid-blink" x="73" y="45" width="18" height="18" rx="8" fill="#FFE869" />
          </g>

          <!-- GRUMPY / ANGRY FURROWED EYEBROWS (Teacher Bibi's signature personality!) -->
          ${isGrumpy ? `
            <path d="M44 43 L62 49" stroke="#231F18" stroke-width="3.6" stroke-linecap="round" />
            <path d="M92 43 L74 49" stroke="#231F18" stroke-width="3.6" stroke-linecap="round" />
          ` : isHappy ? `
            <path d="M46 43 Q54 39 61 43" stroke="#231F18" stroke-width="2.6" stroke-linecap="round" />
            <path d="M75 43 Q82 39 90 43" stroke="#231F18" stroke-width="2.6" stroke-linecap="round" />
          ` : ''}
        </g>

        <!-- TINY ORANGE BEAK (Mouth + Lip-Sync) -->
        <g class="g-mouth">
          <path class="mouth-idle" d="M61 63 L68 71 L75 63 Q68 59 61 63 Z" fill="#FF8A2B" stroke="#231F18" stroke-width="2.2" stroke-linejoin="round" />
          <path class="mouth-talk-open" d="M61 62 L68 74 L75 62 Q68 58 61 62 Z" fill="#FF6B2B" stroke="#231F18" stroke-width="2.2" stroke-linejoin="round" />
          <path class="mouth-talk-mid" d="M62 63 L68 70 L74 63 Z" fill="#FF8A2B" stroke="#231F18" stroke-width="2.2" stroke-linejoin="round" />
        </g>
      </g>

      <!-- Expressive FX Layer (Anger vein when grumpy/confused, Sparkles & Star when happy/trophy!) -->
      <g class="g-fx">
        ${(safeState === 'confused' || safeState === 'determined' || safeState === 'retry') ? `
          <!-- Cute comic anger mark -->
          <g class="bibi-anger-mark" transform="translate(96, 22)">
            <path d="M0 7 Q5 7 5 2 M12 2 Q12 7 17 7 M5 16 Q5 11 0 11 M17 11 Q12 11 12 16" stroke="#EF4444" stroke-width="2.6" stroke-linecap="round" fill="none" />
          </g>
        ` : ''}
        ${isHappy ? `
          <path class="kid-fx-spark" d="M22 28 L25 35 L32 38 L25 41 L22 48 L19 41 L12 38 L19 35 Z" fill="#FFD426" stroke="#231F18" stroke-width="1.5" />
          <path class="kid-fx-spark" style="animation-delay:180ms" d="M114 22 L116.5 27.5 L122 30 L116.5 32.5 L114 38 L111.5 32.5 L106 30 L111.5 27.5 Z" fill="#3B82F6" stroke="#231F18" stroke-width="1.3" />
        ` : ''}
      </g>
    </svg>
  `;
}

export function renderLunaMascot(state = 'thinking', idPrefix = '', variant = 'idle') {
  const safeState = state || 'thinking';
  const safeVar = variant || 'default';
  const isCrying = safeState === 'crying' || (safeState === 'confused' && safeVar === 'cry');
  const isHappy = ['combo', 'trophy', 'ready'].includes(safeState) && !isCrying;
  const isSleepy = safeState === 'late_night';

  return `
    <svg class="frog-svg luna-svg" data-theme="luna" data-state="${safeState}" data-variant="${safeVar}" viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kitty Luna (${safeState})">
      <!-- Soft Pink Shadow -->
      <ellipse class="g-shadow" cx="70" cy="126" rx="34" ry="7" fill="#FF9EC7" opacity="0.32" />

      <!-- Main Kitty Luna Body Rig -->
      <g class="g-body">
        <!-- Tiny Cute Feet -->
        <ellipse cx="55" cy="117" rx="8" ry="5" fill="#FF9EC7" stroke="#2B1B24" stroke-width="2.4" />
        <ellipse cx="85" cy="117" rx="8" ry="5" fill="#FF9EC7" stroke="#2B1B24" stroke-width="2.4" />

        <!-- Cute Kitty Ears (chick-kitty hybrid!) -->
        <path d="M40 44 L34 20 L57 31 Z" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.8" stroke-linejoin="round" />
        <path d="M42 40 L39 27 L52 33 Z" fill="#FF85B8" />
        <path d="M100 44 L106 20 L83 31 Z" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.8" stroke-linejoin="round" />
        <path d="M98 40 L101 27 L88 33 Z" fill="#FF85B8" />

        <!-- Round Chubby Pink Body/Head -->
        <ellipse cx="70" cy="76" rx="40" ry="42" fill="#FFD6E8" stroke="#2B1B24" stroke-width="2.8" />
        <!-- Soft White Belly Patch -->
        <ellipse cx="70" cy="96" rx="22" ry="17" fill="#FFFFFF" opacity="0.92" />

        <!-- Cute Little Wing-Paws -->
        <path d="M31 79 C20 82, 20 96, 32 98" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.6" stroke-linecap="round" />
        <path d="M109 79 C120 82, 120 96, 108 98" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.6" stroke-linecap="round" />

        <!-- Signature Cute PINK BOW on top right -->
        <g class="luna-bow" transform="translate(76, 17) rotate(14)">
          <path d="M14 11 C7 3, 0 4, 1 11 C2 17, 9 18, 14 12 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.2" stroke-linejoin="round" />
          <path d="M17 11 C24 3, 31 4, 30 11 C29 17, 22 18, 17 12 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.2" stroke-linejoin="round" />
          <circle cx="15.5" cy="11.5" r="4" fill="#FFE869" stroke="#2B1B24" stroke-width="2.1" />
        </g>

        <!-- Delicate Kitty Whiskers -->
        <path d="M27 68 L38 69 M26 75 L37 74" stroke="#2B1B24" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <path d="M113 68 L102 69 M114 75 L103 74" stroke="#2B1B24" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />

        <!-- Rosy Blush Cheeks -->
        <ellipse cx="45" cy="72" rx="6.5" ry="3.8" fill="#FF85B8" opacity="0.65" />
        <ellipse cx="95" cy="72" rx="6.5" ry="3.8" fill="#FF85B8" opacity="0.65" />

        <!-- EYES -->
        <g class="g-eyes">
          ${isCrying ? `
            <!-- Watery Sad Crying Eyes -->
            <path d="M47 62 Q55 57 62 63" stroke="#2B1B24" stroke-width="3" stroke-linecap="round" fill="none" />
            <path d="M78 63 Q85 57 93 62" stroke="#2B1B24" stroke-width="3" stroke-linecap="round" fill="none" />
            <!-- Glossy Animated Tear Streams & Drops -->
            <g class="luna-tears">
              <path class="luna-tear-drop" d="M51 66 C48 73, 47 78, 51 81 C55 78, 54 73, 51 66 Z" fill="#60A5FA" stroke="#2563EB" stroke-width="1.4" />
              <path class="luna-tear-drop" style="animation-delay:280ms" d="M89 66 C86 73, 85 78, 89 81 C93 78, 92 73, 89 66 Z" fill="#60A5FA" stroke="#2563EB" stroke-width="1.4" />
              <circle class="luna-tear-drop" style="animation-delay:520ms" cx="48" cy="86" r="2.6" fill="#93C5FD" />
              <circle class="luna-tear-drop" style="animation-delay:700ms" cx="92" cy="86" r="2.6" fill="#93C5FD" />
            </g>
            <g class="eye-pupils" opacity="0"><circle cx="55" cy="61" r="1" /><circle cx="85" cy="61" r="1" /></g>
          ` : isHappy ? `
            <!-- Happy Kawaii Arch Eyes -->
            <path d="M47 62 Q55 53 63 62" stroke="#2B1B24" stroke-width="3.2" stroke-linecap="round" fill="none" />
            <path d="M77 62 Q85 53 93 62" stroke="#2B1B24" stroke-width="3.2" stroke-linecap="round" fill="none" />
            <g class="eye-pupils" opacity="0"><circle cx="55" cy="61" r="1" /><circle cx="85" cy="61" r="1" /></g>
          ` : isSleepy ? `
            <path d="M48 62 Q55 66 62 62" stroke="#2B1B24" stroke-width="2.8" stroke-linecap="round" fill="none" />
            <path d="M78 62 Q85 66 92 62" stroke="#2B1B24" stroke-width="2.8" stroke-linecap="round" fill="none" />
            <g class="eye-pupils" opacity="0"><circle cx="55" cy="62" r="1" /><circle cx="85" cy="62" r="1" /></g>
          ` : `
            <!-- Big Sparkly Kawaii Eyes -->
            <g class="eye-pupils">
              <circle cx="55" cy="61" r="6.8" fill="#2B1B24" />
              <circle cx="85" cy="61" r="6.8" fill="#2B1B24" />
              <circle cx="52.6" cy="58.4" r="2.4" fill="#FFFFFF" />
              <circle cx="82.6" cy="58.4" r="2.4" fill="#FFFFFF" />
              <circle cx="57.2" cy="63.4" r="1.2" fill="#FFFFFF" />
              <circle cx="87.2" cy="63.4" r="1.2" fill="#FFFFFF" />
            </g>
            <!-- Cute Eyelashes -->
            <path d="M46 57 L43 54 M94 57 L97 54" stroke="#2B1B24" stroke-width="2.2" stroke-linecap="round" />
          `}

          <!-- Eyelids for blinking -->
          <g class="g-eyelids">
            <rect class="eyelid-blink" x="47" y="53" width="16" height="16" rx="8" fill="#FFD6E8" />
            <rect class="eyelid-blink" x="77" y="53" width="16" height="16" rx="8" fill="#FFD6E8" />
          </g>
        </g>

        <!-- Cute Kitty-Chick Mouth + Lip-Sync -->
        <g class="g-mouth">
          ${isCrying ? `
            <path class="mouth-idle" d="M64 76 Q70 71 76 76" stroke="#2B1B24" stroke-width="2.5" stroke-linecap="round" fill="none" />
            <ellipse class="mouth-talk-open" cx="70" cy="75" rx="4.5" ry="3.5" fill="#FF85B8" stroke="#2B1B24" stroke-width="2" />
            <path class="mouth-talk-mid" d="M65 75 Q70 72 75 75" stroke="#2B1B24" stroke-width="2.4" stroke-linecap="round" fill="none" />
          ` : `
            <path class="mouth-idle" d="M64 71 Q67 75 70 71 Q73 75 76 71" stroke="#2B1B24" stroke-width="2.4" stroke-linecap="round" fill="none" />
            <ellipse class="mouth-talk-open" cx="70" cy="73" rx="4.5" ry="4" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2" />
            <path class="mouth-talk-mid" d="M65 72 Q70 76 75 72" stroke="#2B1B24" stroke-width="2.4" stroke-linecap="round" fill="none" />
          `}
        </g>
      </g>

      <!-- Cute Floating Sparkle / Heart FX -->
      <g class="g-fx">
        ${isHappy ? `
          <path class="kid-fx-spark" d="M24 38 C24 34, 18 34, 18 38 C18 42, 24 46, 24 46 C24 46, 30 42, 30 38 C30 34, 24 34, 24 38 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="1.5" />
          <path class="kid-fx-spark" style="animation-delay:220ms" d="M116 32 L118 37 L123 39 L118 41 L116 46 L114 41 L109 39 L114 37 Z" fill="#FFE869" stroke="#2B1B24" stroke-width="1.3" />
        ` : ''}
      </g>
    </svg>
  `;
}

export function renderBrandIconSvg(theme = 'bibi', size = 36) {
  if (theme === 'luna') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logo Kitty Luna">
      <rect x="3" y="3" width="58" height="58" rx="18" fill="#FFEAF3" stroke="#2B1B24" stroke-width="3.5" />
      <path d="M18 28 L15 14 L27 21 Z" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.6" stroke-linejoin="round" />
      <path d="M46 28 L49 14 L37 21 Z" fill="#FFC4DF" stroke="#2B1B24" stroke-width="2.6" stroke-linejoin="round" />
      <circle cx="32" cy="36" r="18" fill="#FFD6E8" stroke="#2B1B24" stroke-width="2.8" />
      <path d="M37 16 C33 11, 29 12, 30 16 C31 19, 34 19, 37 17 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="1.8" />
      <path d="M39 16 C43 11, 47 12, 46 16 C45 19, 42 19, 39 17 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="1.8" />
      <circle cx="38" cy="16.5" r="2.2" fill="#FFE869" stroke="#2B1B24" stroke-width="1.4" />
      <circle cx="25.5" cy="34" r="3" fill="#2B1B24" />
      <circle cx="38.5" cy="34" r="3" fill="#2B1B24" />
      <circle cx="24.5" cy="33" r="1.1" fill="#FFFFFF" />
      <circle cx="37.5" cy="33" r="1.1" fill="#FFFFFF" />
      <ellipse cx="20.5" cy="38.5" rx="3" ry="1.8" fill="#FF85B8" opacity="0.7" />
      <ellipse cx="43.5" cy="38.5" rx="3" ry="1.8" fill="#FF85B8" opacity="0.7" />
      <path d="M29 39.5 Q30.5 41.5 32 39.5 Q33.5 41.5 35 39.5" stroke="#2B1B24" stroke-width="2.1" stroke-linecap="round" fill="none" />
    </svg>`;
  }

  // Teacher Bibi mini icon (Yellow grumpy chick + blue shirt collar)
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Logo Teacher Bibi">
    <rect x="3" y="3" width="58" height="58" rx="18" fill="#FFE869" stroke="#231F18" stroke-width="3.5" />
    <path d="M29 14 C27 9, 33 8, 34 13 C36 9, 41 11, 38 15" fill="#FFD426" stroke="#231F18" stroke-width="2.2" stroke-linecap="round" />
    <ellipse cx="32" cy="34" rx="18" ry="19" fill="#FFF2A6" stroke="#231F18" stroke-width="2.8" />
    <path d="M16 44 C18 41, 46 41, 48 44 L47 52 C43 55, 21 55, 17 52 Z" fill="#3B82F6" stroke="#231F18" stroke-width="2.4" />
    <circle cx="25.5" cy="31" r="3" fill="#231F18" />
    <circle cx="38.5" cy="31" r="3" fill="#231F18" />
    <path d="M21 25 L29 28.5" stroke="#231F18" stroke-width="2.8" stroke-linecap="round" />
    <path d="M43 25 L35 28.5" stroke="#231F18" stroke-width="2.8" stroke-linecap="round" />
    <path d="M28.5 35.5 L32 39.5 L35.5 35.5 Z" fill="#FF8A2B" stroke="#231F18" stroke-width="1.8" stroke-linejoin="round" />
  </svg>`;
}

export function renderGiftBoxSvg(opened = false, wonChick = false) {
  if (!opened) {
    return `<svg class="gift-box-svg is-closed" width="96" height="96" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="50" cy="88" rx="28" ry="6" fill="#FF9EC7" opacity="0.32" />
      <!-- Box Base -->
      <rect x="20" y="42" width="60" height="44" rx="8" fill="#FFEAF3" stroke="#2B1B24" stroke-width="3" />
      <rect x="44" y="42" width="12" height="44" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.4" />
      <!-- Lid -->
      <g class="gift-lid">
        <rect x="15" y="28" width="70" height="16" rx="6" fill="#FF9EC7" stroke="#2B1B24" stroke-width="3" />
        <rect x="44" y="28" width="12" height="16" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.4" />
        <!-- Ribbon Bow -->
        <path d="M48 27 C37 14, 24 16, 28 25 C31 30, 42 29, 48 27 Z" fill="#FFE869" stroke="#2B1B24" stroke-width="2.5" stroke-linejoin="round" />
        <path d="M52 27 C63 14, 76 16, 72 25 C69 30, 58 29, 52 27 Z" fill="#FFE869" stroke="#2B1B24" stroke-width="2.5" stroke-linejoin="round" />
        <circle cx="50" cy="27" r="4.5" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.2" />
      </g>
    </svg>`;
  }

  return `<svg class="gift-box-svg is-opened" width="104" height="104" viewBox="0 0 104 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <ellipse cx="52" cy="92" rx="28" ry="6" fill="#FF9EC7" opacity="0.32" />
    <!-- Popped Lid -->
    <g transform="translate(8, -6) rotate(-18 50 32)">
      <rect x="16" y="18" width="66" height="14" rx="5" fill="#FF9EC7" stroke="#2B1B24" stroke-width="2.6" />
      <rect x="43" y="18" width="12" height="14" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2" />
    </g>
    ${wonChick ? `
      <!-- Cute Baby Chick popping out! -->
      <g class="gift-chick-pop">
        <path d="M49 25 C49 20, 54 19, 55 23 C57 20, 61 22, 58 26" fill="#FFE047" stroke="#231F18" stroke-width="2" stroke-linecap="round" />
        <ellipse cx="52" cy="46" rx="18" ry="17" fill="#FFE869" stroke="#231F18" stroke-width="2.8" />
        <circle cx="45.5" cy="43" r="2.6" fill="#231F18" />
        <circle cx="58.5" cy="43" r="2.6" fill="#231F18" />
        <circle cx="44.7" cy="42" r="0.9" fill="#FFFFFF" />
        <circle cx="57.7" cy="42" r="0.9" fill="#FFFFFF" />
        <ellipse cx="41.5" cy="47" rx="2.8" ry="1.6" fill="#FF85B8" opacity="0.8" />
        <ellipse cx="62.5" cy="47" rx="2.8" ry="1.6" fill="#FF85B8" opacity="0.8" />
        <path d="M49 46.5 L52 51 L55 46.5 Z" fill="#FF8A2B" stroke="#231F18" stroke-width="1.8" stroke-linejoin="round" />
        <path d="M24 24 L26 29 L31 31 L26 33 L24 38 L22 33 L17 31 L22 29 Z" fill="#FFE869" stroke="#231F18" stroke-width="1.3" />
        <path d="M84 22 L86 26 L90 28 L86 30 L84 34 L82 30 L78 28 L82 26 Z" fill="#FF6BA9" stroke="#2B1B24" stroke-width="1.3" />
      </g>
    ` : `
      <!-- Empty Puff Cloud -->
      <g opacity="0.8">
        <circle cx="44" cy="42" r="7" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.8" />
        <circle cx="55" cy="38" r="9" fill="#F1F5F9" stroke="#94A3B8" stroke-width="1.8" />
        <circle cx="63" cy="44" r="6" fill="#E2E8F0" stroke="#94A3B8" stroke-width="1.8" />
      </g>
    `}
    <!-- Open Box Base -->
    <rect x="22" y="52" width="60" height="38" rx="8" fill="#FFEAF3" stroke="#2B1B24" stroke-width="3" />
    <rect x="46" y="52" width="12" height="38" fill="#FF6BA9" stroke="#2B1B24" stroke-width="2.4" />
  </svg>`;
}
