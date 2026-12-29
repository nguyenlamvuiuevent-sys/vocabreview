// ---- Photo Booth Chứng Nhận Bé Giỏi (Mascot-Only Polaroid + 1080x1350 Canvas PNG Export) ----
import { ensureAudioCtx, unlockAudio, sfxPop } from './audio.js';
import { renderFrogMascot } from './mascot.js';
import {
  ICONS,
  drawCanvasBook,
  drawCanvasChick,
  drawCanvasTrophy,
  drawCanvasSparkle,
  drawCanvasStar,
  drawCanvasDot
} from './icons.js';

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

function formatNowParts(d = new Date()) {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return { timeStr: `${hh}:${mm}`, dateStr: `${dd}/${mo}/${yyyy}` };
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
  const { timeStr, dateStr } = formatNowParts(new Date());

  currentData = {
    theme: safeTheme,
    meta,
    wordsReviewed: Math.max(0, Math.floor(Number(wordsReviewed) || 0)),
    totalChicksEarned: Math.max(1, Math.floor(Number(totalChicksEarned) || 1)),
    bestFloors: Math.max(0, Math.floor(Number(bestFloors) || 0)),
    timeStr,
    dateStr,
    showToast
  };

  // Populate 5-tier 4:5 postcard certificate (MASCOT ONLY, 100% custom SVG icons, zero Unicode emojis)
  if (dom.ribbon) {
    dom.ribbon.innerHTML = `${ICONS.sparkle(14)}<span>CHỨNG NHẬN BÉ GIỎI</span>${ICONS.sparkle(14)}`;
  }
  if (dom.mascotSlot) {
    dom.mascotSlot.innerHTML = renderFrogMascot('trophy', 'pb-', 'happy');
  }
  if (dom.polaroidCap) {
    dom.polaroidCap.innerHTML = `${meta.studentName} &amp; ${meta.mascotName} ${ICONS.dot(5)} ${timeStr} ${ICONS.dot(5)} ${dateStr}`;
  }
  if (dom.statWords) dom.statWords.innerHTML = `${ICONS.book(16)}<span>${currentData.wordsReviewed} từ</span>`;
  if (dom.statChicks) dom.statChicks.innerHTML = `${ICONS.chick(16)}<span>+1 Gà</span>`;
  if (dom.statChicksSub) dom.statChicksSub.textContent = `Tổng ${currentData.totalChicksEarned}`;
  if (dom.statFloors) dom.statFloors.innerHTML = `${ICONS.trophy(16)}<span>${currentData.bestFloors} tầng</span>`;
  if (dom.praise) dom.praise.textContent = `"${meta.praise}"`;
  if (dom.footer) {
    dom.footer.innerHTML = `4Lingo ${ICONS.dot(5)} Chụp màn hình hoặc bấm Lưu ảnh nha!`;
  }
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

  // Inner soft rounded postcard + subtle polka-dot pattern + inner dashed frame
  drawRoundRect(c, 48, 48, W - 96, H - 96, 56);
  c.fillStyle = m.card;
  c.fill();

  c.save();
  drawRoundRect(c, 48, 48, W - 96, H - 96, 56);
  c.clip();
  c.fillStyle = 'rgba(46, 52, 64, 0.08)';
  for (let gx = 74; gx < W - 64; gx += 42) {
    for (let gy = 74; gy < H - 64; gy += 42) {
      c.beginPath();
      c.arc(gx, gy, 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();

  c.save();
  c.setLineDash([12, 10]);
  c.strokeStyle = 'rgba(46, 52, 64, 0.16)';
  c.lineWidth = 4;
  drawRoundRect(c, 72, 72, W - 144, H - 144, 42);
  c.stroke();
  c.restore();

  // 2. Centered Ribbon: CHỨNG NHẬN BÉ GIỎI + Pure Vector Sparkles
  drawRoundRect(c, 136, 128, W - 272, 92, 46);
  c.fillStyle = m.ribbon;
  c.fill();
  c.fillStyle = m.ribbonInk;
  c.font = '800 42px "Baloo 2", "Quicksand", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('CHỨNG NHẬN BÉ GIỎI', W / 2, 176);
  drawCanvasSparkle(c, W / 2 - 262, 174, 14, m.ribbonInk, null);
  drawCanvasSparkle(c, W / 2 + 262, 174, 14, m.ribbonInk, null);
  c.textBaseline = 'alphabetic';

  // 3. Polaroid Frame (Mascot-only + Bunting Flags + Edge Sparkles + Mini Seal)
  const px = 148;
  const py = 262;
  const pw = W - 296;
  const ph = 542;

  c.save();
  c.shadowColor = 'rgba(20, 30, 50, 0.14)';
  c.shadowBlur = 32;
  c.shadowOffsetY = 12;
  drawRoundRect(c, px, py, pw, ph, 32);
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.restore();

  c.strokeStyle = 'rgba(46, 52, 64, 0.09)';
  c.lineWidth = 3;
  drawRoundRect(c, px, py, pw, ph, 32);
  c.stroke();

  // Inner Polaroid backdrop
  const sx0 = px + 30;
  const sy0 = py + 30;
  const sw0 = pw - 60;
  const sh0 = ph - 126;
  drawRoundRect(c, sx0, sy0, sw0, sh0, 22);
  c.fillStyle = m.bgSoft;
  c.fill();

  // Mini pastel bunting flags in both top corners of Polaroid stage
  const drawFlag = (x1, y1, x2, y2, x3, y3, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3);
    c.closePath(); c.fill();
  };
  drawFlag(sx0 + 18, sy0 + 20, sx0 + 62, sy0 + 30, sx0 + 34, sy0 + 66, '#FFE87C');
  drawFlag(sx0 + 70, sy0 + 30, sx0 + 114, sy0 + 28, sx0 + 92, sy0 + 68, '#FFD1DC');
  drawFlag(sx0 + 122, sy0 + 24, sx0 + 162, sy0 + 14, sx0 + 146, sy0 + 54, '#A5D8FF');
  drawFlag(sx0 + sw0 - 18, sy0 + 20, sx0 + sw0 - 62, sy0 + 30, sx0 + sw0 - 34, sy0 + 66, '#DCF0C2');
  drawFlag(sx0 + sw0 - 70, sy0 + 30, sx0 + sw0 - 114, sy0 + 28, sx0 + sw0 - 92, sy0 + 68, '#FFE87C');
  drawFlag(sx0 + sw0 - 122, sy0 + 24, sx0 + sw0 - 162, sy0 + 14, sx0 + sw0 - 146, sy0 + 54, '#FFD1DC');

  // Edge confetti dots inside Polaroid
  for (const [cx, cy, cr, col] of [
    [sx0 + 52, sy0 + 150, 9, '#F4D35E'],
    [sx0 + sw0 - 52, sy0 + 145, 9, '#86C5FF'],
    [sx0 + 70, sy0 + sh0 - 64, 10, '#FFD1DC'],
    [sx0 + sw0 - 68, sy0 + sh0 - 74, 11, '#DCF0C2']
  ]) {
    c.fillStyle = col;
    c.beginPath(); c.arc(cx, cy, cr, 0, Math.PI * 2); c.fill();
  }

  // 2 Crisp Pastel Washi Tapes on top corners
  c.save();
  c.translate(px + 38, py + 6);
  c.rotate(-0.22);
  c.fillStyle = '#FFE87C';
  c.fillRect(-66, -20, 132, 40);
  c.restore();

  c.save();
  c.translate(px + pw - 38, py + 6);
  c.rotate(0.22);
  c.fillStyle = '#B8F0D2';
  c.fillRect(-66, -20, 132, 40);
  c.restore();

  // Draw active SVG mascot centered in Polaroid
  try {
    const svgHtml = renderFrogMascot('trophy', 'exp-', 'happy');
    const img = await svgStringToImage(svgHtml);
    const sz = 360;
    c.drawImage(img, (W - sz) / 2, py + 54, sz, sz);
  } catch (_) {}

  // Polaroid bottom caption (single timestamp location, vector dot separators!)
  c.fillStyle = m.ink;
  c.font = '700 30px "Mali", "Quicksand", sans-serif';
  c.textAlign = 'left';
  const capPart1 = `${m.studentName} & ${m.mascotName}`;
  const capPart2 = data.timeStr;
  const capPart3 = data.dateStr;
  const w1 = c.measureText(capPart1).width;
  const w2 = c.measureText(capPart2).width;
  const w3 = c.measureText(capPart3).width;
  const dotGap = 28;
  const capTotal = w1 + w2 + w3 + dotGap * 2;
  const capX = (W - capTotal) / 2;
  const capY = py + ph - 34;
  c.fillText(capPart1, capX, capY);
  drawCanvasDot(c, capX + w1 + dotGap / 2, capY - 9, 3.8, m.ink);
  c.fillText(capPart2, capX + w1 + dotGap, capY);
  drawCanvasDot(c, capX + w1 + dotGap + w2 + dotGap / 2, capY - 9, 3.8, m.ink);
  c.fillText(capPart3, capX + w1 + dotGap * 2 + w2, capY);

  // Mini circular Certification Seal at bottom-right of Polaroid (Vector Star!)
  c.save();
  c.translate(px + pw - 16, py + ph - 12);
  c.rotate(0.18);
  c.fillStyle = 'rgba(255, 255, 255, 0.96)';
  c.beginPath(); c.arc(0, 0, 58, 0, Math.PI * 2); c.fill();
  c.setLineDash([7, 5]);
  c.strokeStyle = m.ribbon;
  c.lineWidth = 4.5;
  c.beginPath(); c.arc(0, 0, 54, 0, Math.PI * 2); c.stroke();
  c.setLineDash([]);
  drawCanvasStar(c, 0, -14, 14, m.ribbon, null);
  c.fillStyle = m.ribbon;
  c.font = '800 22px "Baloo 2", sans-serif';
  c.textAlign = 'center';
  c.fillText('4Lingo', 0, 22);
  c.restore();

  // 4. 3 Achievement Stamps Row (100% Canvas 2D Vector Icons — ZERO Emoji fillText!)
  const stampY = 852;
  const stampH = 152;
  const gap = 24;
  const totalW = W - 180;
  const stampW = (totalW - gap * 2) / 3;
  const stamps = [
    { kind: 'book', val: `${data.wordsReviewed} từ`, sub: 'Đã ôn' },
    { kind: 'chick', val: '+1 Gà', sub: `Tổng ${data.totalChicksEarned}` },
    { kind: 'trophy', val: `${data.bestFloors} tầng`, sub: 'Kỷ lục' }
  ];

  stamps.forEach((st, idx) => {
    const sx = 90 + idx * (stampW + gap);
    drawRoundRect(c, sx, stampY, stampW, stampH, 28);
    c.fillStyle = idx === 1 ? m.accent : m.bgSoft;
    c.fill();
    c.strokeStyle = 'rgba(46, 52, 64, 0.14)';
    c.lineWidth = 3;
    c.stroke();

    // Top sticker bar
    c.save();
    drawRoundRect(c, sx, stampY, stampW, stampH, 28);
    c.clip();
    c.fillStyle = idx === 1 ? m.ribbon : m.bg;
    c.fillRect(sx, stampY, stampW, 11);
    c.restore();

    c.fillStyle = m.ink;
    c.font = '800 34px "Baloo 2", "Quicksand", sans-serif';
    const valW = c.measureText(st.val).width;
    const iconSize = 36;
    const pairGap = 10;
    const startX = sx + (stampW - (iconSize + pairGap + valW)) / 2;
    const iconCenterX = startX + iconSize / 2;
    const iconCenterY = stampY + 64;
    if (st.kind === 'book') drawCanvasBook(c, iconCenterX, iconCenterY, iconSize, m.ink);
    else if (st.kind === 'chick') drawCanvasChick(c, iconCenterX, iconCenterY, iconSize, m.ink);
    else drawCanvasTrophy(c, iconCenterX, iconCenterY, iconSize, m.ink);

    c.fillStyle = m.ink;
    c.textAlign = 'left';
    c.fillText(st.val, startX + iconSize + pairGap, stampY + 76);

    c.globalAlpha = 0.72;
    c.font = '700 24px "Be Vietnam Pro", "Quicksand", sans-serif';
    c.textAlign = 'center';
    c.fillText(st.sub, sx + stampW / 2, stampY + 120);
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

  // 6. Clean Footer + Tiny Credit (Vector Dot Separators, Zero Symbols)
  c.fillStyle = m.ink;
  c.globalAlpha = 0.62;
  c.font = '600 23px "Be Vietnam Pro", "Quicksand", sans-serif';
  c.textAlign = 'left';
  const fL = '4Lingo';
  const fR = 'Chụp màn hình hoặc bấm Lưu ảnh nha!';
  const fwL = c.measureText(fL).width;
  const fwR = c.measureText(fR).width;
  const fStart = (W - (fwL + 24 + fwR)) / 2;
  c.fillText(fL, fStart, H - 92);
  drawCanvasDot(c, fStart + fwL + 12, H - 99, 3, m.ink);
  c.fillText(fR, fStart + fwL + 24, H - 92);

  c.globalAlpha = 0.45;
  c.font = '500 18px "Be Vietnam Pro", "Quicksand", sans-serif';
  const cL = '© Lam Vu';
  const cR = '4Lingo';
  const cwL = c.measureText(cL).width;
  const cwR = c.measureText(cR).width;
  const cStart = (W - (cwL + 20 + cwR)) / 2;
  c.fillText(cL, cStart, H - 58);
  drawCanvasDot(c, cStart + cwL + 10, H - 64, 2.5, m.ink);
  c.fillText(cR, cStart + cwL + 20, H - 58);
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
    const filename = `4lingo-thanh-tich-${currentData.meta.slug}.png`;

    // 1. Mobile Native Share Sheet (Save Image directly to iOS/Android Photos)
    if (blob && typeof File !== 'undefined' && navigator.canShare) {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `4Lingo — Bé ${currentData.meta.studentName} học rất giỏi!`
          });
          currentData.showToast('Đã mở hộp chia sẻ / Lưu ảnh!');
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
    currentData.showToast(`Đã tải ảnh ${filename}!`);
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
