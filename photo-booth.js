// ---- Photo Booth Chứng Nhận Bé Giỏi (Mascot-Only Polaroid + 1080x1350 Canvas PNG Export) ----
import { ensureAudioCtx, unlockAudio, sfxPop } from './audio.js';
import { renderFrogMascot } from './mascot.js';

const MASCOT_META = {
  default: {
    mascotName: 'Ferb',
    studentName: 'Bo',
    slug: 'bo',
    bg: '#7AB556',
    bgSoft: '#EAF5E3',
    card: '#FFFFFF',
    ink: '#2E4722',
    accent: '#D8F3C5',
    ribbon: '#5E963D',
    ribbonInk: '#FFFFFF',
    washiA: '#FFD1DC',
    washiB: '#FFF3B0',
    praise: 'Chứng nhận Bo hôm nay học siêu đỉnh, Ferb cũng phải nể luôn á!'
  },
  bibi: {
    mascotName: 'BiBi',
    studentName: 'Bối',
    slug: 'boi',
    bg: '#7BB6F4',
    bgSoft: '#FFFDF0',
    card: '#FFFFFF',
    ink: '#3B3328',
    accent: '#FFE87C',
    ribbon: '#3B7DD8',
    ribbonInk: '#FFFFFF',
    washiA: '#FFE87C',
    washiB: '#B6D6FF',
    praise: 'Chứng nhận Bối chăm ngoan và giỏi giang lắm nha!'
  },
  luna: {
    mascotName: 'Luna',
    studentName: 'Suri',
    slug: 'suri',
    bg: '#F6C1C9',
    bgSoft: '#FFF6F7',
    card: '#FFFFFF',
    ink: '#4D383D',
    accent: '#DCF0C2',
    ribbon: '#D96B98',
    ribbonInk: '#FFFFFF',
    washiA: '#DCF0C2',
    washiB: '#FFE4EC',
    praise: 'Chứng nhận Suri học bài tuyệt vời, tự hào về Suri!'
  },
  paimon: {
    mascotName: 'Paimon',
    studentName: 'Rio',
    slug: 'rio',
    bg: '#EE964B',
    bgSoft: '#EBEBD3',
    card: '#FAF9F0',
    ink: '#083D77',
    accent: '#F4D35E',
    ribbon: '#083D77',
    ribbonInk: '#FFFFFF',
    washiA: '#F4D35E',
    washiB: '#86C5FF',
    praise: 'Yaaaa! Chứng nhận Rio siêu giỏi, ăn mừng thôi nào!'
  }
};

let isOpen = false;
let currentData = null;
const pbTimers = new Set();

function schedulePb(fn, ms) {
  const id = setTimeout(() => {
    pbTimers.delete(id);
    fn();
  }, ms);
  pbTimers.add(id);
  return id;
}

function clearPbTimers() {
  for (const id of pbTimers) clearTimeout(id);
  pbTimers.clear();
}

function formatNow(d = new Date()) {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm} • ${dd}/${mo}/${yyyy}`;
}

// Gentle WebAudio camera shutter "tách!" (soft filtered click + tiny mechanical slide)
function sfxCameraShutter() {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const dur = 0.055;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 2.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'bandpass';
    lpf.frequency.setValueAtTime(1600, now);
    lpf.Q.setValueAtTime(1.1, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(lpf);
    lpf.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    // Tiny soft mechanical settle click
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(260, now + 0.095);
    og.gain.setValueAtTime(0.0001, now + 0.04);
    og.gain.linearRampToValueAtTime(0.075, now + 0.048);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.11);
  } catch (_) {}
}

function getDom() {
  return {
    overlay: document.getElementById('photo-booth-modal'),
    flash: document.getElementById('pb-camera-flash'),
    confetti: document.getElementById('pb-edge-confetti'),
    card: document.getElementById('pb-card'),
    ribbon: document.getElementById('pb-ribbon-txt'),
    mascotSlot: document.getElementById('pb-mascot-slot'),
    polaroidCap: document.getElementById('pb-polaroid-caption'),
    statWords: document.getElementById('pb-stat-words'),
    statChicks: document.getElementById('pb-stat-chicks'),
    statChicksSub: document.getElementById('pb-stat-chicks-sub'),
    statFloors: document.getElementById('pb-stat-floors'),
    praise: document.getElementById('pb-praise-txt'),
    footer: document.getElementById('pb-footer-txt'),
    btnSave: document.getElementById('pb-btn-save'),
    btnClose: document.getElementById('pb-btn-close'),
    fallbackWrap: document.getElementById('pb-ios-fallback'),
    fallbackImg: document.getElementById('pb-ios-fallback-img'),
    fallbackClose: document.getElementById('pb-ios-fallback-close')
  };
}

function spawnEdgeConfetti(container) {
  if (!container) return;
  const colors = ['#FFE87C', '#FFD1DC', '#86C5FF', '#DCF0C2', '#FFFFFF'];
  const spots = [4, 9, 14, 86, 91, 96, 6, 94];
  container.innerHTML = spots.map((x, i) => `
    <span class="pb-confetti-dot" style="left:${x}%;background:${colors[i % colors.length]};--cdel:${i * 90}ms;--cdur:${2.4 + (i % 3) * 0.5}s"></span>
  `).join('');
}

export function openPhotoBooth({
  theme = 'bibi',
  wordsReviewed = 0,
  totalChicksEarned = 1,
  bestFloors = 0,
  showToast = () => {}
} = {}) {
  const dom = getDom();
  if (!dom.overlay || !dom.card) return;

  clearPbTimers();
  const safeTheme = MASCOT_META[theme] ? theme : 'bibi';
  const meta = MASCOT_META[safeTheme];
  const nowStr = formatNow(new Date());

  currentData = {
    theme: safeTheme,
    meta,
    wordsReviewed: Math.max(0, Math.floor(Number(wordsReviewed) || 0)),
    totalChicksEarned: Math.max(1, Math.floor(Number(totalChicksEarned) || 1)),
    bestFloors: Math.max(0, Math.floor(Number(bestFloors) || 0)),
    timestamp: nowStr,
    showToast
  };

  // Populate 5-tier 4:5 certificate content (MASCOT ONLY)
  if (dom.ribbon) dom.ribbon.textContent = `BÉ ${meta.studentName.toUpperCase()} HỌC RẤT GIỎI!`;
  if (dom.mascotSlot) {
    dom.mascotSlot.innerHTML = renderFrogMascot('trophy', 'pb-', 'happy');
  }
  if (dom.polaroidCap) {
    dom.polaroidCap.textContent = `${meta.studentName} & ${meta.mascotName} • ${nowStr}`;
  }
  if (dom.statWords) dom.statWords.textContent = `📖 ${currentData.wordsReviewed} từ`;
  if (dom.statChicks) dom.statChicks.textContent = `🐤 +1 Gà`;
  if (dom.statChicksSub) dom.statChicksSub.textContent = `Tổng ${currentData.totalChicksEarned}`;
  if (dom.statFloors) dom.statFloors.textContent = `🏆 ${currentData.bestFloors} tầng`;
  if (dom.praise) dom.praise.textContent = `"${meta.praise}"`;
  if (dom.footer) dom.footer.textContent = `${nowStr} • Chụp màn hình hoặc bấm Lưu ảnh nha! 📸`;
  if (dom.fallbackWrap) dom.fallbackWrap.classList.add('hidden');

  // Reset animation classes for clean 3-phase Polaroid print sequence
  dom.card.classList.remove('is-printed', 'is-stamps-in');
  if (dom.flash) dom.flash.classList.remove('is-flashing');
  if (dom.confetti) dom.confetti.innerHTML = '';

  isOpen = true;
  dom.overlay.classList.remove('hidden');
  document.body.classList.add('modal-open');

  // Phase 1 (0-150ms): Gentle camera shutter + white flash
  sfxCameraShutter();
  if (dom.flash) {
    void dom.flash.offsetWidth;
    dom.flash.classList.add('is-flashing');
  }

  // Phase 2 (150-650ms): Polaroid card slides out from top
  schedulePb(() => {
    if (!isOpen) return;
    dom.card.classList.add('is-printed');
  }, 140);

  // Phase 3 (650ms+): 3 stamps pop sequentially + subtle edge confetti
  schedulePb(() => {
    if (!isOpen) return;
    dom.card.classList.add('is-stamps-in');
    spawnEdgeConfetti(dom.confetti);
  }, 620);
}

export function closePhotoBooth() {
  if (!isOpen) return;
  isOpen = false;
  clearPbTimers();
  const dom = getDom();
  if (dom.overlay) dom.overlay.classList.add('hidden');
  if (dom.fallbackWrap) dom.fallbackWrap.classList.add('hidden');
  if (dom.confetti) dom.confetti.innerHTML = '';
  document.body.classList.remove('modal-open');
  sfxPop();
}

// ---- Pure HTML5 <canvas> 1080x1350 High-Res PNG Renderer (Zero External Libraries) ----
function drawRoundRect(c, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.arcTo(x + w, y, x + w, y + h, rad);
  c.arcTo(x + w, y + h, x, y + h, rad);
  c.arcTo(x, y + h, x, y, rad);
  c.arcTo(x, y, x + w, y, rad);
  c.closePath();
}

function wrapCanvasText(c, text, maxW) {
  const words = String(text || '').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (c.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function svgStringToImage(svgHtml) {
  return new Promise((resolve, reject) => {
    try {
      let clean = String(svgHtml || '').trim();
      if (!clean.includes('xmlns=')) {
        clean = clean.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      const encoded = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(clean);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = encoded;
    } catch (err) {
      reject(err);
    }
  });
}

async function renderCertificateCanvasBlob(data) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d');
  const m = data.meta;

  // 1. Soft theme background + subtle outer frame
  c.fillStyle = m.bg;
  c.fillRect(0, 0, W, H);

  // Inner soft rounded poster card
  drawRoundRect(c, 48, 48, W - 96, H - 96, 56);
  c.fillStyle = m.card;
  c.fill();

  // Subtle decorative corner dots
  c.fillStyle = m.accent;
  for (const [dx, dy, dr] of [[112, 118, 16], [W - 112, 118, 16], [116, H - 116, 12], [W - 116, H - 116, 12]]) {
    c.beginPath();
    c.arc(dx, dy, dr, 0, Math.PI * 2);
    c.fill();
  }

  // 2. Header & Ribbon
  c.fillStyle = m.ink;
  c.globalAlpha = 0.68;
  c.font = '700 28px "Quicksand", "Be Vietnam Pro", sans-serif';
  c.textAlign = 'center';
  c.fillText('LVUP! • CHỨNG NHẬN BÉ GIỎI', W / 2, 134);
  c.globalAlpha = 1;

  drawRoundRect(c, 130, 162, W - 260, 86, 43);
  c.fillStyle = m.ribbon;
  c.fill();
  c.fillStyle = m.ribbonInk;
  c.font = '800 40px "Baloo 2", "Quicksand", sans-serif';
  c.textBaseline = 'middle';
  c.fillText(`BÉ ${m.studentName.toUpperCase()} HỌC RẤT GIỎI!`, W / 2, 207);
  c.textBaseline = 'alphabetic';

  // 3. Polaroid Frame (Mascot-only!)
  const px = 148;
  const py = 286;
  const pw = W - 296;
  const ph = 528;

  c.save();
  c.shadowColor = 'rgba(20, 30, 50, 0.14)';
  c.shadowBlur = 32;
  c.shadowOffsetY = 12;
  drawRoundRect(c, px, py, pw, ph, 32);
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.restore();

  c.strokeStyle = 'rgba(0,0,0,0.08)';
  c.lineWidth = 3;
  drawRoundRect(c, px, py, pw, ph, 32);
  c.stroke();

  // Inner Polaroid sky backdrop
  drawRoundRect(c, px + 30, py + 30, pw - 60, ph - 122, 22);
  c.fillStyle = m.bgSoft;
  c.fill();

  // 2 Pastel Washi Tapes on top corners
  c.save();
  c.translate(px + 34, py + 8);
  c.rotate(-0.22);
  c.fillStyle = m.washiA;
  c.fillRect(-58, -18, 116, 36);
  c.restore();

  c.save();
  c.translate(px + pw - 34, py + 8);
  c.rotate(0.22);
  c.fillStyle = m.washiB;
  c.fillRect(-58, -18, 116, 36);
  c.restore();

  // Draw active SVG mascot centered in Polaroid
  try {
    const svgHtml = renderFrogMascot('trophy', 'exp-', 'happy');
    const img = await svgStringToImage(svgHtml);
    const sz = 360;
    c.drawImage(img, (W - sz) / 2, py + 52, sz, sz);
  } catch (_) {}

  // Polaroid bottom caption
  c.fillStyle = m.ink;
  c.font = '700 30px "Mali", "Quicksand", sans-serif';
  c.textAlign = 'center';
  c.fillText(`${m.studentName} & ${m.mascotName} • ${data.timestamp}`, W / 2, py + ph - 34);

  // 4. 3 Achievement Stamps Row
  const stampY = 856;
  const stampH = 148;
  const gap = 24;
  const totalW = W - 180;
  const stampW = (totalW - gap * 2) / 3;
  const stamps = [
    { val: `📖 ${data.wordsReviewed} từ`, sub: 'Đã ôn' },
    { val: `🐤 +1 Gà`, sub: `Tổng ${data.totalChicksEarned}` },
    { val: `🏆 ${data.bestFloors} tầng`, sub: 'Kỷ lục' }
  ];

  stamps.forEach((st, idx) => {
    const sx = 90 + idx * (stampW + gap);
    drawRoundRect(c, sx, stampY, stampW, stampH, 28);
    c.fillStyle = idx === 1 ? m.accent : m.bgSoft;
    c.fill();

    c.fillStyle = m.ink;
    c.font = '800 36px "Baloo 2", "Quicksand", sans-serif';
    c.textAlign = 'center';
    c.fillText(st.val, sx + stampW / 2, stampY + 72);

    c.globalAlpha = 0.7;
    c.font = '700 24px "Be Vietnam Pro", "Quicksand", sans-serif';
    c.fillText(st.sub, sx + stampW / 2, stampY + 116);
    c.globalAlpha = 1;
  });

  // 5. Mascot Praise Box
  const boxY = 1036;
  const boxH = 148;
  drawRoundRect(c, 90, boxY, W - 180, boxH, 30);
  c.fillStyle = m.bgSoft;
  c.fill();

  c.fillStyle = m.ink;
  c.font = '700 32px "Quicksand", "Be Vietnam Pro", sans-serif';
  c.textAlign = 'center';
  const lines = wrapCanvasText(c, `"${m.praise}"`, W - 250);
  const startY = boxY + (lines.length === 1 ? 86 : 64);
  lines.slice(0, 2).forEach((ln, idx) => {
    c.fillText(ln, W / 2, startY + idx * 46);
  });

  // 6. Clean Footer
  c.fillStyle = m.ink;
  c.globalAlpha = 0.62;
  c.font = '600 24px "Be Vietnam Pro", "Quicksand", sans-serif';
  c.fillText(`${data.timestamp} • LVUP! English Lab 📸`, W / 2, H - 82);
  c.globalAlpha = 1;

  return new Promise(resolve => {
    canvas.toBlob(blob => resolve({ blob, dataUrl: canvas.toDataURL('image/png') }), 'image/png');
  });
}

async function handleSavePng() {
  if (!currentData) return;
  unlockAudio();
  sfxPop();
  const dom = getDom();
  if (dom.btnSave) dom.btnSave.disabled = true;

  try {
    const { blob, dataUrl } = await renderCertificateCanvasBlob(currentData);
    const filename = `lvup-thanh-tich-${currentData.meta.slug}.png`;

    // 1. Mobile Native Share Sheet (Save Image directly to iOS/Android Photos)
    if (blob && typeof File !== 'undefined' && navigator.canShare) {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `LVUP! — Bé ${currentData.meta.studentName} học rất giỏi!`
          });
          currentData.showToast('📸 Đã mở hộp chia sẻ / Lưu ảnh!');
          return;
        } catch (shareErr) {
          if (shareErr && shareErr.name === 'AbortError') return;
        }
      }
    }

    // 2. Older iOS Safari fallback: display crisp <img> for long-press Save to Photos
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent || '')
      || (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints) > 1);
    if (isIos && dom.fallbackWrap && dom.fallbackImg) {
      dom.fallbackImg.src = dataUrl;
      dom.fallbackWrap.classList.remove('hidden');
      return;
    }

    // 3. Desktop / Standard Download
    const link = document.createElement('a');
    link.download = filename;
    link.href = blob ? URL.createObjectURL(blob) : dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    if (blob) setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    currentData.showToast(`💾 Đã tải ảnh ${filename}!`);
  } catch (_) {
    currentData.showToast('Không thể xuất ảnh — bé hãy chụp màn hình nha!');
  } finally {
    if (dom.btnSave) dom.btnSave.disabled = false;
  }
}

let bound = false;
export function initPhotoBooth() {
  if (bound) return;
  bound = true;
  const dom = getDom();
  dom.btnSave?.addEventListener('click', handleSavePng);
  dom.btnClose?.addEventListener('click', closePhotoBooth);
  dom.fallbackClose?.addEventListener('click', () => {
    dom.fallbackWrap?.classList.add('hidden');
  });
  dom.overlay?.addEventListener('click', e => {
    if (e.target === dom.overlay) closePhotoBooth();
  });
  document.addEventListener('keydown', e => {
    if (isOpen && e.key === 'Escape') {
      e.preventDefault();
      closePhotoBooth();
    }
  });
}
