// Paper Party design engine.
// 12 layout structures x 25 art directions = 300 distinct designs.
// A design is distinct by layout + motif family + typography + photo shape;
// palette alone is never counted as a new design. Every layout is
// size-aware: geometry and type are recomputed from the physical size,
// so 3R, square 5S and 12L each get an intentional composition.

export const SIZES = [
  { id: "3R", w: 3.5, h: 5 },
  { id: "4R", w: 4, h: 6 },
  { id: "5R", w: 5, h: 7 },
  { id: "5S", w: 5, h: 5 },
  { id: "6R", w: 6, h: 8 },
  { id: "8R", w: 8, h: 10 },
  { id: "8L", w: 8, h: 12 },
  { id: "10R", w: 10, h: 12 },
  { id: "10L", w: 10, h: 15 },
  { id: "12R", w: 12, h: 16 },
  { id: "12L", w: 12, h: 18 },
];
export const DPI = 300;

// Wait for the bundled fonts before any canvas draw/export, otherwise the
// first paint (and a fast export) would fall back to a plain serif.
let fontsPromise = null;
export function ensureFonts() {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      document.fonts.load('400 48px "Great Vibes"'),
      document.fonts.load('400 48px "Archivo Black"'),
    ]).then(() => document.fonts.ready).catch(() => {});
  }
  return fontsPromise;
}

const SERIF = "Georgia, 'Palatino Linotype', 'Times New Roman', serif";
// Bundled locally (assets/fonts, SIL OFL 1.1) so script/display type
// renders identically everywhere, including headless/offline/GitHub Pages.
const SCRIPT = "'Great Vibes', 'Snell Roundhand', 'Brush Script MT', 'Segoe Script', cursive";
const ROUNDED = "'Trebuchet MS', 'Comic Sans MS', Verdana, sans-serif";
const SANS = "'Helvetica Neue', Arial, sans-serif";
const GROTESQUE = "'Arial Narrow', Arial, sans-serif";
const MONO = "'Courier New', monospace";
const DISPLAY = "'Archivo Black', Impact, 'Arial Black', sans-serif";
const SLAB = "Rockwell, Georgia, serif";

// name, category, motif, fonts [kicker, name, message], palette
// palette: bg, paper, ink, accent, accent2, soft
const ART = [
  ["Reference Pink", "Reference", "heart", [SANS, SCRIPT, SANS], ["#fdf0f5", "#ffffff", "#40202e", "#e93d82", "#f28bb4", "#fbd9e8"]],
  ["Reference Black", "Reference", "star", [SANS, SCRIPT, SANS], ["#141414", "#1f1f1f", "#f7f2ea", "#f59e0b", "#d92632", "#2a2a2a"]],
  ["Reference White", "Reference", "heart", [SANS, SCRIPT, SANS], ["#ffffff", "#fff7fa", "#26222a", "#d92662", "#f2a7c3", "#f6e3ec"]],
  ["Reference Gold", "Reference", "sparkle", [SERIF, SCRIPT, SERIF], ["#f9efd2", "#fffaf0", "#4a3410", "#c9930a", "#e8c766", "#f3e3b3"]],
  ["Confetti Pop", "Party", "confetti", [SANS, DISPLAY, SANS], ["#fff6e9", "#ffffff", "#26324a", "#e4572e", "#f2b705", "#fde8c8"]],
  ["Little Star Party", "Kids", "star", [ROUNDED, ROUNDED, ROUNDED], ["#eef4ff", "#ffffff", "#27406e", "#f2b705", "#e4572e", "#d7e5fb"]],
  ["Rainbow Picnic", "Kids", "rainbow", [ROUNDED, ROUNDED, SANS], ["#fffaf0", "#ffffff", "#4a3b2a", "#e4572e", "#4e9a8f", "#fdeecb"]],
  ["Retro Sunset", "Retro", "wave", [GROTESQUE, DISPLAY, SANS], ["#f7e3c3", "#fff4e0", "#5e2f1d", "#d96c33", "#a83e32", "#efcf9f"]],
  ["Sticker Club", "Retro", "heart", [SANS, DISPLAY, SANS], ["#fdeef7", "#ffffff", "#40204a", "#d94f8e", "#6a5acd", "#f6d3e7"]],
  ["Midnight Neon", "Dark", "sparkle", [SANS, DISPLAY, SANS], ["#191430", "#241c46", "#f4efff", "#e94f9a", "#35c4c4", "#342a63"]],
  ["Botanical Garden", "Nature", "flower", [SERIF, SCRIPT, SERIF], ["#eef3e4", "#fbfff4", "#2f4630", "#7a9a52", "#d98a9e", "#dce8c8"]],
  ["Nouveau Line", "Elegant", "leaf", [SERIF, SERIF, SERIF], ["#f3ecd9", "#fffaf0", "#3d3a24", "#8a7a3a", "#5f7355", "#e6dcc0"]],
  ["Monochrome Chic", "Minimal", "dot", [SANS, SERIF, SANS], ["#f2f2f0", "#ffffff", "#161616", "#161616", "#9a9a94", "#dededa"]],
  ["Navy Milestone", "Elegant", "diamond", [SERIF, SERIF, SANS], ["#16263f", "#1f3352", "#f3ead3", "#c9a24d", "#7f9cc0", "#2b4468"]],
  ["Emerald Jewel", "Elegant", "diamond", [SERIF, SCRIPT, SERIF], ["#12352c", "#1a463a", "#f2ecd9", "#c9a24d", "#7fb69a", "#26594a"]],
  ["Burgundy Toast", "Elegant", "sparkle", [SERIF, SERIF, SERIF], ["#4a1f2b", "#5c2836", "#f7e8dd", "#d9a05b", "#b96a7c", "#6e3547"]],
  ["Sky Dream", "Soft", "cloud", [SANS, SCRIPT, SANS], ["#e8f2fa", "#ffffff", "#33506e", "#7fb2d9", "#f2c14e", "#d3e6f5"]],
  ["Film Nostalgia", "Retro", "dot", [MONO, SLAB, MONO], ["#2b2620", "#3a332a", "#f0e6d2", "#d9a05b", "#a4552f", "#4a4236"]],
  ["Scrapbook Tape", "Retro", "tape", [MONO, SCRIPT, SANS], ["#f3e9d2", "#fffaf0", "#4a3a28", "#c47b58", "#7a9a52", "#e8d9b8"]],
  ["Cake & Candles", "Party", "cake", [ROUNDED, ROUNDED, SANS], ["#fff3e2", "#ffffff", "#5e3421", "#e88bb0", "#f2b705", "#fde3c2"]],
  ["Celestial Night", "Dark", "star", [SERIF, SERIF, SANS], ["#1b2340", "#252f52", "#f2ecd9", "#d9b36a", "#8fa3d9", "#323f68"]],
  ["Bauhaus Bash", "Minimal", "bauhaus", [GROTESQUE, GROTESQUE, SANS], ["#f4f1e8", "#ffffff", "#222222", "#d94f30", "#2456a6", "#e5ddc8"]],
  ["Watercolor Wash", "Soft", "wash", [SERIF, SCRIPT, SERIF], ["#f6eef2", "#fffafd", "#5a4258", "#c98bb0", "#8fb8c9", "#ecdde8"]],
  ["Kraft Stamp", "Retro", "stamp", [MONO, SLAB, MONO], ["#d9c39a", "#efe0c2", "#4a341f", "#a4552f", "#6e5a3a", "#c8ad7d"]],
  ["Rainbow Joy", "Party", "rainbow", [ROUNDED, DISPLAY, SANS], ["#fff8ec", "#ffffff", "#3a2c4a", "#e4572e", "#4e9a8f", "#fdeecb"]],
];

export const LAYOUTS = [
  ["Strip Story", "Black-and-white photo strips with a big colour main photo"],
  ["Golden Panels", "Centre main photo with faded side panels"],
  ["Memory Wall", "Many small memories around one centre photo, with calendar"],
  ["Cascade Frame", "Big main photo with tilted small photos cascading down"],
  ["Heart Collage", "Small photos arranged in a heart, with calendar"],
  ["Calendar Grid", "Main photo, birthday calendar and a grid of memories"],
  ["Two-Hero Grid", "Two big heroes, gold script band, ten small photos below"],
  ["Collage Grid", "Many photos of one person in one frame"],
  ["Hexagon Cascade", "Hexagon photos cascading beside a big main photo"],
  ["Scrapbook Notes", "Tilted photos, note cards, hearts and bows"],
  ["Film Strip", "Sprocket-hole film frames"],
  ["Gold Roses", "Dark celebration frame with roses and gold script"],
];

export const DESIGNS = [];
LAYOUTS.forEach(([layoutName], li) => {
  ART.forEach(([artName, cat, motif, fonts, palette], ai) => {
    DESIGNS.push({
      id: li * 25 + ai + 1,
      layout: li,
      art: ai,
      layoutName,
      artName,
      category: cat,
      motif,
      fonts,
      palette,
      name: `${artName} ${layoutName}`,
    });
  });
});
// Interleave so neighbouring gallery cards differ in both layout and art.
DESIGNS.sort((a, b) => (a.layout + a.art) - (b.layout + b.art) || a.layout - b.layout);
export const CATEGORIES = ["All", ...new Set(ART.map((a) => a[1]))];

// ---------- deterministic rng (strips must align) ----------
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------- shape helpers ----------
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function archPath(ctx, x, y, w, h) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}
function windowPath(ctx, win) {
  if (win.shape === "circle") {
    ctx.beginPath();
    ctx.arc(win.x + win.w / 2, win.y + win.h / 2, win.w / 2, 0, Math.PI * 2);
  } else if (win.shape === "arch") archPath(ctx, win.x, win.y, win.w, win.h);
  else if (win.shape === "hexagon") {
    const cx = win.x + win.w / 2, cy = win.y + win.h / 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = cx + Math.cos(a) * win.w / 2, py = cy + Math.sin(a) * win.h / 2;
      ctx[i ? "lineTo" : "moveTo"](px, py);
    }
    ctx.closePath();
  }
  else rr(ctx, win.x, win.y, win.w, win.h, win.radius || 0);
}

// ---------- motifs ----------
function drawMotifShape(ctx, type, x, y, s, color, color2, rand) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rand() - 0.5) * 0.9);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  switch (type) {
    case "confetti":
      if (rand() > 0.5) ctx.fillRect(-s / 2, -s / 6, s, s / 3);
      else { ctx.beginPath(); ctx.arc(0, 0, s / 3, 0, 7); ctx.fill(); }
      break;
    case "star": case "sparkle": {
      const n = type === "star" ? 5 : 4;
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const r = i % 2 ? s * 0.22 : s * 0.55;
        const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
        ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case "balloon":
      ctx.beginPath(); ctx.ellipse(0, -s * 0.15, s * 0.42, s * 0.52, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.38); ctx.lineTo(s * 0.12, s * 0.38); ctx.lineTo(0, s * 0.55); ctx.closePath(); ctx.fill();
      ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath(); ctx.moveTo(0, s * 0.55);
      ctx.bezierCurveTo(s * 0.3, s * 0.8, -s * 0.3, s * 1.0, 0, s * 1.25); ctx.stroke();
      break;
    case "flower":
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * s * 0.3, Math.sin(a) * s * 0.3, s * 0.28, s * 0.18, a, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = color2;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, 7); ctx.fill();
      break;
    case "leaf":
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.55, -s * 0.1, 0, s * 0.55);
      ctx.quadraticCurveTo(-s * 0.55, -s * 0.1, 0, -s * 0.55);
      ctx.fill();
      ctx.strokeStyle = color2; ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(0, s * 0.5); ctx.stroke();
      break;
    case "heart":
      ctx.beginPath();
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s * 0.7, -s * 0.05, -s * 0.35, -s * 0.6, 0, -s * 0.25);
      ctx.bezierCurveTo(s * 0.35, -s * 0.6, s * 0.7, -s * 0.05, 0, s * 0.45);
      ctx.fill();
      break;
    case "cake":
      ctx.fillRect(-s * 0.5, s * 0.05, s, s * 0.42);
      ctx.fillStyle = color2;
      ctx.fillRect(-s * 0.38, -s * 0.28, s * 0.76, s * 0.33);
      ctx.fillStyle = color;
      [-0.22, 0, 0.22].forEach((o) => {
        ctx.fillRect(o * s - s * 0.03, -s * 0.52, s * 0.06, s * 0.24);
        ctx.beginPath(); ctx.ellipse(o * s, -s * 0.6, s * 0.07, s * 0.11, 0, 0, 7); ctx.fill();
      });
      break;
    case "cloud":
      ctx.beginPath();
      ctx.arc(-s * 0.28, s * 0.12, s * 0.28, 0, 7);
      ctx.arc(0, -s * 0.08, s * 0.38, 0, 7);
      ctx.arc(s * 0.3, s * 0.12, s * 0.26, 0, 7);
      ctx.fill();
      ctx.fillRect(-s * 0.5, s * 0.05, s, s * 0.3);
      break;
    case "diamond":
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55); ctx.lineTo(s * 0.38, 0); ctx.lineTo(0, s * 0.55); ctx.lineTo(-s * 0.38, 0);
      ctx.closePath(); ctx.fill();
      break;
    case "bauhaus": {
      const k = Math.floor(rand() * 3);
      if (k === 0) { ctx.beginPath(); ctx.arc(0, 0, s * 0.45, Math.PI, 0); ctx.fill(); }
      else if (k === 1) ctx.fillRect(-s * 0.4, -s * 0.4, s * 0.8, s * 0.8);
      else { ctx.beginPath(); ctx.moveTo(0, -s * 0.5); ctx.lineTo(s * 0.5, s * 0.45); ctx.lineTo(-s * 0.5, s * 0.45); ctx.closePath(); ctx.fill(); }
      break;
    }
    case "rainbow": case "wave": case "wash": {
      ctx.lineWidth = s * 0.16;
      ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.5, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = color2;
      ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.3, Math.PI, 0); ctx.stroke();
      break;
    }
    case "tape":
      ctx.globalAlpha = 0.75;
      ctx.fillRect(-s * 0.55, -s * 0.16, s * 1.1, s * 0.32);
      break;
    case "stamp":
      ctx.lineWidth = Math.max(1, s * 0.07);
      ctx.strokeRect(-s * 0.45, -s * 0.45, s * 0.9, s * 0.9);
      ctx.beginPath(); ctx.arc(0, 0, s * 0.26, 0, 7); ctx.stroke();
      break;
    case "rule":
      ctx.fillRect(-s * 0.55, -s * 0.04, s * 1.1, s * 0.08);
      break;
    default: // dot
      ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function scatter(ctx, design, rect, count, size, seed, alpha = 1) {
  const rand = rng(seed);
  const [, , , accent, accent2] = design.palette;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < count; i++) {
    const x = rect.x + rand() * rect.w;
    const y = rect.y + rand() * rect.h;
    const s = size * (0.6 + rand() * 0.9);
    drawMotifShape(ctx, design.motif, x, y, s, i % 2 ? accent : accent2, i % 2 ? accent2 : accent, rand);
  }
  ctx.restore();
}

// ---------- photo ----------
function drawPhoto(ctx, win, photo, content, design, u, label) {
  const [bg, paper, ink, accent, accent2, soft] = design.palette;
  ctx.save();
  windowPath(ctx, win);
  ctx.clip();
  if (win.alpha !== undefined) ctx.globalAlpha = win.alpha;
  if (win.filter) { try { ctx.filter = win.filter; } catch (e) { /* unsupported */ } }
  if (photo && (photo.__cutout || win.contain)) {
    // Background-removed main photo: contain, bottom-anchored, sticker outline
    const iw = photo.width, ih = photo.height;
    const scale = Math.min(win.w / iw, win.h / ih) * (content.zoom || 1);
    const dw = iw * scale, dh = ih * scale;
    const dx = win.x + (win.w - dw) / 2 + (content.offsetX || 0) * win.w * 0.18;
    const dy = win.y + win.h - dh + (content.offsetY || 0) * win.h * 0.12;
    if (win.sticker) {
      ctx.save();
      try { ctx.filter = "brightness(0) invert(1)"; } catch (e) {}
      const o = Math.max(2, 0.035 * u);
      [[-o,0],[o,0],[0,-o],[0,o],[-o,-o],[o,-o],[-o,o],[o,o]].forEach(([ox,oy]) =>
        ctx.drawImage(photo, dx + ox, dy + oy, dw, dh));
      ctx.restore();
    }
    ctx.drawImage(photo, dx, dy, dw, dh);
  } else if (photo) {
    const iw = photo.width, ih = photo.height;
    const rot = ((content.rotation || 0) * Math.PI) / 180;
    const swap = Math.abs(Math.sin(rot)) > 0.5;
    const cover = Math.max(win.w / (swap ? ih : iw), win.h / (swap ? iw : ih)) * (content.zoom || 1);
    const dw = iw * cover, dh = ih * cover;
    const slackX = Math.max(0, (swap ? dh : dw) - win.w) / 2;
    const slackY = Math.max(0, (swap ? dw : dh) - win.h) / 2;
    ctx.translate(
      win.x + win.w / 2 + (content.offsetX || 0) * slackX,
      win.y + win.h / 2 + (content.offsetY || 0) * slackY
    );
    ctx.rotate(rot);
    ctx.drawImage(photo, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.fillStyle = soft;
    ctx.fillRect(win.x, win.y, win.w, win.h);
    scatter(ctx, design, win, 26, 0.16 * u, design.id * 7 + 3, 0.5);
    // simple camera glyph
    const cx = win.x + win.w / 2, cy = win.y + win.h / 2, s = Math.min(win.w, win.h) * 0.16;
    ctx.fillStyle = paper;
    rr(ctx, cx - s, cy - s * 0.72, s * 2, s * 1.44, s * 0.22); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, s * 0.09);
    rr(ctx, cx - s, cy - s * 0.72, s * 2, s * 1.44, s * 0.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.42, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.18, 0, 7);
    ctx.fillStyle = accent; ctx.fill();
    if (label && win.w > 1.1 * u) {
      ctx.fillStyle = ink;
      ctx.font = `600 ${Math.max(0.11 * u, 9)}px ${SANS}`;
      ctx.textAlign = "center";
      ctx.fillText("Your photo here", cx, cy + s * 1.25);
    }
  }
  ctx.restore();
  if (win.stroke) {
    ctx.save();
    windowPath(ctx, win);
    ctx.strokeStyle = win.stroke;
    ctx.lineWidth = win.strokeWidth || Math.max(1, 0.02 * u);
    ctx.stroke();
    ctx.restore();
  }
}

// ---------- text ----------
function fitFont(ctx, text, maxW, startPx, minPx, fontFn) {
  let px = startPx;
  ctx.font = fontFn(px);
  while (px > minPx && ctx.measureText(text).width > maxW) {
    px *= 0.94;
    ctx.font = fontFn(px);
  }
  return { px, fits: ctx.measureText(text).width <= maxW };
}
function wrap(ctx, text, maxW) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; }
    else line = t;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

// Text block centred at cx, top at y. Returns height used + fit flag.
let currentTypeScale = 1;
function textBlock(ctx, design, content, cx, y, maxW, u, opts = {}) {
  opts = { scale: currentTypeScale, ...opts };
  const [, , ink, accent] = design.palette;
  const [kickerF, nameF, msgF] = design.fonts;
  const align = opts.align || "center";
  const tx = align === "left" ? cx : cx;
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  let cy = y;
  let fits = true;
  const inkCol = opts.ink || ink;
  if (opts.noKicker) { /* name + message only (title already shown) */ } else {
  // kicker
  const kPx = Math.max(0.105 * u, 8) * (opts.scale || 1);
  ctx.fillStyle = opts.kickerColor || accent;
  ctx.font = `700 ${kPx}px ${kickerF}`;
  try { ctx.letterSpacing = `${kPx * 0.32}px`; } catch (e) { /* older canvas */ }
  ctx.fillText("HAPPY BIRTHDAY", tx, cy);
  try { ctx.letterSpacing = "0px"; } catch (e) { /* noop */ }
  cy += kPx * 1.55;
  // rule with centre diamond
  if (!opts.noRule) {
    const rw = Math.min(maxW * 0.42, 1.5 * u);
    ctx.strokeStyle = accent;
    ctx.lineWidth = Math.max(1, 0.014 * u);
    const rx = align === "left" ? tx : tx - rw / 2;
    ctx.beginPath(); ctx.moveTo(rx, cy); ctx.lineTo(rx + rw, cy); ctx.stroke();
    ctx.fillStyle = accent;
    const dx = align === "left" ? rx + rw / 2 : tx;
    ctx.save(); ctx.translate(dx, cy); ctx.rotate(Math.PI / 4);
    const ds = 0.045 * u; ctx.fillRect(-ds / 2, -ds / 2, ds, ds); ctx.restore();
    cy += 0.09 * u;
  }
  }
  // name
  const name = (content.name || "Your Name").trim() || "Your Name";
  const script = nameF.includes("cursive");
  const startPx = (opts.nameIn || 0.34) * u * (opts.scale || 1) * (script ? 1.45 : 1);
  const minPx = 0.17 * u; // ~12pt floor so small prints stay readable
  const nf = fitFont(ctx, name, maxW, startPx, minPx,
    (px) => `${script ? "400" : "700"} ${px}px ${nameF}`);
  fits = fits && nf.fits;
  ctx.fillStyle = inkCol;
  ctx.font = `${script ? "400" : "700"} ${nf.px}px ${nameF}`;
  ctx.fillText(name, tx, cy);
  cy += nf.px * 1.18;
  // message
  const msg = (content.message || "").trim();
  if (msg) {
    const mPx = Math.max(0.115 * u, 8.5) * (opts.scale || 1);
    ctx.font = `400 ${mPx}px ${msgF}`;
    const lines = wrap(ctx, msg, maxW * 0.94);
    if (lines.length >= 3 && msg.split(/\s+/).length > 14) fits = false;
    ctx.fillStyle = inkCol;
    ctx.globalAlpha = 0.82;
    lines.forEach((ln) => { ctx.fillText(ln, tx, cy); cy += mPx * 1.35; });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  return { height: cy - y, fits };
}


// Mini month calendar with a heart on the birthday, like the reference frames.
function drawCalendar(ctx, x, y, w, u, ink, accent, dateStr, paper) {
  const d = dateStr ? new Date(dateStr + "T12:00:00") : new Date();
  const year = d.getFullYear(), month = d.getMonth(), day = dateStr ? d.getDate() : 0;
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  ctx.save();
  ctx.fillStyle = ink;
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  const titlePx = Math.max(0.13 * u * currentTypeScale, 9);
  ctx.font = `700 ${titlePx}px ${SANS}`;
  ctx.fillText(`${months[month]} ${year}`, x, y);
  const cell = w / 7;
  const dayPx = Math.max(cell * 0.42, 7);
  ctx.font = `600 ${dayPx * 0.82}px ${SANS}`;
  ctx.globalAlpha = 0.75;
  ["Sat","Sun","Mon","Tue","Wed","Thu","Fri"].forEach((dn, i) =>
    ctx.fillText(dn, x + i * cell, y + titlePx * 1.35));
  ctx.globalAlpha = 1;
  // week starts Saturday, as in the reference frames
  const first = new Date(year, month, 1);
  const startCol = (first.getDay() + 1) % 7;
  const daysIn = new Date(year, month + 1, 0).getDate();
  ctx.font = `500 ${dayPx}px ${SANS}`;
  for (let dn = 1; dn <= daysIn; dn++) {
    const idx = startCol + dn - 1;
    const cx = x + (idx % 7) * cell, cy = y + titlePx * 1.35 + dayPx * 1.5 + Math.floor(idx / 7) * dayPx * 1.45;
    if (dn === day) {
      ctx.fillStyle = "#d92632";
      const hs = dayPx * 0.95;
      ctx.save(); ctx.translate(cx + dayPx * 0.42, cy + dayPx * 0.42);
      ctx.beginPath();
      ctx.moveTo(0, hs * 0.42);
      ctx.bezierCurveTo(-hs * 0.7, -hs * 0.05, -hs * 0.35, -hs * 0.6, 0, -hs * 0.22);
      ctx.bezierCurveTo(hs * 0.35, -hs * 0.6, hs * 0.7, -hs * 0.05, 0, hs * 0.42);
      ctx.fill(); ctx.restore();
      ctx.fillStyle = paper || "#fff";
      ctx.font = `700 ${dayPx * 0.78}px ${SANS}`;
      ctx.fillText(String(dn), cx + dayPx * (dn < 10 ? 0.22 : 0.02), cy + dayPx * 0.08);
      ctx.font = `500 ${dayPx}px ${SANS}`;
      ctx.fillStyle = ink;
    } else {
      ctx.fillText(String(dn).padStart(2, "0"), cx, cy);
    }
  }
  ctx.restore();
  return titlePx * 1.35 + dayPx * 1.5 + 6 * dayPx * 1.45;
}

// Big stacked HAPPY / BIRTHDAY with script name, reference-poster style.
function boldTitle(ctx, design, content, x, y, maxW, u, inkCol) {
  const [, , ink, accent] = design.palette;
  ctx.save();
  ctx.textAlign = "left"; ctx.textBaseline = "top";
  const bf = fitFont(ctx, "BIRTHDAY", maxW, 0.62 * u * currentTypeScale, 0.2 * u,
    (p) => `400 ${p}px ${DISPLAY}`);
  const px = bf.px;
  ctx.font = `400 ${px}px ${DISPLAY}`;
  ctx.fillStyle = inkCol || ink;
  ctx.fillText("HAPPY", x, y);
  ctx.fillStyle = accent;
  ctx.fillText("BIRTHDAY", x, y + px * 0.98);
  const name = (content.name || "Your Name").trim() || "Your Name";
  const nf = fitFont(ctx, name, maxW, px * 1.05, 0.2 * u, (p) => `400 ${p}px ${SCRIPT}`);
  ctx.font = `400 ${nf.px}px ${SCRIPT}`;
  ctx.fillText(name, x + px * 0.35, y + px * 1.98);
  ctx.restore();
  return px * 2.85;
}

// ---------- main renderer ----------

// Rich decorated background: gradient, soft blobs, confetti, corner clusters,
// double border — reference frames are richly decorated, never flat.
function richBackground(ctx, W, H, design, u, seed) {
  const [bg, paper, ink, accent, accent2, soft] = design.palette;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, bg);
  grad.addColorStop(0.55, soft);
  grad.addColorStop(1, bg);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // soft colour blobs
  const rand = rng(seed + 777);
  [[0.05, 0.04, 0.34, accent], [0.96, 0.1, 0.3, accent2], [0.08, 0.96, 0.32, accent2], [0.95, 0.95, 0.36, accent]]
    .forEach(([fx, fy, fr, col]) => {
      const r = fr * W;
      const g = ctx.createRadialGradient(fx * W, fy * H, 0, fx * W, fy * H, r);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save(); ctx.globalAlpha = 0.28; ctx.fillStyle = g;
      ctx.fillRect(fx * W - r, fy * H - r, r * 2, r * 2);
      ctx.restore();
    });
  // confetti + motif scatter across the whole frame, kept subtle
  scatter(ctx, { ...design, motif: "confetti" }, { x: 0, y: 0, w: W, h: H }, 42, 0.09 * u, seed + 31, 0.5);
  scatter(ctx, design, { x: 0, y: 0, w: W, h: H * 0.16 }, 12, 0.15 * u, seed + 41, 0.85);
  scatter(ctx, design, { x: 0, y: H * 0.84, w: W, h: H * 0.16 }, 12, 0.15 * u, seed + 43, 0.85);
  // corner flower/balloon clusters
  [[0.06, 0.05], [0.94, 0.05], [0.06, 0.95], [0.94, 0.95]].forEach(([fx, fy], ci) => {
    for (let i = 0; i < 4; i++) {
      const r2 = rng(seed + ci * 20 + i);
      drawMotifShape(ctx, ci % 2 ? "flower" : design.motif,
        fx * W + (r2() - 0.5) * 0.42 * u, fy * H + (r2() - 0.5) * 0.42 * u,
        (0.16 + r2() * 0.16) * u, i % 2 ? accent : accent2, i % 2 ? accent2 : accent, r2);
    }
  });
  // double inset border
  ctx.save();
  ctx.strokeStyle = accent; ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(1.5, 0.022 * u);
  ctx.strokeRect(0.09 * u, 0.09 * u, W - 0.18 * u, H - 0.18 * u);
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = Math.max(1, 0.012 * u);
  ctx.strokeRect(0.15 * u, 0.15 * u, W - 0.3 * u, H - 0.3 * u);
  ctx.restore();
}

export function drawDesign(ctx, W, H, design, content, photo, opts = {}) {
  const widthIn = opts.widthIn || 4;
  const u = W / widthIn; // px per inch
  const aspect = W / H;
  const form = aspect > 0.92 && aspect < 1.09 ? "square" : aspect < 0.72 ? "tall" : aspect < 0.86 ? "classic" : "wide";
  const [bg, paper, ink, accent, accent2, soft] = design.palette;
  const m = Math.max(0.16 * u, W * 0.04); // safe margin
  // Type grows with physical size (12L is not just a stretched 4R),
  // but sub-linearly so large prints keep breathing room.
  currentTypeScale = Math.min(1.85, Math.max(0.92, Math.sqrt(widthIn / 4)));
  const label = opts.placeholderLabel !== false;
  let fits = true;
  let photoWin = null;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const L = design.layout;
  const seed = design.id * 131;
  if (L !== 11) richBackground(ctx, W, H, design, u, seed);
  const photos = (content.photos && content.photos.length) ? content.photos : (photo ? [photo] : []);
  const pick = (i) => photos.length ? photos[i % photos.length] : null;
  const multi = photos.length > 1;

  if (L === 0) {
    // B&W vertical strips + big colour main + bold title (reference style).
    // All elements stay inside the safe margin; title column is clear of
    // the main photo.
    const sq = form === "square";
    scatter(ctx, design, { x: m, y: m * 0.6, w: W - m * 2, h: H * 0.1 }, 6, 0.12 * u, seed, 0.65);
    const stripW = W * 0.15, stripH = H * (sq ? 0.38 : 0.46);
    for (let i = 0; i < 4; i++) {
      const sx = m * 0.8 + i * (stripW + 0.045 * u);
      const sy = m * 0.9 + (i % 2 ? H * 0.035 : 0);
      ctx.save();
      ctx.translate(sx + stripW / 2, sy + stripH / 2);
      ctx.rotate(-0.035);
      ctx.translate(-(sx + stripW / 2), -(sy + stripH / 2));
      drawPhoto(ctx, { x: sx, y: sy, w: stripW, h: stripH, filter: "grayscale(1) contrast(1.05)" },
        pick(i + 1), content, design, u, false);
      ctx.restore();
    }
    // dotted columns, clear of strips and main photo
    ctx.save(); ctx.fillStyle = ink;
    [m * 0.42, W * 0.7].forEach((dx) => {
      for (let y = H * 0.16; y < H * (sq ? 0.42 : 0.5); y += 0.09 * u) {
        ctx.beginPath(); ctx.arc(dx, y, Math.max(1.5, 0.018 * u), 0, 7); ctx.fill();
      }
    });
    ctx.restore();
    // big colour main, right side, faded left/bottom edges (fade only)
    const mw = W * 0.46, mh = H * (sq ? 0.56 : 0.62);
    photoWin = { x: W - mw, y: H - mh, w: mw, h: mh, sticker: true };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const fade = ctx.createLinearGradient(photoWin.x, 0, photoWin.x + mw * 0.3, 0);
    fade.addColorStop(0, bg); fade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fade;
    ctx.fillRect(photoWin.x, photoWin.y, mw * 0.3, mh);
    const fadeB = ctx.createLinearGradient(0, H - mh * 0.18, 0, H);
    fadeB.addColorStop(0, "rgba(0,0,0,0)"); fadeB.addColorStop(1, bg);
    ctx.globalAlpha = 0.5; ctx.fillStyle = fadeB;
    ctx.fillRect(photoWin.x, H - mh * 0.18, mw, mh * 0.18);
    ctx.globalAlpha = 1;
    boldTitle(ctx, design, content, m * 0.8, H * (sq ? 0.5 : 0.57), W * 0.48, u);
    fits = true;
  } else if (L === 1) {
    // Golden panels: faded side photos fully inside the frame, centre
    // main in front, script name below — nothing clipped at the edges.
    const sq = form === "square";
    const glow = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.42, W * 0.85);
    glow.addColorStop(0, paper); glow.addColorStop(1, soft);
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    scatter(ctx, design, { x: m, y: m * 0.5, w: W - m * 2, h: H * 0.08 }, 8, 0.11 * u, seed, 0.75);
    const panelW = W * 0.175, panelH = H * (sq ? 0.4 : 0.44);
    [-2, -1, 1, 2].forEach((off, i) => {
      const px = W / 2 + off * (panelW + W * 0.012) - panelW / 2;
      const py = m * 1.15 + Math.abs(off) * H * 0.03;
      ctx.save();
      ctx.translate(px + panelW / 2, py + panelH / 2);
      ctx.rotate(off * 0.04);
      ctx.translate(-(px + panelW / 2), -(py + panelH / 2));
      drawPhoto(ctx, { x: px, y: py, w: panelW, h: panelH, alpha: 0.8, filter: "sepia(0.4) brightness(1.07)" },
        pick(i + 1), content, design, u, false);
      ctx.restore();
    });
    const mw2 = W * 0.52, mh2 = H * (sq ? 0.5 : 0.54);
    photoWin = { x: (W - mw2) / 2, y: m * 0.95, w: mw2, h: mh2, radius: 0.05 * u };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const fade2 = ctx.createLinearGradient(0, photoWin.y + mh2 * 0.72, 0, photoWin.y + mh2);
    fade2.addColorStop(0, "rgba(0,0,0,0)"); fade2.addColorStop(1, bg);
    ctx.fillStyle = fade2;
    ctx.fillRect(photoWin.x, photoWin.y + mh2 * 0.72, mw2, mh2 * 0.28);
    const r = textBlock(ctx, design, content, W / 2, H * (sq ? 0.6 : 0.63), W - m * 1.8, u,
      { nameIn: sq ? 0.34 : 0.4 });
    fits = r.fits;
  } else if (L === 2) {
    // Memory wall: B&W memories around a centre colour photo; name/message
    // bottom-left and the birthday calendar bottom-right, both fully
    // inside the margins with a reserved bottom band.
    const sq = form === "square";
    ctx.save();
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
    const titlePx = Math.max(0.3 * u * currentTypeScale, 12);
    const tf = fitFont(ctx, "A Thousand Memories", W - m * 2, titlePx, 0.16 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${tf.px}px ${SCRIPT}`;
    ctx.fillText(content.message ? "A Thousand Memories" : "Happy Birthday", W / 2, m * 0.5);
    ctx.restore();
    const topY = m * 0.5 + tf.px * 1.25;
    const bottomH = H * (sq ? 0.25 : 0.22);
    const cols = 5, rows = 5;
    const gap = 0.04 * u;
    const gridW = W - m * 1.6;
    const cw = (gridW - gap * (cols - 1)) / cols;
    const ch = (H - topY - bottomH - gap * (rows - 1)) / rows;
    let idx = 1;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++) {
        if (cI >= 1 && cI <= 3 && rI >= 1 && rI <= 3) continue; // centre main
        drawPhoto(ctx, { x: m * 0.8 + cI * (cw + gap), y: topY + rI * (ch + gap), w: cw, h: ch,
          filter: "grayscale(1)" }, pick(idx++), content, design, u, false);
      }
    }
    photoWin = { x: m * 0.8 + (cw + gap), y: topY + (ch + gap), w: cw * 3 + gap * 2, h: ch * 3 + gap * 2,
      stroke: paper, strokeWidth: Math.max(2, 0.04 * u) };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const bandY = H - bottomH + 0.06 * u;
    ctx.save();
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
    const nmPx = Math.max(0.3 * u * currentTypeScale, 12);
    const nf2 = fitFont(ctx, content.name || "Your Name", W * 0.5, nmPx, 0.16 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${nf2.px}px ${SCRIPT}`;
    ctx.fillText((content.name || "Your Name"), W * 0.3, bandY);
    ctx.font = `400 ${Math.max(0.105 * u, 8)}px ${design.fonts[2]}`;
    ctx.globalAlpha = 0.85;
    wrap(ctx, content.message || "", W * 0.5).forEach((ln, i) =>
      ctx.fillText(ln, W * 0.3, bandY + nf2.px * 1.3 + i * 0.15 * u));
    ctx.restore();
    drawCalendar(ctx, W * 0.6, bandY, W * 0.34, u, ink, accent, content.date, paper);
    fits = true;
  } else if (L === 3) {
    // Cascade: big main right, tilted small photos down the left, then
    // text bottom-left and calendar bottom-right in separate columns.
    const sq = form === "square";
    const mw3 = W * 0.62, mh3 = H * (sq ? 0.5 : 0.56);
    photoWin = { x: W - mw3, y: 0, w: mw3, h: mh3, sticker: true };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const fade3 = ctx.createLinearGradient(photoWin.x, 0, photoWin.x + mw3 * 0.36, 0);
    fade3.addColorStop(0, bg); fade3.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fade3; ctx.fillRect(photoWin.x, 0, mw3 * 0.36, mh3);
    const fade3b = ctx.createLinearGradient(0, mh3 * 0.74, 0, mh3);
    fade3b.addColorStop(0, "rgba(0,0,0,0)"); fade3b.addColorStop(1, bg);
    ctx.fillStyle = fade3b; ctx.fillRect(photoWin.x, mh3 * 0.74, mw3, mh3 * 0.26);
    const sw3 = W * (sq ? 0.26 : 0.29), sh3 = sw3 * 0.8;
    for (let i = 0; i < (sq ? 3 : 4); i++) {
      const sx = m * 0.85 + (i % 2) * W * 0.055;
      const sy = m * 0.85 + i * (sh3 * 0.88);
      ctx.save();
      ctx.translate(sx + sw3 / 2, sy + sh3 / 2);
      ctx.rotate(i % 2 ? 0.045 : -0.045);
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 0.05 * u;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-sw3 / 2 - 0.04 * u, -sh3 / 2 - 0.04 * u, sw3 + 0.08 * u, sh3 + 0.08 * u);
      ctx.shadowBlur = 0;
      ctx.translate(-(sx + sw3 / 2), -(sy + sh3 / 2));
      drawPhoto(ctx, { x: sx, y: sy, w: sw3, h: sh3 }, pick(i + 1), content, design, u, false);
      ctx.restore();
    }
    const textY = H * (sq ? 0.64 : 0.64);
    const r = textBlock(ctx, design, content, W * 0.3, textY, W * 0.52, u, { nameIn: 0.36 });
    fits = r.fits;
    drawCalendar(ctx, W * 0.62, textY, W * 0.32, u, ink, accent, content.date, paper);
  } else if (L === 4) {
    // Heart collage: LARGE photo cells forming a clear heart with a centre
    // main photo. Calendar top-left, script title top-right, name/message
    // below the heart — no element overlaps another.
    const sq = form === "square";
    drawCalendar(ctx, m * 0.85, m * 0.75, W * (sq ? 0.3 : 0.34), u, ink, accent, content.date, paper);
    ctx.save();
    ctx.textAlign = "right"; ctx.textBaseline = "top";
    ctx.fillStyle = ink;
    const kPx = Math.max(0.11 * u * currentTypeScale, 9);
    ctx.font = `700 ${kPx}px ${SANS}`;
    try { ctx.letterSpacing = `${kPx * 0.3}px`; } catch (e) { /* older canvas */ }
    ctx.fillText("HAPPY", W - m * 0.85, m * 0.75);
    try { ctx.letterSpacing = "0px"; } catch (e) { /* noop */ }
    const bf2 = fitFont(ctx, "Birthday", W * 0.46, 0.52 * u * currentTypeScale, 0.24 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${bf2.px}px ${SCRIPT}`;
    ctx.fillStyle = accent;
    ctx.fillText("Birthday", W - m * 0.85, m * 0.75 + kPx * 1.5);
    ctx.restore();
    // hanging stars only at the far edges, clear of calendar and title
    ctx.save(); ctx.strokeStyle = accent; ctx.fillStyle = accent;
    [m * 0.38, W - m * 0.38].forEach((hx, side) => {
      for (let i = 0; i < 3; i++) {
        const sx = hx + (side ? -1 : 1) * i * 0.001; // single column per edge
        const len = (0.3 + i * 0.34) * u * (sq ? 0.8 : 1);
        ctx.lineWidth = Math.max(1, 0.01 * u);
        ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, len); ctx.stroke();
        drawMotifShape(ctx, "star", sx, len + 0.07 * u, 0.13 * u, accent, accent2, rng(seed + side * 3 + i));
      }
    });
    ctx.restore();
    // heart of large cells (9x9 silhouette), centre main photo on top
    const heartW = W * (sq ? 0.54 : 0.8);
    const cellS = heartW / 9;
    const cellGap = Math.max(1.5, cellS * 0.06);
    const heartCx = W / 2;
    const heartTop = H * (sq ? 0.235 : 0.27);
    const spacingY = cellS * 0.92;
    const pts = [];
    for (let gy = -5; gy <= 5; gy++) {
      for (let gx = -5; gx <= 5; gx++) {
        const x = gx / 4.6, y = -gy / 4.6;
        const v = Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y;
        if (v <= 0) pts.push([heartCx + gx * cellS, heartTop + (gy + 5) * spacingY]);
      }
    }
    pts.forEach(([px, py], i) => {
      drawPhoto(ctx, { x: px - cellS / 2 + cellGap / 2, y: py - spacingY / 2 + cellGap / 2,
        w: cellS - cellGap, h: spacingY - cellGap, radius: 0.03 * u },
        pick(i + 1), content, design, u, false);
    });
    const heartH = 10 * spacingY;
    const mainW = W * (sq ? 0.26 : 0.32), mainH = mainW * 1.18;
    photoWin = { x: heartCx - mainW / 2, y: heartTop + heartH * 0.3, w: mainW, h: mainH,
      stroke: paper, strokeWidth: Math.max(2, 0.045 * u) };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const r = textBlock(ctx, design, content, W / 2, heartTop + heartH + 0.1 * u,
      W - m * 2, u, { nameIn: sq ? 0.28 : 0.32, noKicker: true });
    fits = r.fits;
    scatter(ctx, design, { x: m * 0.7, y: H - m * 1.15, w: W * 0.3, h: m * 0.6 }, 3, 0.16 * u, seed, 0.9);
    scatter(ctx, design, { x: W * 0.68, y: H - m * 1.15, w: W * 0.26, h: m * 0.6 }, 3, 0.16 * u, seed + 5, 0.9);
  } else if (L === 5) {
    // Calendar grid: main top-left, calendar top-right inside margins,
    // script title centre, tilted photo grid below.
    const sq = form === "square";
    const mw5 = W * 0.58, mh5 = H * (sq ? 0.4 : 0.42);
    photoWin = { x: 0, y: 0, w: mw5, h: mh5 };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const fade5 = ctx.createLinearGradient(mw5 * 0.72, 0, mw5, 0);
    fade5.addColorStop(0, "rgba(0,0,0,0)"); fade5.addColorStop(1, bg);
    ctx.fillStyle = fade5; ctx.fillRect(mw5 * 0.72, 0, mw5 * 0.28, mh5);
    const fade5b = ctx.createLinearGradient(0, mh5 * 0.76, 0, mh5);
    fade5b.addColorStop(0, "rgba(0,0,0,0)"); fade5b.addColorStop(1, bg);
    ctx.fillStyle = fade5b; ctx.fillRect(0, mh5 * 0.76, mw5, mh5 * 0.24);
    drawCalendar(ctx, W * 0.62, m * 0.85, W * 0.32, u, ink, accent, content.date, paper);
    ctx.save();
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
    const titleY = H * (sq ? 0.44 : 0.455);
    const tf5 = fitFont(ctx, "Happy Birthday", W - m * 2, 0.5 * u * currentTypeScale, 0.24 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${tf5.px}px ${SCRIPT}`;
    ctx.fillText("Happy Birthday", W / 2, titleY);
    ctx.font = `400 ${Math.max(0.3 * u * currentTypeScale, 13)}px ${SCRIPT}`;
    ctx.fillStyle = accent;
    ctx.fillText((content.name || "Your Name"), W / 2, titleY + tf5.px * 1.05);
    if (content.message) {
      ctx.fillStyle = ink; ctx.globalAlpha = 0.88;
      ctx.font = `400 ${Math.max(0.11 * u, 8)}px ${design.fonts[2]}`;
      wrap(ctx, content.message, W * 0.8).forEach((ln, i) =>
        ctx.fillText(ln, W / 2, titleY + tf5.px * 1.05 + 0.42 * u + i * 0.16 * u));
    }
    ctx.restore();
    const cols5 = 6, rows5 = 2, gap5 = 0.055 * u;
    const gw = W - m * 1.7, gh = H * (sq ? 0.27 : 0.29);
    const cw5 = (gw - gap5 * (cols5 - 1)) / cols5;
    const ch5 = (gh - gap5 * (rows5 - 1)) / rows5;
    const gridY = H - m * 0.8 - gh;
    let idx5 = 1;
    for (let rI = 0; rI < rows5; rI++) {
      for (let cI = 0; cI < cols5; cI++) {
        const px = m * 0.85 + cI * (cw5 + gap5), py = gridY + rI * (ch5 + gap5);
        ctx.save();
        ctx.translate(px + cw5 / 2, py + ch5 / 2);
        ctx.rotate((idx5 % 2 ? 1 : -1) * 0.03);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-cw5 / 2 - 0.028 * u, -ch5 / 2 - 0.028 * u, cw5 + 0.056 * u, ch5 + 0.056 * u);
        ctx.translate(-(px + cw5 / 2), -(py + ch5 / 2));
        drawPhoto(ctx, { x: px, y: py, w: cw5, h: ch5 }, pick(idx5++), content, design, u, false);
        ctx.restore();
      }
    }
    fits = true;
  } else if (L === 6) { // Two-Hero Grid (most repeated market template)
    const heroH = H * 0.44, heroW = (W - m * 1.4) / 2;
    photoWin = { x: m * 0.7, y: m * 0.7, w: heroW, h: heroH };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    drawPhoto(ctx, { x: m * 0.7 + heroW + m * 0.0 + 0.06 * u, y: m * 0.7, w: heroW - 0.06 * u, h: heroH },
      pick(1), content, design, u, false);
    // middle band: script title + name + message
    const bandY = m * 0.7 + heroH + 0.14 * u;
    const r = textBlock(ctx, design, content, W / 2, bandY, W - m * 1.4, u, { nameIn: 0.4 });
    fits = r.fits;
    // bottom 5x2 grid of small photos
    const gridY = bandY + r.height + 0.16 * u;
    const gw = (W - m * 1.4 - 4 * 0.05 * u) / 5;
    const gh = Math.max(0.3 * u, (H - m * 0.7 - gridY - 0.05 * u) / 2);
    for (let i = 0; i < 10; i++) {
      const gx = m * 0.7 + (i % 5) * (gw + 0.05 * u);
      const gy = gridY + Math.floor(i / 5) * (gh + 0.05 * u);
      drawPhoto(ctx, { x: gx, y: gy, w: gw, h: gh }, pick(i + 2), content, design, u, false);
    }
  } else if (L === 7) { // Collage Grid
    const gap = 0.07 * u;
    const cols = 3;
    const rows = form === "wide" ? 2 : 3;
    const gridH = H * (form === "square" ? 0.66 : 0.7);
    const cw = (W - m * 2 - gap * (cols - 1)) / cols;
    const ch = (gridH - gap * (rows - 1)) / rows;
    let first = null;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++) {
        const win = { x: m + cI * (cw + gap), y: m + rI * (ch + gap), w: cw, h: ch, radius: 0.045 * u };
        if (!first) first = win;
        const idx = rI * cols + cI;
        const isCentre = rI === 1 && cI === 1;
        drawPhoto(ctx, isCentre ? { ...win, x: win.x - cw * 0.045, y: win.y - ch * 0.045, w: cw * 1.09, h: ch * 1.09, stroke: "#ffffff", strokeWidth: Math.max(2, 0.05 * u) } : win, pick(idx),
          { ...content, zoom: (content.zoom || 1) * (photos.length > 1 ? 1 : 1 + (idx % 3) * 0.22) },
          design, u, idx === 0 && label);
      }
    }
    photoWin = first;
    scatter(ctx, design, { x: m * 0.4, y: m + gridH + 0.05 * u, w: W - m * 0.8, h: 0.3 * u }, 8, 0.11 * u, seed);
    const r = textBlock(ctx, design, content, W / 2, m + gridH + 0.34 * u, W - m * 1.6, u, { nameIn: 0.34 });
    fits = r.fits;
  } else if (L === 8) {
    // Hexagon cascade beside a big main photo (Gift Station clock style)
    scatter(ctx, design, { x: 0, y: 0, w: W, h: H }, 18, 0.12 * u, seed, 0.65);
    const hexS = W * 0.27;
    for (let i = 0; i < 5; i++) {
      const hx = m * 0.7 + (i % 2) * hexS * 0.55;
      const hy = m * 0.8 + i * hexS * 0.88;
      drawPhoto(ctx, { x: hx, y: hy, w: hexS, h: hexS, shape: "hexagon",
        stroke: paper, strokeWidth: Math.max(2, 0.045 * u) }, pick(i + 1), content, design, u, false);
    }
    const mw8 = W * 0.52, mh8 = H * 0.58;
    photoWin = { x: W - mw8 - m * 0.6, y: m * 0.9, w: mw8, h: mh8, shape: "arch",
      stroke: accent, strokeWidth: Math.max(2, 0.04 * u) };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const r = textBlock(ctx, design, content, W * 0.7, m * 0.9 + mh8 + 0.18 * u, W * 0.52, u, { nameIn: 0.34 });
    drawCalendar(ctx, W * 0.56, H * 0.8, W * 0.36, u, ink, accent, content.date, paper);
    fits = r.fits;
    drawMotifShape(ctx, "heart", W * 0.2, H * 0.93, 0.26 * u, accent, accent2, rng(seed + 4));
  } else if (L === 9) {
    // Scrapbook: tilted photos, note card, hearts and bows
    scatter(ctx, design, { x: m * 0.6, y: m * 0.6, w: W - m * 1.2, h: H - m * 1.2 }, 22, 0.12 * u, seed, 0.65);
    ctx.save();
    ctx.fillStyle = accent; ctx.textAlign = "left"; ctx.textBaseline = "top";
    const sf9 = fitFont(ctx, "Happy Birthday", W * 0.68, 0.55 * u * currentTypeScale, 0.24 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${sf9.px}px ${SCRIPT}`;
    ctx.fillText("Happy Birthday", m * 0.8, m * 0.55);
    ctx.fillStyle = ink;
    const nf9 = fitFont(ctx, content.name || "Your Name", W * 0.5, 0.36 * u * currentTypeScale, 0.18 * u,
      (px) => `400 ${px}px ${SCRIPT}`);
    ctx.font = `400 ${nf9.px}px ${SCRIPT}`;
    ctx.fillText(content.name || "Your Name", m * 0.9, m * 0.55 + sf9.px * 1.12);
    ctx.restore();
    const spots = [
      [0.06, 0.24, 0.4, 0.2, -0.04], [0.52, 0.2, 0.3, 0.24, 0.05],
      [0.08, 0.47, 0.38, 0.2, 0.03], [0.52, 0.47, 0.26, 0.2, -0.05],
      [0.79, 0.44, 0.16, 0.2, 0.04], [0.54, 0.7, 0.24, 0.22, -0.03],
      [0.79, 0.68, 0.16, 0.22, 0.05],
    ];
    spots.forEach(([fx, fy, fw, fh, rot], i) => {
      const px = fx * W, py = fy * H, pw = fw * W, ph = fh * H;
      ctx.save();
      ctx.translate(px + pw / 2, py + ph / 2);
      ctx.rotate(rot);
      ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 0.05 * u;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-pw / 2 - 0.04 * u, -ph / 2 - 0.04 * u, pw + 0.08 * u, ph + 0.08 * u);
      ctx.shadowBlur = 0;
      ctx.translate(-(px + pw / 2), -(py + ph / 2));
      drawPhoto(ctx, { x: px, y: py, w: pw, h: ph }, pick(i), content, design, u, i === 0 && label);
      ctx.restore();
      if (i === 0) photoWin = { x: px, y: py, w: pw, h: ph };
    });
    // note card with message
    ctx.save();
    ctx.translate(W * 0.27, H * 0.83);
    ctx.rotate(-0.03);
    ctx.fillStyle = paper;
    rr(ctx, -W * 0.21, -H * 0.085, W * 0.42, H * 0.17, 0.05 * u); ctx.fill();
    ctx.strokeStyle = accent; ctx.setLineDash([0.05 * u, 0.04 * u]);
    ctx.lineWidth = Math.max(1, 0.014 * u);
    rr(ctx, -W * 0.21, -H * 0.085, W * 0.42, H * 0.17, 0.05 * u); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "top";
    const mPx = Math.max(0.105 * u, 8);
    ctx.font = `400 ${mPx}px ${design.fonts[2]}`;
    const noteLines = wrap(ctx, content.message || "Wishing you happiness today and always.", W * 0.37);
    noteLines.forEach((ln, i) =>
      ctx.fillText(ln, 0, -noteLines.length * mPx * 0.7 + i * mPx * 1.4));
    ctx.restore();
    drawMotifShape(ctx, "heart", W * 0.9, H * 0.11, 0.26 * u, accent, accent2, rng(seed + 2));
    fits = true;
  } else if (L === 10) { // Film Strip
    ctx.fillStyle = "#171512";
    ctx.fillRect(0, 0, W, H);
    const railW = Math.max(0.3 * u, W * 0.09);
    ctx.fillStyle = "#f5efe2";
    const holeH = 0.16 * u, holeW = railW * 0.52;
    for (let y = 0.18 * u; y < H - 0.2 * u; y += holeH * 1.9) {
      rr(ctx, (railW - holeW) / 2, y, holeW, holeH, holeH * 0.3); ctx.fill();
      rr(ctx, W - railW + (railW - holeW) / 2, y, holeW, holeH, holeH * 0.3); ctx.fill();
    }
    const frames = form === "square" ? 2 : form === "tall" ? 4 : 3;
    const bandH = H * 0.24;
    const areaH = H - bandH - m * 0.8;
    const fh = (areaH - gapFrames(frames, u)) / frames;
    function gapFrames(n, uu) { return (n - 1) * 0.09 * uu; }
    let first = null;
    for (let i = 0; i < frames; i++) {
      const win = { x: railW + 0.1 * u, y: m * 0.55 + i * (fh + 0.09 * u), w: W - railW * 2 - 0.2 * u, h: fh };
      if (!first) first = win;
      drawPhoto(ctx, win, pick(i),
        { ...content, zoom: (content.zoom || 1) * (photos.length > 1 ? 1 : 1 + i * 0.18) }, design, u, i === 0 && label);
    }
    photoWin = first;
    const r = textBlock(ctx, design, content, W / 2, H - bandH + 0.14 * u, W - railW * 2 - m, u,
      { nameIn: 0.34, ink: "#f5efe2", kickerColor: accent2 });
    fits = r.fits;
  } else {
    // Gold roses: dark celebration frame, roses in corners, gold script
    const dark = ctx.createRadialGradient(W / 2, H * 0.4, 10, W / 2, H * 0.4, W * 0.95);
    dark.addColorStop(0, "#2a2135"); dark.addColorStop(1, "#120e18");
    ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);
    [[0.08, 0.06], [0.92, 0.06], [0.08, 0.94], [0.92, 0.94]].forEach(([fx, fy], ci) => {
      for (let i = 0; i < 5; i++) {
        const rand = rng(seed + ci * 10 + i);
        drawMotifShape(ctx, "flower",
          fx * W + (rand() - 0.5) * 0.5 * u, fy * H + (rand() - 0.5) * 0.5 * u,
          (0.22 + rand() * 0.2) * u, i % 2 ? "#c2183f" : "#e94f7a", "#f2a7c3", rand);
      }
    });
    scatter(ctx, design, { x: 0, y: 0, w: W, h: H }, 16, 0.1 * u, seed + 9, 0.8);
    const mw11 = W * 0.62, mh11 = H * 0.5;
    photoWin = { x: (W - mw11) / 2, y: H * 0.12, w: mw11, h: mh11, shape: "arch",
      stroke: "#c9a24d", strokeWidth: Math.max(2, 0.045 * u) };
    drawPhoto(ctx, photoWin, pick(0), content, design, u, label);
    const sw11 = W * 0.2, sh11 = sw11 * 1.1;
    for (let i = 0; i < 3; i++) {
      const px = W / 2 + (i - 1) * (sw11 + 0.12 * u) - sw11 / 2;
      drawPhoto(ctx, { x: px, y: H * 0.12 + mh11 + 0.14 * u, w: sw11, h: sh11, radius: 0.05 * u,
        stroke: "#c9a24d", strokeWidth: Math.max(1.5, 0.03 * u) }, pick(i + 1), content, design, u, false);
    }
    ctx.save();
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillStyle = "#e8c766";
    ctx.font = `400 ${Math.max(0.42 * u * currentTypeScale, 16)}px ${SCRIPT}`;
    ctx.fillText("Happy Birthday", W / 2, H * 0.12 + mh11 + sh11 + 0.28 * u);
    ctx.fillStyle = "#f7f2ea";
    ctx.font = `700 ${Math.max(0.15 * u * currentTypeScale, 9)}px ${SANS}`;
    ctx.fillText(content.name || "Your Name", W / 2, H * 0.12 + mh11 + sh11 + 0.8 * u);
    ctx.restore();
    fits = true;

  }

  ctx.restore();
  return { fits, photoWin, form };
}

// Effective photo resolution for the main window, in ppi at print size.
export function effectivePpi(photo, win, widthIn, W) {
  if (!photo || !win) return null;
  const winInW = (win.w / W) * widthIn;
  return Math.round(photo.width / Math.max(winInW, 0.01));
}
