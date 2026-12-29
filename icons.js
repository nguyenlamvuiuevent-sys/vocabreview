// ---- Centralized Hand-Drawn Chibi Pastel SVG & Canvas 2D Icon Artwork for 4Lingo ----
// Zero Unicode emojis, zero fragile font symbols, 100% custom vector artwork.

const INK = 'var(--flat-ink, #2E3440)';

function svgWrap(size, body, extraClass = '') {
  const s = Number(size) || 18;
  const cls = extraClass ? `ui-svg-icon ${extraClass}` : 'ui-svg-icon';
  return `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const ICONS = {
  chick: (size = 18) => svgWrap(size, `
    <circle cx="12" cy="13.5" r="7.5" fill="#FFE87C" stroke="${INK}" stroke-width="2.1"/>
    <path d="M10.2 6.4 C10.6 3.8 12.6 3.8 12.8 6.1 C13.8 4.4 15.2 5.2 14.3 6.8" fill="#FFE87C" stroke="${INK}" stroke-width="1.8"/>
    <circle cx="9.3" cy="12.6" r="1.2" fill="${INK}"/>
    <circle cx="14.7" cy="12.6" r="1.2" fill="${INK}"/>
    <ellipse cx="7.4" cy="14.7" rx="1.3" ry="0.8" fill="#FF9EC7" opacity="0.85"/>
    <ellipse cx="16.6" cy="14.7" rx="1.3" ry="0.8" fill="#FF9EC7" opacity="0.85"/>
    <path d="M10.8 14.2 L12 16 L13.2 14.2 Z" fill="#FB923C" stroke="${INK}" stroke-width="1.4"/>
  `),

  chickSleep: (size = 24) => svgWrap(size, `
    <circle cx="10.5" cy="14.5" r="6.8" fill="#FFE87C" stroke="${INK}" stroke-width="2"/>
    <path d="M7.6 14 Q8.7 15.1 9.8 14" stroke="${INK}" stroke-width="1.7"/>
    <path d="M11.6 14 Q12.7 15.1 13.8 14" stroke="${INK}" stroke-width="1.7"/>
    <path d="M9.8 15.8 L10.7 17 L11.6 15.8 Z" fill="#FB923C" stroke="${INK}" stroke-width="1.2"/>
    <path d="M16 5.5 H20 L16 9.5 H20" stroke="${INK}" stroke-width="1.9"/>
    <path d="M19 11 H21.8 L19 13.8 H21.8" stroke="${INK}" stroke-width="1.6"/>
  `),

  flame: (size = 16) => svgWrap(size, `
    <path d="M12.4 2.5 C12.4 2.5 18 7.2 18 13.2 A6 6 0 0 1 6 13.2 C6 9.6 8.3 6.9 9.5 5.6 C9.5 7.4 10.6 8.4 11.4 8.4 C11.1 6.2 11.7 4 12.4 2.5 Z" fill="#FB923C" stroke="${INK}" stroke-width="2"/>
    <path d="M12 10.5 C12 10.5 14.6 12.8 14.6 15.2 A2.6 2.6 0 0 1 9.4 15.2 C9.4 13.4 10.9 11.8 12 10.5 Z" fill="#FFE87C"/>
  `),

  book: (size = 18) => svgWrap(size, `
    <path d="M2.8 6.5 C5.4 5.3 9.2 5.5 12 7.4 C14.8 5.5 18.6 5.3 21.2 6.5 V18.2 C18.6 17 14.8 17.2 12 19 C9.2 17.2 5.4 17 2.8 18.2 Z" fill="#FFFDF5" stroke="${INK}" stroke-width="2"/>
    <path d="M12 7.4 V19" stroke="${INK}" stroke-width="1.9"/>
    <path d="M5.6 10.2 H9.3 M5.6 13.4 H9.3 M14.7 10.2 H18.4 M14.7 13.4 H18.4" stroke="#60A5FA" stroke-width="1.8"/>
  `),

  trophy: (size = 18) => svgWrap(size, `
    <path d="M7.2 4.5 H16.8 V10.2 A4.8 4.8 0 0 1 7.2 10.2 Z" fill="#FFE87C" stroke="${INK}" stroke-width="2"/>
    <path d="M7.2 6.4 H4.4 A2.2 2.2 0 0 0 4.4 10.8 H7.2" stroke="${INK}" stroke-width="1.9"/>
    <path d="M16.8 6.4 H19.6 A2.2 2.2 0 0 1 19.6 10.8 H16.8" stroke="${INK}" stroke-width="1.9"/>
    <path d="M12 15 V18.5 M8.5 19.2 H15.5" stroke="${INK}" stroke-width="2.2"/>
    <path d="M9.6 7.4 H14.4" stroke="#FFFFFF" stroke-width="1.5" opacity="0.8"/>
  `),

  crown: (size = 16) => svgWrap(size, `
    <path d="M3.5 17.5 L5.2 7.8 L9.4 11.6 L12 6 L14.6 11.6 L18.8 7.8 L20.5 17.5 Z" fill="#FFE87C" stroke="${INK}" stroke-width="2"/>
    <circle cx="12" cy="14.2" r="1.2" fill="#EF4444"/>
    <circle cx="8" cy="14.5" r="1" fill="#60A5FA"/>
    <circle cx="16" cy="14.5" r="1" fill="#60A5FA"/>
  `),

  heart: (size = 16) => svgWrap(size, `
    <path d="M12 20.2 C12 20.2 3.8 14.8 3.8 9.2 A4.4 4.4 0 0 1 12 6.8 A4.4 4.4 0 0 1 20.2 9.2 C20.2 14.8 12 20.2 12 20.2 Z" fill="#FB7185" stroke="${INK}" stroke-width="2"/>
    <path d="M7.5 8.8 A1.8 1.8 0 0 1 9.2 7.5" stroke="#FFFFFF" stroke-width="1.6" opacity="0.85"/>
  `),

  sparkle: (size = 16) => svgWrap(size, `
    <path d="M12 3 L14.1 9.9 L21 12 L14.1 14.1 L12 21 L9.9 14.1 L3 12 L9.9 9.9 Z" fill="#FFE87C" stroke="${INK}" stroke-width="1.9"/>
  `),

  star: (size = 16) => svgWrap(size, `
    <path d="M12 3 L14.7 8.6 L20.8 9.4 L16.3 13.7 L17.4 19.8 L12 16.9 L6.6 19.8 L7.7 13.7 L3.2 9.4 L9.3 8.6 Z" fill="#FFE87C" stroke="${INK}" stroke-width="1.9"/>
  `),

  bolt: (size = 15) => svgWrap(size, `
    <polygon points="13 2.5 4.5 13.5 11.5 13.5 10.5 21.5 19.5 10.5 12.5 10.5 13 2.5" fill="#FFE87C" stroke="${INK}" stroke-width="1.9"/>
  `),

  people: (size = 15) => svgWrap(size, `
    <circle cx="9.2" cy="8.5" r="3.2" fill="#86C5FF" stroke="${INK}" stroke-width="1.9"/>
    <path d="M3.8 19.2 C3.8 15.8 6.2 14 9.2 14 C12.2 14 14.6 15.8 14.6 19.2" fill="#86C5FF" stroke="${INK}" stroke-width="1.9"/>
    <circle cx="16.4" cy="9.4" r="2.4" fill="#FFD1DC" stroke="${INK}" stroke-width="1.8"/>
    <path d="M14.8 14.4 C17.5 14.5 19.8 16 20.2 19.2" stroke="${INK}" stroke-width="1.8"/>
  `),

  lock: (size = 15) => svgWrap(size, `
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="3" fill="#E2E8F0" stroke="${INK}" stroke-width="2"/>
    <path d="M8.5 10.5 V7.8 A3.5 3.5 0 0 1 15.5 7.8 V10.5" stroke="${INK}" stroke-width="2"/>
    <circle cx="12" cy="15.2" r="1.2" fill="${INK}"/>
  `),

  camera: (size = 17) => svgWrap(size, `
    <path d="M14.5 5 H9.5 L7.5 7.5 H4.5 A2 2 0 0 0 2.5 9.5 V18 A2 2 0 0 0 4.5 20 H19.5 A2 2 0 0 0 21.5 18 V9.5 A2 2 0 0 0 19.5 7.5 H16.5 Z" fill="#FFFDF5" stroke="currentColor" stroke-width="2"/>
    <circle cx="12" cy="13.5" r="3.2" fill="#86C5FF" stroke="currentColor" stroke-width="1.9"/>
  `),

  trash: (size = 16) => svgWrap(size, `
    <path d="M3.5 6.5 H20.5" stroke="currentColor" stroke-width="2.2"/>
    <path d="M18.5 6.5 V19 A2 2 0 0 1 16.5 21 H7.5 A2 2 0 0 1 5.5 19 V6.5" stroke="currentColor" stroke-width="2.2"/>
    <path d="M8.5 6.5 V4.5 A1.5 1.5 0 0 1 10 3 H14 A1.5 1.5 0 0 1 15.5 4.5 V6.5" stroke="currentColor" stroke-width="2.2"/>
    <path d="M10 11 V16.5 M14 11 V16.5" stroke="currentColor" stroke-width="2"/>
  `),

  pencil: (size = 15) => svgWrap(size, `
    <path d="M12 20 H20.5" stroke="currentColor" stroke-width="2.2"/>
    <path d="M16.5 3.8 A2.1 2.1 0 0 1 19.5 6.8 L7.4 18.9 L3.5 20 L4.6 16.1 Z" fill="#FFE87C" stroke="currentColor" stroke-width="2"/>
  `),

  speaker: (size = 16) => svgWrap(size, `
    <polygon points="11 5 6 9 2.5 9 2.5 15 6 15 11 19 11 5" stroke="currentColor" stroke-width="2.2"/>
    <path d="M15.2 8.8 A4.8 4.8 0 0 1 15.2 15.2" stroke="currentColor" stroke-width="2.2"/>
    <path d="M18.5 6 A8.8 8.8 0 0 1 18.5 18" stroke="currentColor" stroke-width="2.2"/>
  `),

  download: (size = 17) => svgWrap(size, `
    <path d="M20.5 15.5 V19 A2 2 0 0 1 18.5 21 H5.5 A2 2 0 0 1 3.5 19 V15.5" stroke="currentColor" stroke-width="2.3"/>
    <polyline points="7.5 10.5 12 15 16.5 10.5" stroke="currentColor" stroke-width="2.3"/>
    <line x1="12" y1="15" x2="12" y2="3.5" stroke="currentColor" stroke-width="2.3"/>
  `),

  check: (size = 16) => svgWrap(size, `
    <polyline points="20 6.5 9.5 17 4.5 12" stroke="currentColor" stroke-width="2.6"/>
  `),

  close: (size = 16) => svgWrap(size, `
    <path d="M18 6 L6 18 M6 6 L18 18" stroke="currentColor" stroke-width="2.6"/>
  `),

  arrowLeft: (size = 15) => svgWrap(size, `
    <path d="M19 12 H5 M11 6 L5 12 L11 18" stroke="currentColor" stroke-width="2.4"/>
  `),

  arrowRight: (size = 15) => svgWrap(size, `
    <path d="M5 12 H19 M13 6 L19 12 L13 18" stroke="currentColor" stroke-width="2.4"/>
  `),

  dot: (size = 6) => `<svg class="ui-svg-dot" width="${size}" height="${size}" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true"><circle cx="4" cy="4" r="3"/></svg>`
};

// ---- Pure Canvas 2D Hand-Drawn Icon Helpers (Zero Emoji fillText!) ----

export function drawCanvasDot(c, x, y, r = 3.5, color = '#2E3440') {
  c.save();
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function drawCanvasSparkle(c, x, y, r = 14, fill = '#FFE87C', stroke = '#2E3440') {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  c.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  c.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  c.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = Math.max(1.5, r * 0.14);
    c.stroke();
  }
  c.restore();
}

export function drawCanvasStar(c, x, y, r = 14, fill = '#FFE87C', stroke = '#2E3440') {
  c.save();
  c.translate(x, y);
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.46;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = Math.max(1.4, r * 0.14);
    c.lineJoin = 'round';
    c.stroke();
  }
  c.restore();
}

export function drawCanvasBook(c, x, y, s = 32, ink = '#2E3440') {
  c.save();
  c.translate(x, y);
  const hw = s * 0.52;
  const hh = s * 0.36;
  c.fillStyle = '#FFFFFF';
  c.strokeStyle = ink;
  c.lineWidth = Math.max(2, s * 0.08);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-hw, -hh * 0.8);
  c.quadraticCurveTo(-hw * 0.45, -hh * 1.15, 0, -hh * 0.55);
  c.quadraticCurveTo(hw * 0.45, -hh * 1.15, hw, -hh * 0.8);
  c.lineTo(hw, hh * 0.85);
  c.quadraticCurveTo(hw * 0.45, hh * 0.55, 0, hh);
  c.quadraticCurveTo(-hw * 0.45, hh * 0.55, -hw, hh * 0.85);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(0, -hh * 0.55);
  c.lineTo(0, hh);
  c.stroke();
  c.strokeStyle = '#60A5FA';
  c.lineWidth = Math.max(1.6, s * 0.065);
  c.beginPath();
  c.moveTo(-hw * 0.68, -hh * 0.15); c.lineTo(-hw * 0.25, -hh * 0.05);
  c.moveTo(-hw * 0.68, hh * 0.28); c.lineTo(-hw * 0.25, hh * 0.38);
  c.moveTo(hw * 0.25, -hh * 0.05); c.lineTo(hw * 0.68, -hh * 0.15);
  c.moveTo(hw * 0.25, hh * 0.38); c.lineTo(hw * 0.68, hh * 0.28);
  c.stroke();
  c.restore();
}

export function drawCanvasChick(c, x, y, s = 32, ink = '#2E3440') {
  c.save();
  c.translate(x, y);
  const r = s * 0.42;
  c.fillStyle = '#FFE87C';
  c.strokeStyle = ink;
  c.lineWidth = Math.max(2, s * 0.08);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.arc(0, r * 0.12, r, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Eyes
  c.fillStyle = ink;
  c.beginPath(); c.arc(-r * 0.34, 0, r * 0.14, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(r * 0.34, 0, r * 0.14, 0, Math.PI * 2); c.fill();
  // Blush
  c.fillStyle = '#FF9EC7';
  c.beginPath(); c.ellipse(-r * 0.58, r * 0.25, r * 0.18, r * 0.11, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(r * 0.58, r * 0.25, r * 0.18, r * 0.11, 0, 0, Math.PI * 2); c.fill();
  // Beak
  c.fillStyle = '#FB923C';
  c.beginPath();
  c.moveTo(-r * 0.18, r * 0.2);
  c.lineTo(0, r * 0.46);
  c.lineTo(r * 0.18, r * 0.2);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

export function drawCanvasTrophy(c, x, y, s = 32, ink = '#2E3440') {
  c.save();
  c.translate(x, y);
  const u = s / 24;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(2, s * 0.08);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // Handles
  c.beginPath();
  c.arc(-6 * u, -2.5 * u, 3 * u, Math.PI * 0.5, Math.PI * 1.5);
  c.stroke();
  c.beginPath();
  c.arc(6 * u, -2.5 * u, 3 * u, -Math.PI * 0.5, Math.PI * 0.5);
  c.stroke();
  // Cup body
  c.fillStyle = '#FFE87C';
  c.beginPath();
  c.moveTo(-5.5 * u, -7 * u);
  c.lineTo(5.5 * u, -7 * u);
  c.lineTo(5.5 * u, -1 * u);
  c.arc(0, -1 * u, 5.5 * u, 0, Math.PI);
  c.closePath();
  c.fill();
  c.stroke();
  // Stem & Base
  c.beginPath();
  c.moveTo(0, 4.5 * u);
  c.lineTo(0, 8.2 * u);
  c.moveTo(-4.2 * u, 8.5 * u);
  c.lineTo(4.2 * u, 8.5 * u);
  c.stroke();
  c.restore();
}

export function drawCanvasCrown(c, x, y, s = 22, ink = '#2E3440') {
  c.save();
  c.translate(x, y);
  const u = s / 24;
  c.fillStyle = '#FFE87C';
  c.strokeStyle = ink;
  c.lineWidth = Math.max(1.6, s * 0.09);
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-8 * u, 6 * u);
  c.lineTo(-6.5 * u, -4 * u);
  c.lineTo(-2.5 * u, 0);
  c.lineTo(0, -6 * u);
  c.lineTo(2.5 * u, 0);
  c.lineTo(6.5 * u, -4 * u);
  c.lineTo(8 * u, 6 * u);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

export function drawCanvasFlag(c, x, y, s = 14, color = '#EF4444', ink = '#2E3440') {
  c.save();
  c.translate(x, y);
  const u = s / 16;
  c.strokeStyle = ink;
  c.lineWidth = Math.max(1.6, s * 0.12);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-4 * u, 7 * u);
  c.lineTo(-4 * u, -7 * u);
  c.stroke();
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-4 * u, -7 * u);
  c.lineTo(7 * u, -3.5 * u);
  c.lineTo(-4 * u, 0.5 * u);
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}
