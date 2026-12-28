// ---- 60fps Lightweight Canvas Fireworks & Sparkle Engine ----
// GPU-friendly fullscreen overlay canvas (pointer-events: none), auto-cleans when idle.

let fwCanvas = null;
let fwCtx = null;
let fwParticles = [];
let fwRafId = null;
let fwResizeBound = false;

const PALETTES = {
  bibi: ['#FFE869', '#FFD426', '#3B82F6', '#FF7849', '#FF9EC7', '#22C55E', '#FFFFFF'],
  luna: ['#FF9EC7', '#FF6BA9', '#FFE869', '#A78BFA', '#60A5FA', '#FFC4DF', '#FFFFFF'],
  trophy: ['#FFD426', '#FFE869', '#FF9E1B', '#3B82F6', '#FF6BA9', '#FFFFFF']
};

function ensureCanvas() {
  if (!fwCanvas) {
    fwCanvas = document.createElement('canvas');
    fwCanvas.id = 'lvup-fireworks-canvas';
    fwCanvas.setAttribute('aria-hidden', 'true');
    fwCanvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:95;';
    document.body.appendChild(fwCanvas);
    fwCtx = fwCanvas.getContext('2d');
  }
  resizeCanvas();
  if (!fwResizeBound) {
    fwResizeBound = true;
    window.addEventListener('resize', resizeCanvas, { passive: true });
  }
  return fwCanvas;
}

function resizeCanvas() {
  if (!fwCanvas || !fwCtx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  fwCanvas.width = Math.round(w * dpr);
  fwCanvas.height = Math.round(h * dpr);
  fwCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function spawnBurst(cx, cy, palette, count = 34, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
    const speed = (2.2 + Math.random() * 5.2) * power;
    const shape = i % 5 === 0 ? 'star' : (i % 3 === 0 ? 'rect' : 'dot');
    fwParticles.push({
      x: cx,
      y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.2 * power,
      size: shape === 'star' ? 5.5 + Math.random() * 2.5 : 3 + Math.random() * 3.5,
      color: palette[i % palette.length],
      alpha: 1,
      decay: 0.013 + Math.random() * 0.012,
      gravity: 0.11 + Math.random() * 0.05,
      drag: 0.965,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
      shape
    });
  }
}

function drawStar(ctx, x, y, r, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const a2 = a + Math.PI / 4;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a2) * r * 0.42, Math.sin(a2) * r * 0.42);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function tickFireworks() {
  if (!fwCtx || !fwCanvas) {
    fwRafId = null;
    return;
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  fwCtx.clearRect(0, 0, w, h);

  for (let i = fwParticles.length - 1; i >= 0; i--) {
    const p = fwParticles[i];
    p.vx *= p.drag;
    p.vy = p.vy * p.drag + p.gravity;
    p.x += p.vx;
    p.y += p.vy;
    p.rot += p.vrot;
    p.alpha -= p.decay;

    if (p.alpha <= 0.02 || p.y > h + 40) {
      fwParticles.splice(i, 1);
      continue;
    }

    fwCtx.save();
    fwCtx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
    fwCtx.fillStyle = p.color;
    if (p.shape === 'star') {
      drawStar(fwCtx, p.x, p.y, p.size, p.rot);
    } else if (p.shape === 'rect') {
      fwCtx.translate(p.x, p.y);
      fwCtx.rotate(p.rot);
      fwCtx.fillRect(-p.size * 0.7, -p.size * 0.4, p.size * 1.4, p.size * 0.8);
    } else {
      fwCtx.beginPath();
      fwCtx.arc(p.x, p.y, p.size * 0.55, 0, Math.PI * 2);
      fwCtx.fill();
    }
    fwCtx.restore();
  }

  if (fwParticles.length > 0) {
    fwRafId = requestAnimationFrame(tickFireworks);
  } else {
    fwCtx.clearRect(0, 0, w, h);
    fwRafId = null;
  }
}

export function launchFireworks({ theme = 'bibi', intensity = 'normal' } = {}) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  ensureCanvas();
  const palette = PALETTES[theme] || PALETTES.bibi;
  const w = window.innerWidth;
  const h = window.innerHeight;

  const bursts = intensity === 'grand'
    ? [
        { x: w * 0.25, y: h * 0.28, delay: 0, count: 40, power: 1.15 },
        { x: w * 0.75, y: h * 0.26, delay: 180, count: 40, power: 1.15 },
        { x: w * 0.5, y: h * 0.22, delay: 380, count: 52, power: 1.3 },
        { x: w * 0.32, y: h * 0.42, delay: 620, count: 36, power: 1.05 },
        { x: w * 0.68, y: h * 0.4, delay: 800, count: 36, power: 1.05 }
      ]
    : intensity === 'mini'
      ? [
          { x: w * 0.5, y: h * 0.34, delay: 0, count: 24, power: 0.9 }
        ]
      : [
          { x: w * 0.28, y: h * 0.3, delay: 0, count: 34, power: 1.05 },
          { x: w * 0.72, y: h * 0.28, delay: 220, count: 34, power: 1.05 },
          { x: w * 0.5, y: h * 0.24, delay: 440, count: 42, power: 1.15 }
        ];

  bursts.forEach(b => {
    setTimeout(() => {
      spawnBurst(b.x, b.y, palette, b.count, b.power);
      if (!fwRafId) {
        fwRafId = requestAnimationFrame(tickFireworks);
      }
    }, b.delay);
  });
}
