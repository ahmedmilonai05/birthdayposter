// Print export: genuine CMYK PDF written at the object level.
// Pipeline: compose sRGB strips -> ICC RGB->CMYK via LittleCMS (WASM)
// -> single-page PDF, DeviceCMYK FlateDecode image XObject, exact
// Media/Trim/Bleed boxes, catalog OutputIntents embedding the SAME
// profile used for conversion. Canvas alone can never produce CMYK.

import { drawDesign, DPI, ensureFonts } from "./designs.js";

const enc = new TextEncoder();

export function parseIcc(bytes) {
  if (!bytes || bytes.length < 132) return { ok: false, reason: "File is too small to be an ICC profile." };
  const sig = String.fromCharCode(...bytes.slice(36, 40));
  const cls = String.fromCharCode(...bytes.slice(12, 16));
  const space = String.fromCharCode(...bytes.slice(16, 20));
  if (sig !== "acsp") return { ok: false, reason: "That file is not an ICC profile (missing acsp signature)." };
  if (space !== "CMYK") return { ok: false, reason: `That profile is ${space.trim()}, not CMYK. Ask your print shop for their CMYK output profile.` };
  if (cls !== "prtr" && cls !== "link" && cls !== "spac")
    return { ok: false, reason: "That CMYK profile is not an output (printer) profile." };
  return { ok: true, space, cls };
}

async function deflateChunks(chunks) {
  if (typeof CompressionStream === "undefined") return { parts: chunks, filter: null };
  const cs = new CompressionStream("deflate");
  const writer = cs.writable.getWriter();
  const out = [];
  const reader = cs.readable.getReader();
  const pump = (async () => {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      out.push(value);
    }
  })();
  for (const c of chunks) await writer.write(c);
  await writer.close();
  await pump;
  return { parts: out, filter: "FlateDecode" };
}

let lcmsPromise = null;
async function loadLcms() {
  if (!lcmsPromise) {
    lcmsPromise = (async () => {
      const mod = await import("../vendor/lcms/lcms.js");
      const wasmUrl = new URL("../vendor/lcms/lcms.wasm", import.meta.url).href;
      const lcms = await mod.instantiate({ locateFile: () => wasmUrl });
      return { lcms, mod };
    })();
  }
  return lcmsPromise;
}

export async function loadBundledProfile() {
  const url = new URL("../profiles/CGATS21_CRPC6.icc", import.meta.url);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Could not load the bundled CMYK profile.");
  return new Uint8Array(await res.arrayBuffer());
}

// Render the design in horizontal strips at print resolution.
// onStrip(rgbaStrip, y, stripH) receives each strip; keeps peak memory
// low enough for 12L (3600x5400) even on phones.
async function renderStrips({ design, content, photo, totalWIn, totalHIn }, onStrip) {
  await ensureFonts(); // script type must be the bundled font, not a fallback
  const W = Math.round(totalWIn * DPI);
  const H = Math.round(totalHIn * DPI);
  const stripH = 256;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = Math.min(stripH, H);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  for (let y = 0; y < H; y += stripH) {
    const h = Math.min(stripH, H - y);
    if (canvas.height !== h) canvas.height = h;
    ctx.save();
    ctx.translate(0, -y);
    drawDesign(ctx, W, H, design, content, photo, { widthIn: totalWIn, placeholderLabel: false });
    ctx.restore();
    const img = ctx.getImageData(0, 0, W, h);
    await onStrip(img.data, y, h, W, H);
  }
  canvas.width = canvas.height = 0;
  return { W, H };
}

function rgbaToRgb(rgba) {
  const n = rgba.length / 4;
  const rgb = new Uint8Array(n * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) {
    const a = rgba[i + 3] / 255;
    rgb[j] = rgba[i] * a + 255 * (1 - a);
    rgb[j + 1] = rgba[i + 1] * a + 255 * (1 - a);
    rgb[j + 2] = rgba[i + 2] * a + 255 * (1 - a);
  }
  return rgb;
}

function naiveCmyk(rgb) {
  const n = rgb.length / 3;
  const out = new Uint8Array(n * 4);
  for (let i = 0, j = 0; i < rgb.length; i += 3, j += 4) {
    const r = rgb[i] / 255, g = rgb[i + 1] / 255, b = rgb[i + 2] / 255;
    const k = 1 - Math.max(r, g, b);
    if (k >= 0.999) { out[j + 3] = 255; continue; }
    out[j] = Math.round(((1 - r - k) / (1 - k)) * 255);
    out[j + 1] = Math.round(((1 - g - k) / (1 - k)) * 255);
    out[j + 2] = Math.round(((1 - b - k) / (1 - k)) * 255);
    out[j + 3] = Math.round(k * 255);
  }
  return out;
}

function pdfEscape(s) {
  return String(s).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7e]/g, "?");
}

function buildPdf({ W, H, trimWIn, trimHIn, bleedIn, imageParts, imageFilter, iccParts, iccFilter, profileName, title, generic }) {
  const pageW = (trimWIn + bleedIn * 2) * 72;
  const pageH = (trimHIn + bleedIn * 2) * 72;
  const b = bleedIn * 72;
  const f = (n) => Math.round(n * 100) / 100;
  const imageLen = imageParts.reduce((a, p) => a + p.length, 0);
  const content = `q ${f(pageW)} 0 0 ${f(pageH)} 0 0 cm /Im1 Do Q`;
  const objects = [];
  const intentDict = generic ? "" :
    `/OutputIntents [<< /Type /OutputIntent /S /GTS_PDFX ` +
    `/OutputConditionIdentifier (${pdfEscape(profileName)}) ` +
    `/RegistryName (http://www.color.org) ` +
    `/Info (${pdfEscape(profileName)}) /DestOutputProfile 7 0 R >>]`;
  objects[1] = { text: `<< /Type /Catalog /Pages 2 0 R ${intentDict} >>` };
  objects[2] = { text: `<< /Type /Pages /Kids [3 0 R] /Count 1 >>` };
  objects[3] = {
    text: `<< /Type /Page /Parent 2 0 R ` +
      `/MediaBox [0 0 ${f(pageW)} ${f(pageH)}] ` +
      `/TrimBox [${f(b)} ${f(b)} ${f(pageW - b)} ${f(pageH - b)}] ` +
      `/BleedBox [0 0 ${f(pageW)} ${f(pageH)}] ` +
      `/Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>`,
  };
  objects[4] = { stream: enc.encode(content), dict: "" };
  objects[5] = {
    parts: imageParts,
    dict: `/Type /XObject /Subtype /Image /Width ${W} /Height ${H} ` +
      `/ColorSpace /DeviceCMYK /BitsPerComponent 8 ` +
      (imageFilter ? `/Filter /${imageFilter} ` : "") + `/Length ${imageLen}`,
  };
  objects[6] = {
    text: `<< /Title (${pdfEscape(title)}) /Producer (Paper Party Birthday Frame Studio) ` +
      `/Creator (Paper Party) /Trapped /False >>`,
  };
  if (!generic) {
    const iccLen = iccParts.reduce((a, p) => a + p.length, 0);
    objects[7] = {
      parts: iccParts,
      dict: `/N 4 /Alternate /DeviceCMYK ` +
        (iccFilter ? `/Filter /${iccFilter} ` : "") + `/Length ${iccLen}`,
    };
  }
  const maxObj = generic ? 6 : 7;
  const parts = [];
  const offsets = [0];
  let pos = 0;
  const push = (chunk) => { parts.push(chunk); pos += chunk.length; };
  push(enc.encode("%PDF-1.6\n%\xe2\xe3\xcf\xd3\n"));
  for (let i = 1; i <= maxObj; i++) {
    offsets[i] = pos;
    const o = objects[i];
    if (o.text) {
      push(enc.encode(`${i} 0 obj\n${o.text}\nendobj\n`));
    } else {
      const data = o.parts || [o.stream];
      const len = data.reduce((a, p) => a + p.length, 0);
      push(enc.encode(`${i} 0 obj\n<< ${o.dict} ${o.parts ? "" : `/Length ${len}`} >>\nstream\n`));
      data.forEach(push);
      push(enc.encode("\nendstream\nendobj\n"));
    }
  }
  const xrefPos = pos;
  let xref = `xref\n0 ${maxObj + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxObj; i++)
    xref += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  xref += `trailer\n<< /Size ${maxObj + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  push(enc.encode(xref));
  return new Blob(parts, { type: "application/pdf" });
}

export async function exportCmykPdf(opts) {
  const {
    design, content, photo, size, bleedMm = 0, intent = 0,
    profileBytes = null, profileName = "CGATS21_CRPC6 (GRACoL 2013 condition)",
    generic = false, onProgress = () => {},
  } = opts;
  const bleedIn = bleedMm / 25.4;
  const totalWIn = size.w + bleedIn * 2;
  const totalHIn = size.h + bleedIn * 2;

  let transform = null, lcms = null, dstProfile = 0, srcProfile = 0, iccBytes = null;
  if (!generic) {
    onProgress(0.02, "Loading colour engine…");
    const loaded = await loadLcms();
    lcms = loaded.lcms;
    iccBytes = profileBytes || (await loadBundledProfile());
    const check = parseIcc(iccBytes);
    if (!check.ok) throw new Error(check.reason);
    dstProfile = lcms.cmsOpenProfileFromMem(iccBytes, iccBytes.length);
    if (!dstProfile) throw new Error("LittleCMS could not open that CMYK profile.");
    srcProfile = lcms.cmsCreate_sRGBProfile();
    transform = lcms.cmsCreateTransform(
      srcProfile, loaded.mod.TYPE_RGB_8,
      dstProfile, loaded.mod.TYPE_CMYK_8,
      intent, loaded.mod.cmsFLAGS_BLACKPOINTCOMPENSATION || 0
    );
    if (!transform) throw new Error("Could not create the RGB to CMYK transform.");
  }

  const cmykChunks = [];
  let dims = null;
  try {
    dims = await renderStrips(
      { design, content, photo, totalWIn, totalHIn },
      async (rgba, y, h, W, H) => {
        const rgb = rgbaToRgb(rgba);
        const cmyk = generic
          ? naiveCmyk(rgb)
          : lcms.cmsDoTransform(transform, rgb, W * h);
        cmykChunks.push(cmyk);
        onProgress(0.05 + 0.75 * ((y + h) / H), "Converting to CMYK…");
        await new Promise((r) => setTimeout(r, 0));
      }
    );
  } finally {
    if (transform) lcms.cmsDeleteTransform(transform);
    if (dstProfile) lcms.cmsCloseProfile(dstProfile);
    if (srcProfile) lcms.cmsCloseProfile(srcProfile);
  }

  onProgress(0.85, "Compressing print file…");
  const image = await deflateChunks(cmykChunks);
  let icc = { parts: [], filter: null };
  if (!generic) icc = await deflateChunks([iccBytes]);
  onProgress(0.95, "Writing PDF…");
  const blob = buildPdf({
    W: dims.W, H: dims.H,
    trimWIn: size.w, trimHIn: size.h, bleedIn,
    imageParts: image.parts, imageFilter: image.filter,
    iccParts: icc.parts, iccFilter: icc.filter,
    profileName, generic,
    title: `Birthday frame ${size.id} ${design.name} CMYK ${generic ? "generic" : profileName}`,
  });
  onProgress(1, "Done");
  return blob;
}

export async function exportRgbImage({ design, content, photo, size, format = "image/jpeg" }) {
  await ensureFonts();
  const W = Math.round(size.w * DPI);
  const H = Math.round(size.h * DPI);
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  drawDesign(ctx, W, H, design, content, photo, { widthIn: size.w, placeholderLabel: false });
  const blob = await new Promise((res) => canvas.toBlob(res, format, 0.94));
  canvas.width = canvas.height = 0;
  if (!blob) throw new Error("Your browser could not create that image file.");
  return blob;
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
