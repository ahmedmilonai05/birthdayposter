import { DESIGNS, LAYOUTS, CATEGORIES, SIZES, DPI, drawDesign, effectivePpi, ensureFonts } from "./designs.js";
import { exportCmykPdf, exportRgbImage, downloadBlob, parseIcc } from "./exporter.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const saved = (() => {
  try { return JSON.parse(localStorage.getItem("paper-party") || "{}"); } catch { return {}; }
})();

const state = {
  designId: saved.designId || 1,
  sizeId: saved.sizeId || "4R",
  custom: saved.custom || null,
  name: saved.name ?? "",
  age: saved.age ?? "",
  message: saved.message ?? "Wishing you a year as bright as your smile.",
  date: saved.date ?? "",
  photo: null,
  photos: [],
  cutout: null,
  cutoutFor: null,
  cutoutBusy: false,
  photoName: "",
  zoom: 1, offsetX: 0, offsetY: 0, rotation: 0,
  profileBytes: null,
  profileName: "",
};
let lastFit = true;
let lastWin = null;

const design = () => DESIGNS.find((d) => d.id === state.designId) || DESIGNS[0];
const size = () => state.sizeId === "CUSTOM" && state.custom
  ? { id: "Custom", w: state.custom.w, h: state.custom.h }
  : SIZES.find((s) => s.id === state.sizeId) || SIZES[1];
const CUTOUT_LAYOUTS = [0, 1, 3]; // Strip Story, Golden Panels, Cascade Frame
const content = () => ({
  name: state.name, age: state.age, message: state.message, date: state.date,
  photos: (CUTOUT_LAYOUTS.includes(design().layout) && state.cutout && state.cutoutFor === state.photos[0])
    ? [state.cutout, ...state.photos] // secondary windows keep original photos
    : state.photos,
  zoom: state.zoom, offsetX: state.offsetX, offsetY: state.offsetY, rotation: state.rotation,
});

function persist() {
  try {
    localStorage.setItem("paper-party", JSON.stringify({
      designId: state.designId, sizeId: state.sizeId, custom: state.custom,
      name: state.name, age: state.age, message: state.message, date: state.date,
    }));
  } catch { /* private mode */ }
}

let toastTimer = null;
function toast(msg, isError = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast" + (isError ? " error" : "");
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, isError ? 6500 : 4200);
}

// ---------- preview ----------
const preview = $("#preview");
function renderPreview() {
  if (CUTOUT_LAYOUTS.includes(design().layout) && state.photos[0] &&
      state.cutoutFor !== state.photos[0] && !state.cutoutBusy) {
    ensureCutout().then((ok) => { if (ok) { renderPreview(); renderGallery(); } });
  }
  const s = size();
  const stage = $("#previewStage");
  const availW = Math.max(260, stage.clientWidth - 56);
  const maxH = window.innerWidth <= 1020 ? window.innerHeight * 0.62 : 760;
  const scale = Math.min(availW / s.w, maxH / s.h);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(s.w * scale * dpr);
  const H = Math.round(s.h * scale * dpr);
  preview.width = W; preview.height = H;
  preview.style.width = `${Math.round(s.w * scale)}px`;
  const ctx = preview.getContext("2d");
  const r = drawDesign(ctx, W, H, design(), content(), state.photo, { widthIn: s.w });
  lastFit = r.fits;
  lastWin = r.photoWin;
  $("#metaDesign").textContent = `#${design().id} · ${design().name}`;
  $("#metaSize").textContent =
    `${s.id} · ${s.w} × ${s.h} in · ${Math.round(s.w * DPI)} × ${Math.round(s.h * DPI)} px @ ${DPI} DPI`;
  renderWarnings(W);
  renderPreflight();
  persist();
}

function warningList() {
  const list = [];
  const s = size();
  if (!state.photo) {
    list.push({ type: "warn", text: "No photo yet — the frame shows a placeholder. Upload a photo in step 2 before exporting." });
  } else {
    const ppi = effectivePpi(state.photo, lastWin, s.w, preview.width);
    if (ppi && ppi < 150)
      list.push({ type: "warn", text: `Photo resolution is about ${ppi} ppi at ${s.id} — it may look soft or pixelated. A sharper original or a smaller size will print better.` });
    else if (ppi && ppi < 220)
      list.push({ type: "warn", text: `Photo resolution is about ${ppi} ppi at ${s.id} — acceptable for most prints, slightly soft up close.` });
    else if (ppi)
      list.push({ type: "ok", text: `Photo resolution is about ${ppi} ppi at ${s.id} — sharp for print.` });
  }
  if (!lastFit)
    list.push({ type: "warn", text: "The name or message is long for this size and may be clipped. Shorten the text, or choose a larger print size." });
  const mp = (s.w * DPI * s.h * DPI) / 1e6;
  if (mp > 16)
    list.push({ type: "warn", text: `${s.id} at 300 DPI is ${mp.toFixed(1)} megapixels — the CMYK PDF will be a large file and may take a little while on a phone.` });
  return list;
}
function renderWarnings() {
  const html = warningList().map((w) =>
    `<div class="warning ${w.type === "ok" ? "ok" : ""}">${w.text}</div>`).join("");
  $("#warnings").innerHTML = html;
  $("#exportWarnings").innerHTML = html;
  $("#textWarnings").innerHTML = lastFit ? "" :
    `<div class="warning">This text is long for the selected size. Shorten it for the largest, clearest print.</div>`;
}

// ---------- tabs ----------
function showTab(name) {
  $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  ["design", "photo", "text", "size", "export"].forEach((t) => {
    $(`#panel-${t}`).hidden = t !== name;
  });
  if (name === "export") renderPreflight();
}
$$(".tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
$$("[data-goto]").forEach((el) => el.addEventListener("click", () => {
  showTab(el.dataset.goto);
  $("#studio").scrollIntoView({ behavior: "smooth" });
}));

// ---------- gallery ----------
let filterCat = "All";
let filterLayout = "all";
let filterText = "";
let shownCount = 0;
const PAGE = 48;
const filtered = () => DESIGNS.filter((d) =>
  (filterCat === "All" || d.category === filterCat) &&
  (filterLayout === "all" || d.layout === Number(filterLayout)) &&
  (!filterText || d.name.toLowerCase().includes(filterText) ||
    d.category.toLowerCase().includes(filterText) || d.motif.includes(filterText)));

function thumbCanvas(d) {
  const s = size();
  const c = document.createElement("canvas");
  const W = 260;
  c.width = W;
  c.height = Math.round(W * (s.h / s.w));
  const ctx = c.getContext("2d");
  drawDesign(ctx, c.width, c.height, d,
    { ...content(), name: state.name || "Ayesha" }, state.photo,
    { widthIn: s.w, placeholderLabel: false });
  return c;
}

function renderGallery(reset = true) {
  const gallery = $("#gallery");
  if (reset) { gallery.innerHTML = ""; shownCount = 0; }
  const list = filtered();
  $("#designCount").textContent = "300";
  const next = list.slice(shownCount, shownCount + PAGE);
  const frag = document.createDocumentFragment();
  next.forEach((d) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "design-card" + (d.id === state.designId ? " selected" : "");
    card.dataset.id = d.id;
    card.setAttribute("aria-label", `Design ${d.id}: ${d.name}`);
    card.appendChild(thumbCanvas(d));
    const strong = document.createElement("strong");
    strong.textContent = d.name;
    const span = document.createElement("span");
    span.textContent = `#${d.id} · ${d.category}`;
    card.append(strong, span);
    card.addEventListener("click", () => {
      state.designId = d.id;
      $$(".design-card").forEach((el) =>
        el.classList.toggle("selected", Number(el.dataset.id) === d.id));
      renderPreview();
    });
    frag.appendChild(card);
  });
  gallery.appendChild(frag);
  shownCount += next.length;
  $("#galleryEnd").hidden = shownCount < list.length || list.length === 0;
  if (list.length === 0)
    gallery.innerHTML = `<p class="gallery-end">No designs match that search. Try “gold”, “kids” or clear the filter.</p>`;
}
new IntersectionObserver((entries) => {
  if (entries[0].isIntersecting && shownCount < filtered().length) renderGallery(false);
}, { rootMargin: "600px" }).observe($("#gallerySentinel"));

const layoutFilter = $("#layoutFilter");
layoutFilter.innerHTML = `<option value="all">All 12 layouts</option>` +
  LAYOUTS.map(([n], i) => `<option value="${i}">${n}</option>`).join("");
layoutFilter.addEventListener("change", () => { filterLayout = layoutFilter.value; renderGallery(); });
$("#designSearch").addEventListener("input", (e) => {
  filterText = e.target.value.trim().toLowerCase();
  renderGallery();
});
$("#categoryChips").innerHTML = CATEGORIES.map((c) =>
  `<button type="button" class="chip" data-cat="${c}" aria-pressed="${c === "All"}">${c}</button>`).join("");
$$("#categoryChips .chip").forEach((chip) => chip.addEventListener("click", () => {
  filterCat = chip.dataset.cat;
  $$("#categoryChips .chip").forEach((c) =>
    c.setAttribute("aria-pressed", String(c === chip)));
  renderGallery();
}));

// ---------- photo ----------
const photoInput = $("#photoInput");
async function loadPhoto(file) {
  if (!file) return;
  const name = (file.name || "").toLowerCase();
  const isHeic = name.endsWith(".heic") || name.endsWith(".heif") ||
    file.type === "image/heic" || file.type === "image/heif";
  if (file.size > 45 * 1024 * 1024) {
    toast("That photo is over 45 MB. Please choose a smaller copy — print quality will still be fine.", true);
    return;
  }
  try {
    let bmp;
    try {
      bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      bmp = await createImageBitmap(file);
    }
    if (state.photos.length === 0) { state.cutout = null; state.cutoutFor = null; }
    state.photos.push(bmp);
    state.photo = state.photos[0];
    state.photoName = file.name || "photo";
    return true;
  } catch {
    toast(isHeic
      ? "This browser cannot open HEIC photos (Safari can). Please export or share the photo as JPG, then try again."
      : "That file could not be read as a photo. Please try a JPG, PNG or WebP image.", true);
    return false;
  }
}
async function loadPhotos(files) {
  const list = [...files].slice(0, 12);
  if (!list.length) return;
  let added = 0;
  for (const f of list) if (await loadPhoto(f)) added++;
  if (!added) return;
  if (state.photos.length === added) resetCrop(false);
  syncPhotoUI();
  renderPreview();
  renderGallery();
  toast(state.photos.length > 1
    ? `${state.photos.length} photos in the frame — try a Collage Grid, Polaroid or Film Strip design to see them all.`
    : "Photo placed in the frame. Add more photos for collage designs.");
}
function syncPhotoUI() {
  const has = state.photos.length > 0;
  $("#photoActions").hidden = !has;
  $("#photoInfo").textContent = has
    ? `${state.photos.length} photo${state.photos.length > 1 ? "s" : ""} · main ${state.photo.width} × ${state.photo.height} px`
    : "";
  $("#dropzoneTitle").textContent = has
    ? "Photos placed — drop more to add them"
    : "Drop photos here, or tap to choose";
  const list = $("#photoList");
  list.innerHTML = "";
  state.photos.forEach((bmp, i) => {
    const wrap = document.createElement("div");
    wrap.className = "photo-thumb";
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
    const ctx = c.getContext("2d");
    const scale = Math.max(128 / bmp.width, 128 / bmp.height);
    ctx.drawImage(bmp, (128 - bmp.width * scale) / 2, (128 - bmp.height * scale) / 2,
      bmp.width * scale, bmp.height * scale);
    const num = document.createElement("span");
    num.className = "thumb-num";
    num.textContent = i + 1;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "×";
    btn.setAttribute("aria-label", `Remove photo ${i + 1}`);
    btn.addEventListener("click", () => {
      const [gone] = state.photos.splice(i, 1);
      if (gone && gone.close) gone.close();
      state.photo = state.photos[0] || null;
      syncPhotoUI(); renderPreview(); renderGallery();
    });
    wrap.append(c, num, btn);
    list.appendChild(wrap);
  });
}
$("#choosePhoto").addEventListener("click", () => photoInput.click());
$("#replacePhoto").addEventListener("click", () => photoInput.click());
$("#heroUpload").addEventListener("click", () => { showTab("photo"); photoInput.click(); });
photoInput.addEventListener("change", () => { loadPhotos(photoInput.files); photoInput.value = ""; });

// ---- main photo background removal (on-device person segmentation) ----
let segmenterPromise = null;
function loadSegmenter() {
  if (!segmenterPromise) {
    segmenterPromise = (async () => {
      let vision, base;
      for (const cdn of ["https://cdn.jsdelivr.net/npm", "https://unpkg.com"]) {
        try {
          vision = await import(`${cdn}/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs`);
          base = `${cdn}/@mediapipe/tasks-vision@0.10.14/wasm`;
          break;
        } catch (e) { /* try next CDN */ }
      }
      if (!vision) throw new Error("segmentation library unavailable");
      const fileset = await vision.FilesetResolver.forVisionTasks(base);
      return vision.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
        outputCategoryMask: true,
        outputConfidenceMasks: false,
      });
    })();
  }
  return segmenterPromise;
}
async function ensureCutout() {
  const src = state.photos[0];
  if (!src) return false;
  if (state.cutout && state.cutoutFor === src) return true;
  if (state.cutoutBusy) return false;
  state.cutoutBusy = true;
  const btn = $("#cutoutPhoto");
  if (btn) { btn.disabled = true; btn.textContent = "Removing background…"; }
  try {
    const segmenter = await loadSegmenter();
    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(src.width, src.height));
    const w = Math.round(src.width * scale), h = Math.round(src.height * scale);
    const work = document.createElement("canvas");
    work.width = w; work.height = h;
    work.getContext("2d").drawImage(src, 0, 0, w, h);
    const result = segmenter.segment(work);
    const mask = result.categoryMask;
    const maskData = mask.getAsUint8Array();
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = mask.width; maskCanvas.height = mask.height;
    const mctx = maskCanvas.getContext("2d");
    const img = mctx.createImageData(mask.width, mask.height);
    for (let i = 0; i < maskData.length; i++) {
      img.data[i * 4 + 3] = maskData[i] === 0 ? 255 : 0; // selfie model: category 0 = person
    }
    mctx.putImageData(img, 0, 0);
    const make = (invert) => {
      const out = document.createElement("canvas");
      out.width = w; out.height = h;
      const octx = out.getContext("2d");
      octx.drawImage(work, 0, 0);
      octx.globalCompositeOperation = invert ? "destination-out" : "destination-in";
      try { octx.filter = "blur(2px)"; } catch (e) {}
      octx.drawImage(maskCanvas, 0, 0, w, h);
      out.__cutout = true;
      return out;
    };
    let out = make(false);
    const probe = out.getContext("2d").getImageData(0, 0, w, h).data;
    let kept = 0;
    for (let i = 3; i < probe.length; i += 40) if (probe[i] > 128) kept++;
    const ratio = kept / Math.ceil(probe.length / 40);
    if (ratio > 0.97 || ratio < 0.02) out = make(true);
    state.cutout = out;
    state.cutoutFor = src;
    mask.close();
    return true;
  } catch (err) {
    console.error(err);
    state.cutoutFor = src; // do not retry in a loop; original photo stays
    state.cutout = null;
    return false;
  } finally {
    state.cutoutBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = "Remove main photo background"; }
  }
}
$("#cutoutPhoto").addEventListener("click", async () => {
  if (!state.photo) return;
  state.cutoutFor = null; // force retry on manual click
  const ok = await ensureCutout();
  if (ok) {
    renderPreview(); renderGallery();
    toast("Background removed — cutout is used only in frames that need it (Strip, Golden, Cascade). Other frames keep the original photo.");
  } else {
    toast("Background removal could not load (needs internet the first time). Please check your connection and try again.", true);
  }
});
$("#removePhoto").addEventListener("click", () => {
  state.photos.forEach((b) => { if (b.close) b.close(); });
  state.photos = [];
  state.photo = null; state.photoName = "";
  syncPhotoUI();
  renderPreview(); renderGallery();
});

["dragenter", "dragover"].forEach((ev) => {
  document.addEventListener(ev, (e) => {
    e.preventDefault();
    $("#previewStage").classList.add("dragging");
    $("#dropHint").hidden = false;
    $("#dropzone").classList.add("dragging");
  });
});
["dragleave", "drop"].forEach((ev) => {
  document.addEventListener(ev, (e) => {
    e.preventDefault();
    if (ev === "dragleave" && e.relatedTarget) return;
    $("#previewStage").classList.remove("dragging");
    $("#dropHint").hidden = true;
    $("#dropzone").classList.remove("dragging");
  });
});
document.addEventListener("drop", (e) => {
  const files = e.dataTransfer && e.dataTransfer.files;
  if (files && files.length) loadPhotos(files);
});

// drag photo in preview + arrow keys
let dragging = null;
preview.addEventListener("pointerdown", (e) => {
  dragging = { x: e.clientX, y: e.clientY, ox: state.offsetX, oy: state.offsetY };
  preview.setPointerCapture(e.pointerId);
});
preview.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const rect = preview.getBoundingClientRect();
  state.offsetX = clamp(dragging.ox + ((e.clientX - dragging.x) / rect.width) * 2, -1, 1);
  state.offsetY = clamp(dragging.oy + ((e.clientY - dragging.y) / rect.height) * 2, -1, 1);
  syncSliders(); renderPreview();
});
["pointerup", "pointercancel"].forEach((ev) =>
  preview.addEventListener(ev, () => { dragging = null; }));
preview.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 0.1 : 0.03;
  if (e.key === "ArrowLeft") state.offsetX = clamp(state.offsetX - step, -1, 1);
  else if (e.key === "ArrowRight") state.offsetX = clamp(state.offsetX + step, -1, 1);
  else if (e.key === "ArrowUp") state.offsetY = clamp(state.offsetY - step, -1, 1);
  else if (e.key === "ArrowDown") state.offsetY = clamp(state.offsetY + step, -1, 1);
  else return;
  e.preventDefault(); syncSliders(); renderPreview();
});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// crop controls
function syncSliders() {
  $("#zoom").value = state.zoom;
  $("#offsetX").value = state.offsetX;
  $("#offsetY").value = state.offsetY;
  $("#rotation").value = state.rotation;
  $("#zoomOut").textContent = `${Math.round(state.zoom * 100)}%`;
  $("#offsetXOut").textContent = state.offsetX.toFixed(2);
  $("#offsetYOut").textContent = state.offsetY.toFixed(2);
  $("#rotationOut").textContent = `${state.rotation}°`;
}
[["zoom", "zoom"], ["offsetX", "offsetX"], ["offsetY", "offsetY"], ["rotation", "rotation"]]
  .forEach(([id, key]) => {
    $(`#${id}`).addEventListener("input", (e) => {
      state[key] = Number(e.target.value);
      syncSliders(); renderPreview();
    });
  });
function resetCrop(announce = true) {
  state.zoom = 1; state.offsetX = 0; state.offsetY = 0; state.rotation = 0;
  syncSliders();
  if (announce) renderPreview();
}
$("#resetCrop").addEventListener("click", () => resetCrop());
$("#rotate90").addEventListener("click", () => {
  state.rotation = ((state.rotation + 90 + 180) % 360) - 180;
  syncSliders(); renderPreview();
});

// ---------- text ----------
$("#nameInput").value = state.name;
$("#ageInput").value = state.age;
$("#messageInput").value = state.message;
$("#messageCount").textContent = state.message.length;
$("#nameInput").addEventListener("input", (e) => { state.name = e.target.value; renderPreview(); });
$("#ageInput").addEventListener("input", (e) => {
  state.age = e.target.value.replace(/[^\d]/g, "");
  e.target.value = state.age;
  renderPreview();
});
$("#dateInput").value = state.date;
$("#dateInput").addEventListener("change", (e) => { state.date = e.target.value; renderPreview(); renderGallery(); });
$("#messageInput").addEventListener("input", (e) => {
  state.message = e.target.value;
  $("#messageCount").textContent = state.message.length;
  renderPreview();
});

// ---------- sizes ----------
function renderSizes() {
  const grid = $("#sizeGrid");
  grid.innerHTML = "";
  SIZES.forEach((s) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "size-card" + (state.sizeId === s.id ? " selected" : "");
    card.setAttribute("role", "radio");
    card.setAttribute("aria-checked", String(state.sizeId === s.id));
    const shapeH = 52;
    const shapeW = Math.max(22, Math.round(shapeH * (s.w / s.h)));
    card.innerHTML =
      `<span class="size-shape" style="width:${shapeW}px;height:${shapeH}px"></span>` +
      `<strong>${s.id}</strong><span>${s.w} × ${s.h} in<br>${Math.round(s.w * DPI)} × ${Math.round(s.h * DPI)} px</span>`;
    card.addEventListener("click", () => {
      state.sizeId = s.id;
      renderSizes(); renderPreview(); renderGallery();
    });
    grid.appendChild(card);
  });
  if (state.sizeId === "CUSTOM" && state.custom) {
    const note = document.createElement("p");
    note.className = "field-note";
    note.textContent = `Custom size active: ${state.custom.w} × ${state.custom.h} in.`;
    grid.appendChild(note);
  }
}
$("#applyCustom").addEventListener("click", () => {
  const w = Number($("#customW").value);
  const h = Number($("#customH").value);
  const note = $("#customNote");
  if (!w || !h || w < 1 || h < 1) {
    note.textContent = "Please enter both width and height, at least 1 inch each.";
    return;
  }
  if (w > 30 || h > 30) {
    note.textContent = "That is larger than 30 inches on a side — files become enormous and most labs cannot print it. Please check the size with your print shop.";
    return;
  }
  const mp = (w * DPI * h * DPI) / 1e6;
  if (mp > 40) {
    note.textContent = `That size is ${mp.toFixed(0)} megapixels at 300 DPI — too large to export reliably in a browser. Try a smaller size, or ask your print shop if 200 DPI is acceptable.`;
    return;
  }
  state.custom = { w, h };
  state.sizeId = "CUSTOM";
  note.textContent = `Custom size set: ${w} × ${h} in · ${Math.round(w * DPI)} × ${Math.round(h * DPI)} px at 300 DPI.`;
  renderSizes(); renderPreview(); renderGallery();
});

// ---------- export ----------
function profileChoice() {
  return document.querySelector("input[name='profile']:checked").value;
}
$$("input[name='profile']").forEach((r) => r.addEventListener("change", () => {
  $("#profileUpload").hidden = profileChoice() !== "custom";
  renderPreflight();
}));
$("#profileInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) {
    toast("That profile file is unusually large (over 12 MB). Please check it is the right .icc file.", true);
    return;
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = parseIcc(bytes);
  if (!check.ok) { toast(check.reason, true); return; }
  state.profileBytes = bytes;
  state.profileName = file.name.replace(/\.(icc|icm)$/i, "");
  $("#profileName").textContent = `Using ${file.name} — it will be embedded in the PDF.`;
  renderPreflight();
  toast("Print-shop profile loaded. It stays on this device.");
});
$("#bleedCheck").addEventListener("change", renderPreflight);
$("#intentSelect").addEventListener("change", renderPreflight);

function renderPreflight() {
  const s = size();
  const bleed = $("#bleedCheck").checked;
  const profile = profileChoice() === "custom"
    ? (state.profileName || "your uploaded profile (choose a file)")
    : "CGATS21_CRPC6 (GRACoL 2013 condition)";
  const rows = [
    ["Design", `#${design().id} · ${design().name}`],
    ["Print size", `${s.id} · ${s.w} × ${s.h} inches (trim)`],
    ["Resolution", `${Math.round(s.w * DPI)} × ${Math.round(s.h * DPI)} px @ ${DPI} DPI`],
    ["CMYK file", "PDF · DeviceCMYK image · embedded ICC output intent"],
    ["Profile", profile],
    ["Intent", $("#intentSelect").selectedOptions[0].textContent],
    ["Bleed", bleed ? "3 mm on all sides (TrimBox marks the finished size)" : "None — exact trim size, no crop marks"],
    ["Photo", state.photo ? `${state.photos.length} photo(s), main ${state.photo.width} × ${state.photo.height} px, processed on this device` : "Not uploaded yet"],
  ];
  $("#preflight").innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
  $("#exportCmykSub").textContent =
    `${s.id} ${s.w}×${s.h}in · DeviceCMYK · ${profileChoice() === "custom" ? "your profile" : "CGATS21 CRPC6"}`;
}

function setExporting(busy, label) {
  ["exportCmyk", "exportRgb", "exportGeneric", "topDownload"].forEach((id) =>
    { $(`#${id}`).disabled = busy; });
  $("#exportProgress").hidden = !busy;
  if (label) $("#progressText").textContent = label;
}
function progress(frac, label) {
  $("#progressFill").style.width = `${Math.round(frac * 100)}%`;
  if (label) $("#progressText").textContent = label;
}
function fileBase() {
  const s = size();
  const name = (state.name || "birthday").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "birthday";
  return `paper-party-${name}-${s.id.toLowerCase()}-design-${design().id}`;
}

async function doCmyk(generic = false) {
  if (!state.photo) {
    toast("Upload a photo first — the frame still shows a placeholder.", true);
    showTab("photo");
    return;
  }
  if (!generic && profileChoice() === "custom" && !state.profileBytes) {
    toast("Choose your print shop's .icc profile file, or switch back to the bundled CGATS21 profile.", true);
    return;
  }
  showTab("export");
  setExporting(true, "Preparing…");
  progress(0.01, "Preparing…");
  try {
    const blob = await exportCmykPdf({
      design: design(), content: content(), photo: state.photo, size: size(),
      bleedMm: $("#bleedCheck").checked ? 3 : 0,
      intent: Number($("#intentSelect").value),
      profileBytes: profileChoice() === "custom" ? state.profileBytes : null,
      profileName: profileChoice() === "custom"
        ? state.profileName
        : "CGATS21_CRPC6 (GRACoL 2013 condition)",
      generic,
      onProgress: progress,
    });
    const mb = (blob.size / 1048576).toFixed(1);
    downloadBlob(blob, `${fileBase()}-cmyk${generic ? "-generic" : ""}.pdf`);
    toast(generic
      ? `Generic CMYK PDF downloaded (${mb} MB) — no ICC profile embedded, colours are uncharacterised.`
      : `CMYK PDF downloaded (${mb} MB) with the ICC profile embedded. Give this file to your print shop.`);
    celebrate();
  } catch (err) {
    toast(`Export failed: ${err.message} You can try the generic CMYK option, or a smaller size.`, true);
  } finally {
    setExporting(false);
  }
}
$("#exportCmyk").addEventListener("click", () => doCmyk(false));
$("#exportGeneric").addEventListener("click", () => doCmyk(true));
$("#topDownload").addEventListener("click", () => doCmyk(false));
$("#exportRgb").addEventListener("click", async () => {
  if (!state.photo) {
    toast("Upload a photo first — the frame still shows a placeholder.", true);
    showTab("photo");
    return;
  }
  setExporting(true, "Rendering sRGB JPG…");
  try {
    const blob = await exportRgbImage({
      design: design(), content: content(), photo: state.photo, size: size(),
    });
    downloadBlob(blob, `${fileBase()}-srgb.jpg`);
    toast("sRGB JPG downloaded — labelled RGB, for photo labs that prefer it.");
    celebrate();
  } catch (err) {
    toast(`Export failed: ${err.message}`, true);
  } finally {
    setExporting(false);
  }
});

// ---------- celebration ----------
function celebrate() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("#celebration");
  c.width = innerWidth; c.height = innerHeight;
  const ctx = c.getContext("2d");
  const colors = ["#e4572e", "#b8862f", "#4e9a8f", "#e88bb0", "#33506e"];
  const parts = Array.from({ length: 110 }, () => ({
    x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.35,
    w: 6 + Math.random() * 7, h: 3 + Math.random() * 5,
    vy: 2.2 + Math.random() * 3.2, vx: -1.4 + Math.random() * 2.8,
    rot: Math.random() * Math.PI, vr: -0.12 + Math.random() * 0.24,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const start = performance.now();
  (function frame(now) {
    ctx.clearRect(0, 0, c.width, c.height);
    parts.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (now - start < 2600) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, c.width, c.height);
  })(start);
}

// ---------- reset ----------
const dialog = $("#resetDialog");
$("#resetAll").addEventListener("click", () => dialog.showModal());
$("#resetCancel").addEventListener("click", () => dialog.close());
$("#resetConfirm").addEventListener("click", () => {
  dialog.close();
  state.photos.forEach((b) => { if (b.close) b.close(); });
  state.photos = [];
  state.photo = null; state.photoName = "";
  syncPhotoUI();
  state.name = ""; state.age = ""; state.message = "";
  $("#nameInput").value = ""; $("#ageInput").value = "";
  $("#messageInput").value = ""; $("#messageCount").textContent = "0";
  resetCrop(false);
  renderPreview(); renderGallery();
  toast("Fresh canvas. Your design and size stayed put.");
});

// ---------- init ----------
syncSliders();
renderSizes();
renderPreview();
renderGallery();
// Redraw once the bundled script/display fonts arrive, so the first
// paint never sticks with a fallback serif.
ensureFonts().then(() => { renderPreview(); renderGallery(); });
let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderPreview, 160);
});
