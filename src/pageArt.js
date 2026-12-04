// Paints one side of a page onto a 2D canvas. The canvas becomes a texture.
// Everything is data-driven: see sampleData.js for the page schema.
//
// Coordinates are fractions of the page: x, y = element centre (0..1),
// w / size = fraction of page width. Rotation is in degrees.

const TAU = Math.PI * 2;
export const FONT_NAME = 'Caveat';
export const FONT_HAND = `'${FONT_NAME}','Gaegu','Segoe Script','Bradley Hand','Comic Sans MS',cursive`;

/* ───────────── loading ───────────── */

const imageCache = new Map();
export function loadImage(src) {
  if (!imageCache.has(src)) {
    imageCache.set(
      src,
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous'; // needed so WebGL may read the pixels
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null); // falls back to a placeholder
        img.src = src;
      })
    );
  }
  return imageCache.get(src);
}

/** Resolves to { [src]: HTMLImageElement | null } once images + font are ready. */
export async function preparePage(page) {
  const srcs = [...new Set((page?.elements ?? []).map((e) => e.src).filter(Boolean))];
  const font =
    typeof document !== 'undefined' && document.fonts?.load
      ? Promise.race([
          document.fonts.load(`40px ${FONT_NAME}`).catch(() => {}),
          new Promise((r) => setTimeout(r, 1200)),
        ])
      : null;
  const [entries] = await Promise.all([
    Promise.all(srcs.map(async (s) => [s, await loadImage(s)])),
    font,
  ]);
  return Object.fromEntries(entries);
}

/* ───────────── paper grain ───────────── */

export function noiseCanvas(size = 128, min = 232) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const d = ctx.createImageData(size, size);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = min + Math.random() * (255 - min);
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0);
  return c;
}

let grain;
const getGrain = () => (grain ??= noiseCanvas(128, 228));

/* ───────────── small helpers ───────────── */

const rad = (d) => (d * Math.PI) / 180;

function at(ctx, x, y, deg, fn) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rad(deg || 0));
  fn();
  ctx.restore();
}

function dropShadow(ctx, blur, offset, alpha = 0.3) {
  ctx.shadowColor = `rgba(45,28,12,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.shadowOffsetX = offset * 0.4;
  ctx.shadowOffsetY = offset;
}
function noShadow(ctx) {
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw an image cropped to fill a w×h box centred on the origin. */
function drawCover(ctx, img, w, h) {
  if (!img) {
    const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    g.addColorStop(0, '#f6d6e2');
    g.addColorStop(1, '#cfe2cf');
    ctx.fillStyle = g;
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.arc(w * 0.18, -h * 0.18, w * 0.09, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,150,110,.55)';
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w * 0.2, h * 0.02);
    ctx.lineTo(w * 0.05, h / 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.1, h / 2);
    ctx.lineTo(w * 0.22, -h * 0.08);
    ctx.lineTo(w / 2, h / 2);
    ctx.fill();
    return;
  }
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h);
}

/* ───────────── backgrounds ───────────── */

function paintBackground(ctx, W, H, bg = {}, u) {
  const { type = 'paper', color = '#f7f0e1', accent = 'rgba(255,255,255,.6)' } = bg;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);

  if (type === 'swirl') {
    const cx = W / 2;
    const cy = H / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, H * 0.75);
    g.addColorStop(0, 'rgba(255,255,255,.22)');
    g.addColorStop(1, 'rgba(20,40,10,.16)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = accent;
    for (let k = 1; k < 17; k++) {
      const r = k * W * 0.052;
      const n = Math.floor((TAU * r) / (12 * u));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        const wob = 1 + 0.12 * Math.sin(a * 3 + k * 0.8) + 0.05 * Math.sin(a * 5 - k);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r * wob, cy + Math.sin(a) * r * wob * 1.3, 2.2 * u, 0, TAU);
        ctx.fill();
      }
    }
  } else if (type === 'dots') {
    ctx.fillStyle = accent;
    const s = 46 * u;
    for (let y = s / 2, row = 0; y < H + s; y += s, row++) {
      for (let x = ((row % 2) * s) / 2; x < W + s; x += s) {
        ctx.beginPath();
        ctx.arc(x, y, 5 * u, 0, TAU);
        ctx.fill();
      }
    }
  } else if (type === 'lines' || type === 'grid') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2 * u;
    for (let y = 90 * u; y < H; y += 44 * u) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    if (type === 'grid') {
      for (let x = 44 * u; x < W; x += 44 * u) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
    }
  }
}

/* ───────────── elements ─────────────
   every painter has the same signature: (ctx, el, img, W, H, u) */

function photo(ctx, el, img, W, H, u) {
  const frame = el.frame ?? 'plain';
  const w = el.w * W;
  const h = frame === 'circle' ? w : w / (el.ratio ?? 1);

  at(ctx, el.x * W, el.y * H, el.rotate, () => {
    if (frame === 'circle') {
      dropShadow(ctx, 14 * u, 5 * u);
      ctx.fillStyle = el.frameColor ?? '#fffdf8';
      ctx.beginPath();
      ctx.arc(0, 0, w / 2, 0, TAU);
      ctx.fill();
      noShadow(ctx);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, w / 2 - 7 * u, 0, TAU);
      ctx.clip();
      drawCover(ctx, img, w, w);
      ctx.restore();
      return;
    }

    if (frame === 'scallop') {
      const pad = 24 * u;
      const fw = w + pad * 2;
      const fh = h + pad * 2;
      const r = 9 * u;
      const step = r * 1.5;
      const inset = r * 0.4;
      dropShadow(ctx, 14 * u, 5 * u);
      ctx.fillStyle = el.frameColor ?? '#c4b1ec';
      ctx.beginPath();
      ctx.rect(-fw / 2 + inset, -fh / 2 + inset, fw - inset * 2, fh - inset * 2);
      for (let x = -fw / 2 + r; x <= fw / 2 - r + 0.1; x += step) {
        ctx.moveTo(x + r, -fh / 2 + inset);
        ctx.arc(x, -fh / 2 + inset, r, 0, TAU);
        ctx.moveTo(x + r, fh / 2 - inset);
        ctx.arc(x, fh / 2 - inset, r, 0, TAU);
      }
      for (let y = -fh / 2 + r; y <= fh / 2 - r + 0.1; y += step) {
        ctx.moveTo(-fw / 2 + inset + r, y);
        ctx.arc(-fw / 2 + inset, y, r, 0, TAU);
        ctx.moveTo(fw / 2 - inset + r, y);
        ctx.arc(fw / 2 - inset, y, r, 0, TAU);
      }
      ctx.fill();
      noShadow(ctx);
      ctx.setLineDash([2 * u, 6 * u]);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.9)';
      ctx.lineWidth = 3 * u;
      ctx.strokeRect(-w / 2 - 9 * u, -h / 2 - 9 * u, w + 18 * u, h + 18 * u);
      ctx.setLineDash([]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
      ctx.clip();
      drawCover(ctx, img, w, h);
      ctx.restore();
      return;
    }

    if (frame === 'polaroid') {
      const b = 14 * u;
      const bottom = 50 * u;
      dropShadow(ctx, 12 * u, 4 * u);
      ctx.fillStyle = '#fffdf8';
      ctx.fillRect(-w / 2 - b, -h / 2 - b, w + b * 2, h + b + bottom);
      noShadow(ctx);
      drawCover(ctx, img, w, h);
      if (el.caption) {
        ctx.fillStyle = '#6b5a4a';
        ctx.font = `${26 * u}px ${FONT_HAND}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.caption, 0, h / 2 + bottom * 0.55);
      }
      return;
    }

    // 'plain' (thin white border) and 'rounded'
    const rounded = frame === 'rounded';
    const border = rounded ? 0 : 8 * u;
    dropShadow(ctx, 12 * u, 4 * u);
    ctx.fillStyle = '#fffdf8';
    if (rounded) roundRect(ctx, -w / 2, -h / 2, w, h, 22 * u);
    else {
      ctx.beginPath();
      ctx.rect(-w / 2 - border, -h / 2 - border, w + border * 2, h + border * 2);
    }
    ctx.fill();
    noShadow(ctx);
    ctx.save();
    if (rounded) roundRect(ctx, -w / 2, -h / 2, w, h, 22 * u);
    else {
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, h);
    }
    ctx.clip();
    drawCover(ctx, img, w, h);
    ctx.restore();
  });
}

function sticker(ctx, el, img, W, H, u) {
  const s = (el.size ?? 0.18) * W;
  at(ctx, el.x * W, el.y * H, el.rotate, () => {
    dropShadow(ctx, 8 * u, 3 * u, 0.32);
    if (img) {
      const k = Math.min(s / img.width, s / img.height);
      ctx.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k);
    } else {
      ctx.font = `${s * 0.85}px serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.emoji ?? '🌸', 0, 0);
    }
  });
}

function tape(ctx, el, _img, W, H, u) {
  const w = (el.w ?? 0.24) * W;
  const h = (el.h ?? 0.055) * W;
  const teeth = 7;
  at(ctx, el.x * W, el.y * H, el.rotate, () => {
    dropShadow(ctx, 5 * u, 2 * u, 0.22);
    ctx.fillStyle = el.color ?? '#f4c6d4';
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    for (let i = 0; i <= teeth; i++) ctx.lineTo(w / 2 + (i % 2 ? -3 : 0) * u, -h / 2 + (h * i) / teeth);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = teeth; i >= 0; i--) ctx.lineTo(-w / 2 + (i % 2 ? 3 : 0) * u, -h / 2 + (h * i) / teeth);
    ctx.closePath();
    ctx.fill();
    noShadow(ctx);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    if (el.pattern === 'stripes') {
      for (let x = -w / 2; x < w / 2; x += 14 * u) ctx.fillRect(x, -h / 2, 6 * u, h);
    } else if (el.pattern === 'dots') {
      for (let x = -w / 2 + 8 * u; x < w / 2; x += 16 * u) {
        ctx.beginPath();
        ctx.arc(x, 0, 3 * u, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  });
}

function clip(ctx, el, _img, W, H, u) {
  const w = (el.w ?? 0.1) * W;
  const h = w * 0.78;
  const col = el.color ?? '#f08fb1';
  at(ctx, el.x * W, el.y * H, el.rotate, () => {
    // wire handle
    ctx.strokeStyle = 'rgba(120,70,90,.8)';
    ctx.lineWidth = 3 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.28, -h * 0.45);
    ctx.quadraticCurveTo(-w * 0.36, -h * 1.25, 0, -h * 1.25);
    ctx.quadraticCurveTo(w * 0.36, -h * 1.25, w * 0.28, -h * 0.45);
    ctx.stroke();
    // body
    dropShadow(ctx, 8 * u, 3 * u, 0.3);
    ctx.fillStyle = col;
    roundRect(ctx, -w / 2, -h / 2, w, h, 7 * u);
    ctx.fill();
    noShadow(ctx);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    roundRect(ctx, -w / 2 + 5 * u, -h / 2 + 5 * u, w - 10 * u, h * 0.28, 4 * u);
    ctx.fill();
  });
}

function text(ctx, el, _img, W, H) {
  const size = (el.size ?? 0.05) * W;
  at(ctx, el.x * W, el.y * H, el.rotate, () => {
    ctx.font = `${el.weight ?? 400} ${size}px ${el.font ?? FONT_HAND}`;
    ctx.fillStyle = el.color ?? '#5a4636';
    ctx.textAlign = el.align ?? 'center';
    ctx.textBaseline = 'middle';
    const lines = String(el.text ?? '').split('\n');
    lines.forEach((ln, i) => ctx.fillText(ln, 0, (i - (lines.length - 1) / 2) * size * 1.15));
  });
}

const PAINTERS = { photo, sticker, tape, clip, text };

/* ───────────── page ───────────── */

/**
 * side: 'front' → spine on the LEFT of the canvas (right-hand page)
 *       'back'  → spine on the RIGHT of the canvas (left-hand page)
 * Author both sides normally; the texture mirror trick is handled in 3D.
 */
export function drawPage(ctx, W, H, page, side, imgs = {}) {
  const u = W / 768; // unit: 1 at 768px wide, so art scales with texture size
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  noShadow(ctx);
  paintBackground(ctx, W, H, page?.background, u);

  for (const el of page?.elements ?? []) {
    PAINTERS[el.type]?.(ctx, el, el.src ? imgs[el.src] : null, W, H, u);
  }

  if (page?.stitch) {
    ctx.setLineDash([10 * u, 8 * u]);
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = 3 * u;
    ctx.strokeRect(26 * u, 26 * u, W - 52 * u, H - 52 * u);
    ctx.setLineDash([]);
  }

  // paper fibre grain
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = ctx.createPattern(getGrain(), 'repeat');
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // gutter shadow where the page bends into the spine
  const x0 = side === 'front' ? 0 : W;
  const x1 = side === 'front' ? W * 0.17 : W * 0.83;
  const gr = ctx.createLinearGradient(x0, 0, x1, 0);
  gr.addColorStop(0, 'rgba(35,22,10,.42)');
  gr.addColorStop(1, 'rgba(35,22,10,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, W, H);
}
