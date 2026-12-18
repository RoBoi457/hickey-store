const PRODUCTS = {
  "kathor-clock": { name: "The Rohtak Clock", price: 69, category: "keychain", image: "assets/keychain-products-opt/01-rohtak-standard-time.jpg", soldOut: true },
  pda: { name: "PDA Tree", price: 69, category: "keychain", image: "assets/keychain-products-opt/02-pda-campus.jpg" },
  "submit-mode": { name: "Spiderman", price: 69, category: "keychain", image: "assets/keychain-products-opt/03-atp-submit.jpg" },
  "clock-it": { name: "Clock It", price: 69, category: "keychain", image: "assets/keychain-products-opt/04-clock-it.jpg" },
  "coke-paglu": { name: "Diet Coke Paglu", price: 69, category: "keychain", image: "assets/keychain-products-opt/05-diet-coke-paglu.jpg" },
  cooks: { name: "Cooked", price: 69, category: "keychain", image: "assets/keychain-products-opt/06-cooks.jpg", soldOut: true },
  "proxy-pass": { name: "Claudey Proxy Mat Laga", price: 69, category: "keychain", image: "assets/keychain-products-opt/07-proxy-mat-laga.jpg", soldOut: true },
  baddie: { name: "The Baddie Club", price: 69, category: "keychain", image: "assets/keychain-products-opt/08-baddie.jpg" },
  "kathor-land": { name: "Kathor Land", price: 69, category: "keychain", image: "assets/keychain-products-opt/09-kathor-land.jpg" },
  nonchalant: { name: "Non Chalant", price: 69, category: "keychain", image: "assets/keychain-products-opt/11-nonchalant.jpg" },
  "two-friends": { name: "Couple Design", price: 99, category: "keychain", image: "assets/keychain-products-opt/12-two-friends.jpg" },
  "campus-cat-nap": { name: "CAT Whore", price: 69, category: "keychain", image: "assets/keychain-products-opt/13-cat-whore-campus-nap.jpg" },
  "clinger-cat-club": { name: "Gingerrrrr", price: 69, category: "keychain", image: "assets/keychain-products-opt/14-clinger-cat-club.jpg" },
  "same-old-day": { name: "CAT checklist", price: 69, category: "keychain", image: "assets/keychain-products-opt/15-same-old-day.jpg" }
};

if (window.HickeyStickers && Array.isArray(window.HickeyStickers.items)) {
  for (const sticker of window.HickeyStickers.items) {
    PRODUCTS[sticker.id] = sticker;
  }
  for (const pack of (window.HickeyStickers.featuredPacks || [])) {
    PRODUCTS[pack.id] = pack;
  }
}

const CUSTOM_STICKER_SIZES = [
  { id: "custom-sticker-2x2", size: "2 × 2 in", price: 19 },
  { id: "custom-sticker-3x3", size: "3 × 3 in", price: 29 },
  { id: "custom-sticker-4x4", size: "4 × 4 in", price: 39 },
  { id: "custom-sticker-5x5", size: "5 × 5 in", price: 59 }
];
for (const customSize of CUSTOM_STICKER_SIZES) {
  PRODUCTS[customSize.id] = {
    name: "Custom Sticker " + customSize.size,
    title: "Custom Sticker " + customSize.size,
    price: customSize.price,
    category: "custom-sticker",
    pack: "Custom Stickers",
    size: customSize.size,
    image: "assets/custom/question-sticker.webp"
  };
}

const DEFAULT_GALLERY_LABELS = ["Sticker", "On a product", "In a pack"];

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function featuredPackFor(product) {
  const packs = (window.HickeyStickers && Array.isArray(window.HickeyStickers.featuredPacks)) ? window.HickeyStickers.featuredPacks : [];
  return packs.find((pack) => Array.isArray(pack.stickerIds) && pack.stickerIds.includes(product.id)) || null;
}

function packMatesFor(product) {
  const items = (window.HickeyStickers && Array.isArray(window.HickeyStickers.items)) ? window.HickeyStickers.items : [];
  const featured = featuredPackFor(product);
  if (featured) {
    const designs = featured.stickerIds
      .map((id) => (id === product.id ? product : items.find((item) => item.id === id)))
      .filter(Boolean)
      .slice(0, 5);
    if (designs.length) return designs;
  }
  const mates = items.filter((item) => item.pack === product.pack && item.id !== product.id);
  const designs = [product, ...mates].slice(0, 5);
  while (designs.length < 5) designs.push(product);
  return designs;
}

function laptopMockupMarkup(product) {
  return '<div class="mockup mockup-laptop" aria-hidden="true">' +
    '<div class="mockup-laptop-lid">' +
      '<div class="mockup-laptop-screen"><img src="' + escapeHtml(product.image) + '" alt="" draggable="false"></div>' +
    '</div>' +
  '</div>';
}

function packMockupMarkup(product) {
  const stickers = packMatesFor(product).map((design, index) =>
    '<img class="mockup-pack-sticker mockup-pack-sticker-' + (index + 1) + '" src="' + escapeHtml(design.image) + '" alt="" draggable="false">'
  ).join("");
  return '<div class="mockup mockup-pack" aria-hidden="true">' +
    '<div class="mockup-notebook">' + stickers + '</div>' +
  '</div>';
}

function galleryEntriesFor(product) {
  const configured = window.HICKEY_GALLERIES && window.HICKEY_GALLERIES[product.id];
  if (Array.isArray(configured) && configured.length) {
    return configured.map((entry, index) => {
      if (typeof entry === "string") {
        return { src: entry, label: DEFAULT_GALLERY_LABELS[index] || "" };
      }
      if (!entry || !entry.src) return null;
      return { src: entry.src, label: entry.label || DEFAULT_GALLERY_LABELS[index] || "" };
    }).filter(Boolean);
  }
  if (product.category === "sticker") {
    const featured = featuredPackFor(product);
    return [
      { src: product.image, label: "Sticker" },
      { html: laptopMockupMarkup(product), label: "On a laptop" },
      { html: packMockupMarkup(product), label: featured ? "In the " + featured.title + " pack" : "In a pack" }
    ];
  }
  return [{ src: product.image, label: "" }];
}

function cardGalleryUrlsFor(item) {
  const configured = window.HICKEY_GALLERIES && window.HICKEY_GALLERIES[item.id];
  if (Array.isArray(configured) && configured.length) {
    const urls = configured
      .map((entry) => (typeof entry === "string" ? entry : entry?.src))
      .filter(Boolean);
    if (urls.length) return urls;
  }
  return item.image ? [item.image] : [];
}

function renderCardMediaMarkup(item, altText) {
  const urls = cardGalleryUrlsFor(item);
  if (urls.length <= 1) {
    return '<img src="' + escapeHtml(urls[0] || item.image || "") + '" alt="' + escapeHtml(altText) + '" loading="lazy" decoding="async">';
  }
  const slides = urls.map((src, idx) =>
    '<div class="card-carousel-slide"><img src="' + escapeHtml(src) + '" alt="' + escapeHtml(altText + (idx > 0 ? " — photo " + (idx + 1) : "")) + '" loading="lazy" decoding="async"' + (idx > 0 ? ' fetchpriority="low"' : '') + ' draggable="false"></div>'
  ).join("");
  const dots = urls.map((_, idx) =>
    '<button type="button" class="card-carousel-dot' + (idx === 0 ? " is-active" : "") + '" data-card-dot="' + idx + '" aria-label="Show photo ' + (idx + 1) + '"></button>'
  ).join("");
  return '<div class="card-carousel" data-card-carousel data-slide-index="0" data-slide-count="' + urls.length + '">' +
    '<div class="card-carousel-track">' + slides + '</div>' +
    '<button type="button" class="card-carousel-arrow card-carousel-prev" data-card-prev aria-label="Previous photo">‹</button>' +
    '<button type="button" class="card-carousel-arrow card-carousel-next" data-card-next aria-label="Next photo">›</button>' +
    '<div class="card-carousel-dots" aria-label="Product photos">' + dots + '</div>' +
  '</div>';
}

function setCardSlide(carousel, index, animate = true) {
  if (!carousel) return;
  const count = Number(carousel.dataset.slideCount || 0);
  if (count <= 1) return;
  const nextIndex = ((index % count) + count) % count;
  carousel.dataset.slideIndex = String(nextIndex);
  const track = carousel.querySelector(".card-carousel-track");
  if (track) {
    track.style.transition = animate ? "transform .32s cubic-bezier(.22,.8,.26,1)" : "none";
    track.style.transform = "translate3d(-" + (nextIndex * 100) + "%, 0, 0)";
  }
  carousel.querySelectorAll(".card-carousel-dot").forEach((dot, idx) => {
    dot.classList.toggle("is-active", idx === nextIndex);
  });
  applyCardPanelTone(carousel.closest(".product-card"), nextIndex);
}

// --- Vibrant mockup-matched card info panels ---
const cardToneCache = new Map();
let cardColorCanvas = null;
let cardColorCtx = null;

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  const s = max === 0 ? 0 : d / max;
  return { s, v: max };
}

function relativeLuminance(r, g, b) {
  const lin = (c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function pickBucketColor(pixels, preferVibrant) {
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const { s, v } = rgbToHsv(r, g, b);
    if (preferVibrant && v > 0.88 && s < 0.14) continue;
    if (preferVibrant && s < 0.12 && v > 0.32) continue;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    let weight = preferVibrant ? (1 + Math.pow(s, 1.6) * 5.0) : 1.0;
    if (preferVibrant && v < 0.18) weight *= 0.45;
    let entry = buckets.get(key);
    if (!entry) {
      entry = [0, 0, 0, 0];
      buckets.set(key, entry);
    }
    entry[0] += weight;
    entry[1] += r * weight;
    entry[2] += g * weight;
    entry[3] += b * weight;
  }
  let best = null;
  for (const entry of buckets.values()) {
    if (!best || entry[0] > best[0]) best = entry;
  }
  if (!best) return null;
  return [
    Math.round(best[1] / best[0]),
    Math.round(best[2] / best[0]),
    Math.round(best[3] / best[0])
  ];
}

function extractImagePanelTone(img) {
  const key = img.currentSrc || img.src;
  if (!key) return null;
  if (cardToneCache.has(key)) return cardToneCache.get(key);
  if (!img.complete || !img.naturalWidth || !img.naturalHeight) return null;

  try {
    if (!cardColorCanvas) {
      cardColorCanvas = document.createElement("canvas");
      cardColorCanvas.width = 48;
      cardColorCanvas.height = 48;
      cardColorCtx = cardColorCanvas.getContext("2d", { willReadFrequently: true });
    }
    const size = 48;
    cardColorCtx.clearRect(0, 0, size, size);
    cardColorCtx.drawImage(img, 0, 0, size, size);
    const data = cardColorCtx.getImageData(0, 0, size, size).data;

    const border = [];
    const interior = [];
    let bSumR = 0, bSumG = 0, bSumB = 0, bCount = 0;

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const idx = (y * size + x) * 4;
        const a = data[idx + 3];
        if (a < 200) continue;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const isBorder = x < 2 || x >= size - 2 || y < 2 || y >= size - 2;
        if (isBorder) {
          border.push(r, g, b);
          bSumR += r; bSumG += g; bSumB += b; bCount += 1;
        }
        interior.push(r, g, b);
      }
    }

    let chosen = null;
    if (bCount > 0) {
      const avg = rgbToHsv(bSumR / bCount, bSumG / bCount, bSumB / bCount);
      if (avg.s >= 0.22 || avg.v <= 0.35) {
        chosen = pickBucketColor(border, false);
      }
    }
    if (!chosen) chosen = pickBucketColor(interior, true);
    if (!chosen) chosen = [22, 27, 38];

    // Lift near-pure black slightly to rich obsidian slate for clean separation in dark mode
    if (chosen[0] < 22 && chosen[1] < 24 && chosen[2] < 32) {
      chosen = [22, 27, 38];
    }

    const [r, g, b] = chosen;
    const lum = relativeLuminance(r, g, b);
    const result = {
      bg: "rgb(" + r + ", " + g + ", " + b + ")",
      tone: lum < 0.36 ? "light" : "dark"
    };
    cardToneCache.set(key, result);
    return result;
  } catch (_) {
    return null;
  }
}

function applyCardPanelTone(card, slideIndex) {
  if (!card || (!card.classList.contains("sticker-card") && !card.classList.contains("featured-pack-card"))) return;
  const info = card.querySelector(".product-info");
  if (!info) return;
  const slides = card.querySelectorAll(".card-carousel-slide img");
  const idx = Number.isInteger(slideIndex)
    ? slideIndex
    : Number(card.querySelector("[data-card-carousel]")?.dataset.slideIndex || 0);
  const img = slides.length ? (slides[idx] || slides[0]) : card.querySelector(".product-photo img");
  if (!img) return;

  const paint = () => {
    const res = extractImagePanelTone(img);
    if (!res) return;
    info.style.setProperty("--panel-bg", res.bg);
    info.dataset.panelTone = res.tone;
  };
  if (img.complete && img.naturalWidth > 0) paint();
  else img.addEventListener("load", paint, { once: true });
}

function paintCardPanelsIn(container) {
  if (!container) return;
  container.querySelectorAll(".sticker-card, .featured-pack-card").forEach((card) => applyCardPanelTone(card));
}

document.documentElement.classList.add("motion-ready");

const STORAGE_KEY = "hickey-basket-v1";

// Single-sticker volume pricing. Keep in sync with STICKER_PRICE_TIERS in
// functions/_catalog.js — the server recomputes every order with these rates.
const STICKER_PRICE_TIERS = [
  { min: 1, max: 4, price: 15 },
  { min: 5, max: 9, price: 12 },
  { min: 10, max: Infinity, price: 10 }
];

function stickerUnitPrice(count) {
  const qty = Number(count);
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  const tier = STICKER_PRICE_TIERS.find((entry) => qty >= entry.min && qty <= entry.max);
  return tier ? tier.price : STICKER_PRICE_TIERS[STICKER_PRICE_TIERS.length - 1].price;
}
const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const rupeesExact = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nav = document.getElementById("float-nav");
const drawer = document.getElementById("basket-drawer");
const scrim = document.getElementById("scrim");
const checkoutLayer = document.getElementById("checkout-layer");
const productPreviewLayer = document.getElementById("product-preview-layer");
const contactLayer = document.getElementById("contact-layer");
const checkoutForm = document.getElementById("checkout-form");
const contactForm = document.getElementById("contact-form");
const toast = document.getElementById("toast");
let basket = readBasket();
let toastTimer;
let lastScrollY = window.scrollY;
let previewProductId = null;
let previewReturnFocus = null;
let previewGallery = [];
let previewGalleryIndex = 0;
let galleryPointerStart = null;
let contactType = "suggestion";
let contactReturnFocus = null;

function isSingleSticker(product) {
  return product?.category === "sticker";
}

function singleStickerCount() {
  return Object.entries(basket).reduce((sum, [id, qty]) => {
    return isSingleSticker(PRODUCTS[id]) ? sum + qty : sum;
  }, 0);
}

function lineTotal(id, quantity = basket[id] || 0) {
  const product = PRODUCTS[id];
  if (!product || !quantity) return 0;
  const unit = isSingleSticker(product) ? stickerUnitPrice(singleStickerCount()) : product.price;
  return unit * quantity;
}

const contactCopy = {
  suggestion: {
    eyebrow: "A LITTLE IDEA, BIG LORE",
    title: 'Pitch us a <em>new inside joke.</em>',
    intro: "What should we make next? Give us the punchline, the reference, or just the chaotic first thought.",
    placeholder: "Type your idea here…",
    subject: "A new Hickey idea"
  },
  feedback: {
    eyebrow: "WE’RE ALL EARS",
    title: 'Question, feedback, <em>tiny rant?</em>',
    intro: "Tell us what’s working, what needs a tweak, or what you’re wondering about. We read every note.",
    placeholder: "Write your feedback or question…",
    subject: "Hickey feedback or question"
  },
  custom: {
    eyebrow: "ONE-OFF · SMALL BATCH",
    title: 'Send us your <em>design.</em>',
    intro: "Finished artwork, a rough sketch, or a reference — tell us what you want made and roughly how many pieces you have in mind. We'll reply with a proof and a quote.",
    placeholder: "Describe the design, and paste a link to your artwork or references…",
    subject: "Hickey one-off design request"
  }
};

/* Commission context: stickers = literally one piece, keychains = limited run */
const COMMISSION_COPY = {
  stickers: {
    kicker: "SINGLE-PIECE STICKER COMMISSIONS",
    title: "Your design.<br><em>Just one.</em>",
    copy: "Send finished artwork, a rough sketch, or a reference. For stickers we can press literally one piece — made only for you, and nobody else gets it.",
    points: ["Finished artwork, sketch, or reference", "Even a single piece — no minimum order", "You approve the proof before we print"],
    eyebrow: "ONE-OFF · SINGLE PIECE",
    intro: "Finished artwork, a rough sketch, or a reference — tell us what you want made, even if it's just one piece. We'll reply with a proof and a quote.",
    quantityLabel: "How many pieces? <span>(even just 1)</span>",
    quantityPlaceholder: "Just 1, or a few…",
    quantityMin: "1",
    attachLabel: "Attach your artwork <span>(images, optional)</span>"
  },
  keychains: {
    kicker: "ONE-OFF COMMISSIONS",
    title: "Your design.<br><em>Made once.</em>",
    copy: "Send finished artwork, a rough sketch, or a reference. We'll proof it with you and press a small, exclusive run — the design stays yours.",
    points: ["Finished artwork, sketch, or reference", "You approve the proof before we print", "Limited run · quote within 24 hours"],
    eyebrow: "ONE-OFF · SMALL BATCH",
    intro: "Finished artwork, a rough sketch, or a reference — tell us what you want made and roughly how many pieces you have in mind. We'll reply with a proof and a quote.",
    quantityLabel: "Small production run <span>(rough estimate)</span>",
    quantityPlaceholder: "How many pieces?",
    quantityMin: "2",
    attachLabel: "Attach your artwork <span>(images, optional)</span>"
  }
};
function commissionContext() {
  return activeCollection === "keychains" ? "keychains" : "stickers";
}
function applyCommissionContext() {
  const copy = COMMISSION_COPY[commissionContext()];
  const kicker = document.getElementById("commission-kicker");
  if (kicker) kicker.textContent = copy.kicker;
  const title = document.getElementById("commission-title");
  if (title) title.innerHTML = copy.title;
  const body = document.getElementById("commission-copy");
  if (body) body.textContent = copy.copy;
  const points = document.getElementById("commission-points");
  if (points) {
    const isKeychainCtx = commissionContext() === "keychains";
    points.hidden = !isKeychainCtx;
    if (isKeychainCtx) {
      points.innerHTML = "";
      copy.points.forEach((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        points.append(li);
      });
    }
  }
}
/* Limited-time custom stickers window. NOT started yet: set
   CUSTOM_STICKER_LAUNCH_AT to an ISO timestamp when launching and the
   72-hour countdown chips ([data-custom-timer]) will appear automatically. */
const CUSTOM_STICKER_LAUNCH_AT = null;
const CUSTOM_STICKER_WINDOW_HOURS = 72;
function updateCustomStickerTimer() {
  const chips = [...document.querySelectorAll("[data-custom-timer]")];
  if (!CUSTOM_STICKER_LAUNCH_AT || !chips.length) return;
  const start = new Date(CUSTOM_STICKER_LAUNCH_AT).getTime();
  const end = start + CUSTOM_STICKER_WINDOW_HOURS * 3600 * 1000;
  const remaining = end - Date.now();
  const pad = (n) => String(n).padStart(2, "0");
  chips.forEach((chip) => {
    if (remaining <= 0) { chip.hidden = true; return; }
    const totalSec = Math.floor(remaining / 1000);
    const text = `${pad(Math.floor(totalSec / 3600))}:${pad(Math.floor((totalSec % 3600) / 60))}:${pad(totalSec % 60)}`;
    const strong = chip.querySelector("[data-custom-timer-text]");
    if (strong) strong.textContent = text;
    chip.hidden = false;
  });
}
updateCustomStickerTimer();
if (CUSTOM_STICKER_LAUNCH_AT) setInterval(updateCustomStickerTimer, 1000);

function openContact(type, trigger) {
  contactType = contactCopy[type] ? type : "suggestion";
  contactReturnFocus = trigger || document.activeElement;
  const copy = contactCopy[contactType];
  document.getElementById("contact-eyebrow").textContent = copy.eyebrow;
  document.getElementById("contact-title").innerHTML = copy.title;
  document.getElementById("contact-intro").textContent = copy.intro;
  document.getElementById("contact-message").placeholder = copy.placeholder;
  const extras = document.getElementById("contact-extra");
  extras.hidden = contactType === "suggestion";
  document.getElementById("contact-quantity-label").hidden = contactType !== "custom";
  document.getElementById("contact-quantity").hidden = contactType !== "custom";
  if (contactType === "custom") {
    const ctxCopy = COMMISSION_COPY[commissionContext()];
    document.getElementById("contact-eyebrow").textContent = ctxCopy.eyebrow;
    document.getElementById("contact-intro").textContent = ctxCopy.intro;
    const qLabel = document.getElementById("contact-quantity-label");
    qLabel.innerHTML = ctxCopy.quantityLabel;
    const qInput = document.getElementById("contact-quantity");
    qInput.min = ctxCopy.quantityMin;
    qInput.placeholder = ctxCopy.quantityPlaceholder;
    const aLabel = document.getElementById("contact-attach-label");
    if (aLabel) aLabel.innerHTML = ctxCopy.attachLabel;
  }
  const attachWrap = document.getElementById("contact-attach-wrap");
  if (attachWrap) attachWrap.hidden = contactType !== "custom";
  if (typeof clearContactAttachments === "function") clearContactAttachments();
  document.getElementById("contact-note").textContent = "Your message will be sent directly to our team.";
  contactForm.reset();
  contactLayer.classList.add("is-open");
  contactLayer.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => document.getElementById("contact-message").focus(), 100);
}

function closeContact() {
  contactLayer.classList.remove("is-open");
  contactLayer.setAttribute("aria-hidden", "true");
  if (!checkoutLayer.classList.contains("is-open") && !drawer.classList.contains("is-open")) document.body.classList.remove("modal-open");
  if (contactReturnFocus && typeof contactReturnFocus.focus === "function") contactReturnFocus.focus();
}

function readBasket() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return Object.fromEntries(Object.entries(saved).filter(([id, qty]) => PRODUCTS[id] && Number.isInteger(qty) && qty > 0));
  } catch (_) {
    return {};
  }
}

function saveBasket() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(basket)); } catch (_) {}
  window.HickeyAuth?.persistCart(basket);
  renderBasket();
  if (productPreviewLayer.classList.contains("is-open")) renderPreviewQuantity();
}

function basketCount() {
  return Object.values(basket).reduce((sum, count) => sum + count, 0);
}

function basketTotal() {
  return Object.entries(basket).reduce((sum, [id, count]) => sum + lineTotal(id, count), 0);
}

function renderBasket() {
  const items = document.getElementById("basket-items");
  const empty = document.getElementById("basket-empty");
  const bottom = document.getElementById("drawer-bottom");
  const count = basketCount();
  const badge = document.getElementById("bag-count");
  badge.textContent = count > 99 ? "99+" : String(count);
  badge.hidden = count === 0;
  document.getElementById("basket-total").textContent = rupees.format(basketTotal());
  renderProductControls();
  const isEmpty = count === 0;
  empty.classList.toggle("is-empty", isEmpty);
  bottom.classList.toggle("is-hidden", isEmpty);
  const singleRate = stickerUnitPrice(singleStickerCount());
  items.innerHTML = Object.entries(basket).map(([id, qty]) => {
    const product = PRODUCTS[id];
    const unit = isSingleSticker(product) ? singleRate : product.price;
    const unitNote = isSingleSticker(product)
      ? '<span class="basket-unit">' + rupees.format(unit) + ' each × ' + qty + '</span>'
      : (product.category === "sticker-pack" ? '<span class="basket-unit">Pack price × ' + qty + '</span>' : "");
    return '<article class="basket-row" data-row="' + id + '">' +
      '<div class="basket-thumb"><img src="' + product.image + '" alt="" loading="lazy"></div>' +
      '<div class="basket-line"><h3>' + product.name + '</h3><strong>' + rupees.format(unit * qty) + '</strong>' + unitNote +
      '<div class="quantity-controls"><button type="button" data-quantity="' + id + '" data-change="-1" aria-label="Remove one ' + product.name + '">−</button><span>' + qty + '</span><button type="button" data-quantity="' + id + '" data-change="1" aria-label="Add one ' + product.name + '">+</button></div></div>' +
      '<button type="button" class="remove-item" data-remove="' + id + '" aria-label="Remove ' + product.name + ' from basket"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5"/></svg></button></article>';
  }).join("");
  updateCheckoutSummary();
}

function renderProductControls() {
  document.querySelectorAll(".product-card").forEach((card) => {
    const id = card.dataset.productId;
    const photo = card.querySelector(".product-photo");
    if (!id || !photo) return;
    let control = photo.querySelector(".product-quantity");
    if (!control) {
      control = document.createElement("div");
      control.className = "product-quantity";
      control.innerHTML = '<button type="button" data-product-action="decrease" aria-label="Remove one">−</button><span data-product-count aria-live="polite">1</span><button type="button" data-product-action="increase" aria-label="Add one">+</button>';
      photo.append(control);
    }
    const quantity = basket[id] || 0;
    const productName = PRODUCTS[id]?.name || "product";
    const addButton = photo.querySelector("[data-add], [data-sticker-add-trigger]");
    if (addButton) addButton.hidden = quantity > 0;
    control.hidden = quantity === 0;
    control.querySelector("[data-product-count]").textContent = String(quantity);
    control.querySelector('[data-product-action="decrease"]').setAttribute("aria-label", "Remove one " + productName);
    control.querySelector('[data-product-action="increase"]').setAttribute("aria-label", "Add one " + productName);
  });
}

function updateCheckoutSummary() {
  const total = basketTotal();
  const count = basketCount();
  document.getElementById("checkout-total").textContent = rupees.format(total);
  document.getElementById("checkout-item-summary").textContent = count + " item(s)";
  document.getElementById("submit-order").textContent = "Continue to secure payment";
  document.getElementById("basket-total").textContent = rupees.format(total);
  document.getElementById("checkout-sidebar-total").textContent = rupees.format(total);
  renderCheckoutCart();
  document.querySelector(".basket-total span").textContent = "Total";
  document.getElementById("start-checkout").textContent = "Continue to checkout";
}

function renderCheckoutCart() {
  const target = document.getElementById("checkout-summary-items");
  if (!target) return;
  const singles = singleStickerCount();
  const singleRate = stickerUnitPrice(singles);
  target.innerHTML = Object.entries(basket).map(([id, quantity]) => {
    const product = PRODUCTS[id];
    const unit = isSingleSticker(product) ? singleRate : product.price;
    return '<div class="checkout-summary-item"><img src="' + product.image + '" alt=""><div><strong>' + product.name + '</strong><span>Qty ' + quantity + ' · ' + rupees.format(unit) + ' each</span></div><b>' + rupees.format(unit * quantity) + '</b></div>';
  }).join("") + (singles >= 5
    ? '<p class="checkout-pack-note">Volume price applied: ' + singles + ' single stickers at ' + rupees.format(singleRate) + ' each.</p>'
    : "");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function openDrawer() {
  drawer.classList.add("is-open");
  drawer.setAttribute("aria-hidden", "false");
  scrim.classList.add("is-visible");
  document.body.classList.add("modal-open");
  document.getElementById("close-bag").focus();
}

function closeDrawer() {
  drawer.classList.remove("is-open");
  drawer.setAttribute("aria-hidden", "true");
  if (!checkoutLayer.classList.contains("is-open")) {
    scrim.classList.remove("is-visible");
    document.body.classList.remove("modal-open");
  }
}

function openCheckout() {
  if (basketCount() === 0) return;
  if (!window.HickeyAuth?.user) {
    closeDrawer();
    window.HickeyAuth?.request({ type: "checkout" });
    return;
  }
  closeDrawer();
  updateCheckoutSummary();
  document.getElementById("checkout-layout").hidden = false;
  document.getElementById("checkout-content").hidden = false;
  checkoutForm.hidden = false;
  document.getElementById("order-success").hidden = true;
  document.getElementById("payment-message").textContent = "";
  document.getElementById("checkout-title").innerHTML = 'Your Hickey is <em>almost home.</em>';
  document.getElementById("checkout-intro").textContent = "Where should we send your inside joke?";
  checkoutLayer.classList.add("is-open");
  checkoutLayer.setAttribute("aria-hidden", "false");
  scrim.classList.add("is-visible");
  document.body.classList.add("modal-open");
  setTimeout(() => document.querySelector('input[name="address"]').focus(), 120);
}

function closeCheckout() {
  checkoutLayer.classList.remove("is-open");
  checkoutLayer.setAttribute("aria-hidden", "true");
  scrim.classList.remove("is-visible");
  document.body.classList.remove("modal-open");
}

function showSuccess(orderNumber) {
  document.getElementById("checkout-layout").hidden = true;
  document.getElementById("order-success").hidden = false;
  document.getElementById("success-message").textContent = "Payment confirmed for order " + orderNumber + ". We’ll be in touch when your Hickey is getting ready to ship.";
  basket = {};
  saveBasket();
}

function addToBasket(id) {
  if (!PRODUCTS[id] || PRODUCTS[id].soldOut) return;
  if (!window.HickeyAuth?.user) {
    window.HickeyAuth?.request({ type: "add", id });
    return;
  }
  basket[id] = Math.min(99, (basket[id] || 0) + 1);
  saveBasket();
  const button = document.querySelector('[data-add="' + id + '"]');
  if (button) {
    button.classList.add("added");
    setTimeout(() => button.classList.remove("added"), 550);
  }
  showToast(PRODUCTS[id].name + " added to your basket.");
}

function changeQuantity(id, difference) {
  if (!basket[id]) return;
  const next = basket[id] + difference;
  if (next <= 0) delete basket[id];
  else basket[id] = Math.min(99, next);
  saveBasket();
}

function renderPreviewGallery(product, altText) {
  const track = document.getElementById("preview-track");
  const dots = document.getElementById("preview-dots");
  const prev = document.getElementById("preview-prev");
  const next = document.getElementById("preview-next");
  if (!track) return;
  previewGallery = galleryEntriesFor(product);
  previewGalleryIndex = 0;
  track.innerHTML = previewGallery.map((entry, index) => {
    const hidden = index === 0 ? "false" : "true";
    const label = entry.label ? '<figcaption class="preview-slide-label">' + escapeHtml(entry.label) + '</figcaption>' : "";
    if (entry.html) {
      return '<figure class="preview-slide preview-mockup-slide" aria-hidden="' + hidden + '">' + entry.html + label + '</figure>';
    }
    return '<figure class="preview-slide" aria-hidden="' + hidden + '">' +
      '<img src="' + escapeHtml(entry.src || "") + '" alt="' + escapeHtml(altText + (entry.label ? " — " + entry.label : "")) + '" draggable="false" ' + (index === 0 ? 'decoding="async"' : 'loading="lazy" decoding="async"') + '>' + label +
      '</figure>';
  }).join("");
  const multiple = previewGallery.length > 1;
  if (prev) prev.hidden = !multiple;
  if (next) next.hidden = !multiple;
  if (dots) {
    dots.hidden = !multiple;
    dots.innerHTML = multiple ? previewGallery.map((entry, index) =>
      '<button type="button" class="preview-dot' + (index === 0 ? " is-active" : "") + '" data-gallery-index="' + index + '" aria-label="Show ' + escapeHtml(entry.label || ("photo " + (index + 1))) + '"' + (index === 0 ? ' aria-current="true"' : "") + '></button>'
    ).join("") : "";
  }
  setPreviewSlide(0, false);
}

function setPreviewSlide(index, animate = true) {
  const track = document.getElementById("preview-track");
  if (!track || !previewGallery.length) return;
  const nextIndex = ((index % previewGallery.length) + previewGallery.length) % previewGallery.length;
  previewGalleryIndex = nextIndex;
  track.style.transition = animate ? "transform .45s cubic-bezier(.2,.8,.2,1)" : "none";
  track.style.transform = "translateX(-" + (nextIndex * 100) + "%)";
  Array.from(track.children).forEach((slide, slideIndex) => {
    slide.setAttribute("aria-hidden", slideIndex === nextIndex ? "false" : "true");
  });
  document.querySelectorAll("#preview-dots .preview-dot").forEach((dot, dotIndex) => {
    dot.classList.toggle("is-active", dotIndex === nextIndex);
    if (dotIndex === nextIndex) dot.setAttribute("aria-current", "true");
    else dot.removeAttribute("aria-current");
  });
  [nextIndex + 1, nextIndex - 1].forEach((neighbor) => {
    const entry = previewGallery[(neighbor + previewGallery.length) % previewGallery.length];
    if (entry && entry.src) {
      const image = new Image();
      image.src = entry.src;
    }
  });
}

function openProductPreview(card) {
  const id = card.dataset.productId;
  const product = PRODUCTS[id];
  if (!product || product.soldOut) return;
  previewProductId = id;
  previewReturnFocus = card;
  const isSticker = product.category === "sticker";
  const isPack = product.category === "sticker-pack";
  const packDesignCount = Number(product.designCount) || (Array.isArray(product.stickerIds) && product.stickerIds.length ? product.stickerIds.length : 5);
  const image = card.querySelector(".product-photo img");
  renderPreviewGallery(product, image?.alt || product.name);
  const cardSlideIndex = Number(card.querySelector("[data-card-carousel]")?.dataset.slideIndex || 0);
  if (cardSlideIndex > 0) setPreviewSlide(cardSlideIndex, false);
  const eyebrowEl = document.getElementById("preview-eyebrow");
  if (eyebrowEl) {
    eyebrowEl.textContent = isSticker
      ? ("DIE-CUT VINYL · " + (product.pack || "STICKER").toUpperCase())
      : (isPack ? "PRE-MADE PACK · " + packDesignCount + " DESIGNS" : "A LITTLE CAMPUS LEGEND");
  }
  document.getElementById("preview-title").textContent = (isSticker || isPack) ? (product.title || product.name) : product.name;
  document.getElementById("preview-description").textContent = product.description || card.querySelector(".product-info p")?.textContent || "";
  const sizeEl = document.getElementById("preview-spec-size");
  const matEl = document.getElementById("preview-spec-material");
  const noteEl = document.getElementById("preview-note");
  const fineprintEl = document.getElementById("preview-fineprint");
  const isItIzzSticker = isSticker && (
    product.id === "stk-featured-it-izz-what-it-izz" ||
    String(product.title || "").trim().toLowerCase() === "it izz what it izz"
  );
  if (sizeEl) {
    sizeEl.textContent = isSticker
      ? (isItIzzSticker ? "Approx. 3 × 1 in" : "Approx. 2 × 2 in")
      : (isPack ? packDesignCount + " die-cut stickers" : "2.25cm radius");
  }
  if (matEl) matEl.textContent = isSticker ? (product.badge === "Holo" ? "Holographic Vinyl" : "Waterproof Matte Vinyl") : (isPack ? "Waterproof Matte Vinyl" : "Acrylic");
  if (noteEl) {
    noteEl.hidden = isSticker;
    noteEl.textContent = isSticker
      ? ""
      : (isPack ? packDesignCount + " different designs, bundled together and ready to peel-and-stick." : "A small keepsake for your keys, bag, or favourite person.");
  }
  if (fineprintEl) {
    fineprintEl.hidden = !(isSticker || isPack);
    fineprintEl.textContent = isSticker
      ? (isItIzzSticker
          ? "This sticker is approximately 3 × 1 in. Images are for representation only. The actual product may vary slightly."
          : "Stickers are approximately 2 × 2 in. Images are for representation only. The actual product may vary slightly.")
      : "Images are for representation only. The actual product may vary slightly.";
  }
  const previewUnit = isSticker ? stickerUnitPrice(Math.max(1, singleStickerCount())) : product.price;
  document.getElementById("preview-price").textContent = rupees.format(previewUnit);
  renderPreviewQuantity();
  productPreviewLayer.classList.add("is-open");
  productPreviewLayer.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  document.getElementById("close-product-preview").focus();
}

function renderPreviewQuantity() {
  if (!previewProductId) return;
  const quantity = basket[previewProductId] || 0;
  const product = PRODUCTS[previewProductId];
  const addButton = document.getElementById("preview-add");
  const quantityControl = document.getElementById("preview-quantity");
  addButton.hidden = quantity > 0;
  quantityControl.hidden = quantity === 0;
  document.getElementById("preview-quantity-count").textContent = String(quantity);
  document.getElementById("preview-minus").setAttribute("aria-label", "Remove one " + product.name);
  document.getElementById("preview-plus").setAttribute("aria-label", "Add one " + product.name);
  const priceEl = document.getElementById("preview-price");
  if (priceEl) {
    const unit = isSingleSticker(product) ? stickerUnitPrice(Math.max(1, singleStickerCount())) : product.price;
    priceEl.textContent = rupees.format(unit) + (isSingleSticker(product) ? " each" : "");
  }
}

function closeProductPreview() {
  productPreviewLayer.classList.remove("is-open");
  productPreviewLayer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  if (previewReturnFocus?.isConnected) previewReturnFocus.focus();
}

function setBusy(isBusy) {
  const button = document.getElementById("submit-order");
  button.disabled = isBusy;
  if (isBusy) button.textContent = "Connecting to Razorpay…";
  else updateCheckoutSummary();
}

let razorpayLoadPromise = null;
function ensureRazorpayLoaded() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayLoadPromise) {
    razorpayLoadPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => { razorpayLoadPromise = null; reject(new Error("Razorpay Checkout did not load. Check your connection and try again.")); };
      document.head.appendChild(script);
    });
  }
  return razorpayLoadPromise;
}

async function startRazorpayCheckout(formData) {
  const message = document.getElementById("payment-message");
  message.textContent = "";
  setBusy(true);
  const customerName = formData.customerName || window.HickeyAuth?.user?.name || "";
  const customerEmail = formData.email || window.HickeyAuth?.user?.email || "";
  try {
    const orderResponse = await fetch("/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: Object.entries(basket).map(([id, quantity]) => ({ id, quantity })),
        customerName,
        address: formData.address,
        phone: formData.phone,
        artworkMessageId: pendingCustomArtworkMessageId
      })
    });
    const orderData = await orderResponse.json().catch(() => null);
    if (!orderResponse.ok) {
      throw new Error(orderData?.error || "We couldn't create your payment order. Please try again.");
    }
    await ensureRazorpayLoaded();
    if (!window.Razorpay) {
      throw new Error("Razorpay Checkout did not load. Check your connection and try again.");
    }

    let paymentSubmitted = false;
    const contactDigits = String(formData.phone || window.HickeyAuth?.user?.phone || "").replace(/\D/g, "");
    const contact = String(formData.phone || window.HickeyAuth?.user?.phone || "").trim().startsWith("+") ? "+" + contactDigits : (contactDigits ? "+91" + contactDigits : "");
    const checkout = new window.Razorpay({
      key: orderData.key_id,
      amount: orderData.amount,
      currency: orderData.currency,
      name: "Hickey",
      description: "Hickey order " + orderData.receipt,
      order_id: orderData.order_id,
      prefill: { name: customerName, email: customerEmail, contact },
      readonly: { name: Boolean(customerName), email: Boolean(customerEmail), contact: Boolean(contact) },
      notes: { order_ref: orderData.receipt },
      theme: { color: "#ef234c" },
      modal: {
        ondismiss: () => {
          if (!paymentSubmitted) {
            message.textContent = "Checkout closed. Your order is still pending, and no payment confirmation was received.";
            setBusy(false);
          }
        }
      },
      handler: async (paymentDetails) => {
        paymentSubmitted = true;
        try {
          const verificationResponse = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentDetails)
          });
          const verification = await verificationResponse.json().catch(() => null);
          if (!verificationResponse.ok || verification?.verified !== true) {
            throw new Error(verification?.error || "Razorpay has not confirmed this payment yet.");
          }
          showSuccess(verification.orderRef);
          showToast("Payment confirmed. Your order is on its way.");
        } catch (error) {
          message.textContent = "Payment was submitted, but we couldn't confirm it yet. Please don't pay again. Contact Hickey with order " + orderData.receipt + ". " + error.message;
          setBusy(false);
        }
      }
    });

    checkout.on("payment.failed", (event) => {
      const description = event?.error?.description;
      message.textContent = description || "Razorpay couldn't complete that payment. You can retry in the checkout window.";
      showToast("Payment didn't go through. You can try again.");
    });
    checkout.open();
  } catch (error) {
    message.textContent = error instanceof Error ? error.message : "We couldn't start secure checkout. Please try again.";
    setBusy(false);
  }
}

function bindProductGridEvents(gridElement) {
  if (!gridElement) return;
  gridElement.addEventListener("click", (event) => {
    const stickerTrigger = event.target.closest("[data-sticker-add-trigger]");
    if (stickerTrigger) {
      event.preventDefault();
      event.stopPropagation();
      addToBasket(stickerTrigger.dataset.stickerAddTrigger);
      return;
    }
    const quantityButton = event.target.closest("[data-product-action]");
    if (quantityButton) {
      event.preventDefault();
      event.stopPropagation();
      const id = quantityButton.closest(".product-card")?.dataset.productId;
      if (id) {
        if (quantityButton.dataset.productAction === "increase") addToBasket(id);
        else changeQuantity(id, -1);
      }
      return;
    }
    const cardPrev = event.target.closest("[data-card-prev]");
    if (cardPrev) {
      event.preventDefault();
      event.stopPropagation();
      const carousel = cardPrev.closest("[data-card-carousel]");
      if (carousel) setCardSlide(carousel, Number(carousel.dataset.slideIndex || 0) - 1, true);
      return;
    }
    const cardNext = event.target.closest("[data-card-next]");
    if (cardNext) {
      event.preventDefault();
      event.stopPropagation();
      const carousel = cardNext.closest("[data-card-carousel]");
      if (carousel) setCardSlide(carousel, Number(carousel.dataset.slideIndex || 0) + 1, true);
      return;
    }
    const cardDot = event.target.closest("[data-card-dot]");
    if (cardDot) {
      event.preventDefault();
      event.stopPropagation();
      const carousel = cardDot.closest("[data-card-carousel]");
      if (carousel) setCardSlide(carousel, Number(cardDot.dataset.cardDot || 0), true);
      return;
    }
    const button = event.target.closest("[data-add]");
    if (button) {
      event.stopPropagation();
      addToBasket(button.dataset.add);
      return;
    }
    const card = event.target.closest(".product-card");
    if (card) {
      if (card.dataset.justSwiped === "1") return;
      openProductPreview(card);
    }
  });

  // Touch swipe support on multi-photo cards (mobile)
  let swipeState = null;
  gridElement.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    if (event.target.closest("button")) return;
    const carousel = event.target.closest("[data-card-carousel]");
    if (!carousel || Number(carousel.dataset.slideCount || 0) <= 1) return;
    const touch = event.touches[0];
    swipeState = {
      carousel,
      card: carousel.closest(".product-card"),
      track: carousel.querySelector(".card-carousel-track"),
      startX: touch.clientX,
      startY: touch.clientY,
      index: Number(carousel.dataset.slideIndex || 0),
      count: Number(carousel.dataset.slideCount || 1),
      dx: 0,
      locked: null
    };
  }, { passive: true });

  gridElement.addEventListener("touchmove", (event) => {
    if (!swipeState || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - swipeState.startX;
    const dy = touch.clientY - swipeState.startY;
    if (swipeState.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      swipeState.locked = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
    }
    if (swipeState.locked !== "x") return;
    event.preventDefault();
    swipeState.dx = dx;
    if (swipeState.track) {
      swipeState.track.style.transition = "none";
      swipeState.track.style.transform = "translate3d(calc(-" + (swipeState.index * 100) + "% + " + dx + "px), 0, 0)";
    }
  }, { passive: false });

  function finishCardSwipe() {
    if (!swipeState) return;
    const { carousel, card, index, dx, locked } = swipeState;
    swipeState = null;
    if (locked !== "x") return;
    const threshold = 34;
    if (dx <= -threshold) setCardSlide(carousel, index + 1, true);
    else if (dx >= threshold) setCardSlide(carousel, index - 1, true);
    else setCardSlide(carousel, index, true);
    if (card) {
      card.dataset.justSwiped = "1";
      setTimeout(() => { delete card.dataset.justSwiped; }, 350);
    }
  }
  gridElement.addEventListener("touchend", finishCardSwipe, { passive: true });
  gridElement.addEventListener("touchcancel", finishCardSwipe, { passive: true });

  gridElement.addEventListener("keydown", (event) => {
    const card = event.target.closest(".product-card");
    if (!card || event.target !== card || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    openProductPreview(card);
  });
}

bindProductGridEvents(document.getElementById("product-grid"));
bindProductGridEvents(document.getElementById("sticker-showcase"));

// --- Cursor-reactive tilt for sticker cards ---
(function enableStickerTilt() {
  const showcase = document.getElementById("sticker-showcase");
  if (!showcase) return;
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let tiltCard = null;
  const clearCard = (node) => {
    if (!node) return;
    node.style.removeProperty("--tilt-x");
    node.style.removeProperty("--tilt-y");
  };
  const reset = () => {
    clearCard(tiltCard);
    tiltCard = null;
  };
  showcase.addEventListener("pointermove", (event) => {
    const next = event.target.closest ? event.target.closest(".sticker-card") : null;
    if (!next) { reset(); return; }
    if (next !== tiltCard) { clearCard(tiltCard); tiltCard = next; }
    const rect = next.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - 0.5) * 2));
    const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - 0.5) * 2));
    next.style.setProperty("--tilt-x", x.toFixed(3));
    next.style.setProperty("--tilt-y", y.toFixed(3));
  }, { passive: true });
  showcase.addEventListener("pointerleave", reset);
  window.addEventListener("pointercancel", reset, { passive: true });
})();

// --- Collection Switcher & 60-Sticker Categorized Showcase (Randomized + High-FPS Motion) ---
const STICKER_PACK_META = {
  "Campus & Hostel": { subtitle: "Attendance math, dorm life, and 2 AM Maggi runs.", accent: "#45baf0" },
  "Internet & Slang": { subtitle: "Chronically online phrases made peel-and-stick.", accent: "#ed2442" },
  "Caffeine & Survival": { subtitle: "Diet Coke, cutting chai, and zero-sleep energy.", accent: "#f59e0b" },
  "Cats & Chaos": { subtitle: "Orange braincell lore and campus feline royalty.", accent: "#a855f7" },
  "Aesthetic & Badges": { subtitle: "Signature Hickey seals and clean vinyl stamps.", accent: "#10b981" }
};

// Hand-drawn graffiti/doodle wallpaper for the blank card field behind the
// pack copy. One palette of ink strokes, a different cast per pack.
const PACK_DOODLE_SETS = {
  default: ["star", "spray", "burst2", "scribbleBig", "wavy", "dots", "spark", "bolt", "halo", "zap"],
  Anime: ["star", "spark", "bolt", "speed", "spray", "burst2", "dots", "face", "zap", "halo"],
  Brands: ["tag", "spray", "arrow", "burst2", "dots", "star", "scribbleBig", "halo", "bolt", "atom", "eye", "spray"],
  Cartoons: ["face", "spray", "star", "scribbleBig", "dots", "spark", "burst2", "arrow", "zap", "wavy", "pawprint", "cup"],
  Characters: ["crownz", "bowtie", "masks", "bubble", "star", "spark", "heart", "spray", "dots", "arrow", "scribbleBig", "pill"],
  Featured: ["burst2", "star", "spark", "halo", "arrow", "zap", "dots", "spray", "scribbleBig", "rocket", "planet", "pomo"],
  "Girlie Pop": ["heart", "bow", "spark", "spray", "star", "wavy", "dots", "burst2", "arrow", "discoball", "wing", "crownz"],
  Music: ["note", "vinyl", "bolt", "spray", "wavy", "dots", "spark", "burst2", "scribbleBig", "star", "guitar", "discoball"],
  Superheroes: ["bolt", "burst2", "arrow", "star", "spray", "halo", "dots", "zap", "scribbleBig", "web", "shield", "planet"],
  "TV Shows/Movies": ["television", "clapper", "bolt", "spark", "dots", "scribbleBig", "star", "wavy", "burst2", "spray", "helmet", "ticket"]
};

function packDoodleShapes(pack, accent) {
  const set = PACK_DOODLE_SETS[pack] || PACK_DOODLE_SETS.default;
  const S = {
    star: '<path d="M20 6l4.6 10.6L36 18.2l-8.4 7.7L30 37l-10-6-10 6 2.4-11.1L4 18.2l11.4-1.6z" fill="currentColor"/>',
    spark: '<path d="M18 4c1.5 7.5 4.5 10.5 12 12-7.5 1.5-10.5 4.5-12 12-1.5-7.5-4.5-10.5-12-12 7.5-1.5 10.5-4.5 12-12z" fill="currentColor"/>',
    squiggle: '<path d="M3 20c4-8 8 8 12 0s8 8 12 0 6 4 8 2" fill="none"/>',
    arrow: '<path d="M4 26C12 12 22 6 34 6M34 6l-9-1M34 6l-1 9" fill="none"/>',
    bolt: '<path d="M22 3L8 21h9l-3 14 16-19h-9z" fill="currentColor"/>',
    dots: '<path d="M6 8h3M15 8h3M24 8h3M6 17h3M15 17h3M24 17h3M6 26h3M15 26h3M24 26h3" fill="none" stroke-width="4" stroke-linecap="round"/>',
    halo: '<ellipse cx="19" cy="17" rx="15" ry="9" fill="none" transform="rotate(-16 19 17)"/>',
    speed: '<path d="M4 10h24M2 19h20M6 28h22" fill="none" stroke-linecap="round"/>',
    tag: '<path d="M5 17L17 5h11v11L16 28zM22 11h3.5" fill="none" stroke-linejoin="round"/><circle cx="21" cy="10" r="2.4"/>',
    face: '<circle cx="18" cy="17" r="13" fill="none"/><path d="M12 14h.1M24 14h.1M11 21c4 5 11 5 15 0" fill="none" stroke-width="3.4" stroke-linecap="round"/>',
    crown: '<path d="M4 26L7 8l7 7 4-11 4 11 7-7 3 18z" fill="currentColor" stroke-linejoin="round"/>',
    bubble: '<path d="M4 8h24v14H16l-7 6v-6H4z" fill="none" stroke-linejoin="round"/><path d="M10 15h12" fill="none" stroke-linecap="round"/>',
    burst: '<path d="M18 2l3.4 7.4L29 5.6l-2.4 8 8-1-6 5.8 6 5.8-8-1 2.4 8-7.6-3.8L18 34l-3.4-7.4L7 30.4l2.4-8-8 1 6-5.8-6-5.8 8 1L5 5.6l7.6 3.8z" fill="currentColor" stroke-linejoin="round"/>',
    heart: '<path d="M18 31C6 23 3 17 3 12A7.5 7.5 0 0118 8a7.5 7.5 0 0115 4c0 5-3 11-15 19z" fill="currentColor"/>',
    bow: '<path d="M18 17c-4-7-13-9-13-2s9 7 13 2zm0 0c4-7 13-9 13-2s-9 7-13 2z" fill="none"/><circle cx="18" cy="17" r="3.4"/>',
    note: '<path d="M14 27V6l14-3v20" fill="none" stroke-linejoin="round"/><ellipse cx="10" cy="27" rx="5" ry="4.2"/><ellipse cx="24" cy="24" rx="5" ry="4.2"/>',
    vinyl: '<circle cx="18" cy="17" r="14" fill="none"/><circle cx="18" cy="17" r="8" fill="none"/><circle cx="18" cy="17" r="2.6"/>',
    play: '<path d="M6 4h26v24H6z" fill="none" stroke-linejoin="round"/><path d="M15 10l9 6-9 6z"/>',
    screen: '<path d="M3 6h30v18H3z" fill="none" stroke-linejoin="round"/><path d="M12 30h12M18 24v6" fill="none" stroke-linecap="round"/>',
    paw: '<ellipse cx="18" cy="23" rx="8" ry="6.4" fill="currentColor"/><ellipse cx="7" cy="14" rx="3.6" ry="4.6"/><ellipse cx="15" cy="9" rx="3.6" ry="4.8"/><ellipse cx="23" cy="9" rx="3.6" ry="4.8"/><ellipse cx="29" cy="15" rx="3.6" ry="4.6"/>',
    mug: '<path d="M6 10h18v13a6 6 0 01-6 6h-6a6 6 0 01-6-6z" fill="none" stroke-linejoin="round"/><path d="M24 13h4a4 4 0 010 8h-4M11 4c-2 2 2 3 0 5M18 4c-2 2 2 3 0 5" fill="none" stroke-linecap="round"/>',
    zzz: '<path d="M5 8h9l-9 10h9M19 4h8l-8 9h8M25 17h7l-7 8h7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>',
    atom: '<circle cx="18" cy="18" r="3.2" fill="currentColor"/><ellipse cx="18" cy="18" rx="14" ry="5.4" fill="none"/><ellipse cx="18" cy="18" rx="14" ry="5.4" fill="none" transform="rotate(60 18 18)"/><ellipse cx="18" cy="18" rx="14" ry="5.4" fill="none" transform="rotate(120 18 18)"/>',
    eye: '<path d="M3 18C9 8 27 8 33 18 27 28 9 28 3 18z" fill="none"/><circle cx="18" cy="18" r="5" fill="currentColor"/><path d="M6 4l3 4M16 2l2 5M27 4l-3 4" fill="none" stroke-linecap="round"/>',
    cup: '<path d="M18 3c-4 0-7 3-7 7 0 1 .2 2 .4 3H4l14 20 14-20H24.6c.2-1 .4-2 .4-3 0-4-3-7-7-7z" fill="currentColor"/>',
    shield: '<path d="M18 3l11 4v8c0 9-5 15-11 18C12 30 7 24 7 15V7z" fill="currentColor"/>',
    planet: '<circle cx="18" cy="18" r="9" fill="currentColor"/><ellipse cx="18" cy="21" rx="16" ry="4.4" fill="none" transform="rotate(-14 18 21)"/>',
    pomo: '<circle cx="18" cy="18" r="13" fill="currentColor"/><path d="M14 12c4 5 8 5 12 0" fill="none" stroke="#fffdf3" stroke-width="3" stroke-linecap="round"/>',
    ticket: '<path d="M4 9h28v6a4 4 0 000 8H4z" fill="currentColor"/>',
    clapper: '<rect x="4" y="12" width="28" height="18" fill="currentColor"/><path d="M3 4h30l-1 7H4z" fill="currentColor" transform="rotate(-3 18 8)"/><path d="M9 5l2 6M17 5l2 6M25 5l2 6" stroke="#fffdf3" stroke-width="2.4" fill="none"/>',
    bowtie: '<path d="M18 18L3 9v18zM18 18l15-9v18z" fill="currentColor"/><rect x="15" y="14" width="6" height="8" fill="currentColor"/>',
    wing: '<path d="M3 24C10 8 24 4 33 6c-2 7-7 12-14 13 4 1 8 0 11-2-3 6-10 11-17 11-4 0-8-2-10-4z" fill="currentColor"/>',
    speech: '<path d="M5 4h26v18H18l-7 8v-8H5z" fill="currentColor"/><path d="M10 11h16M10 16h11" stroke="#fffdf3" stroke-width="2.6" stroke-linecap="round"/>',
    pill: '<rect x="5" y="12" width="26" height="12" rx="6" fill="currentColor" transform="rotate(-35 18 18)"/><path d="M18 6v24" stroke="#fffdf3" stroke-width="2.4" transform="rotate(-35 18 18)"/>',
    pawprint: '<ellipse cx="18" cy="24" rx="8" ry="6" fill="currentColor"/><ellipse cx="6" cy="14" rx="3.4" ry="4.4" fill="currentColor"/><ellipse cx="13" cy="8" rx="3.4" ry="4.6" fill="currentColor"/><ellipse cx="21" cy="8" rx="3.4" ry="4.6" fill="currentColor"/><ellipse cx="29" cy="14" rx="3.4" ry="4.4" fill="currentColor"/>',
    discoball: '<circle cx="18" cy="16" r="11" fill="currentColor"/><path d="M18 5V2M12 2h12" fill="none" stroke-linecap="round"/><path d="M8 12h20M10 19h16M14 7c2 3 6 3 8 0M14 25c2-3 6-3 8 0" stroke="#fffdf3" stroke-width="1.8" fill="none"/>',
    guitar: '<path d="M26 3l7 7-7 12a8 8 0 11-9-9l7-7 2-3z" fill="currentColor"/><circle cx="13" cy="23" r="4" fill="#fffdf3"/>',
    web: '<path d="M18 3v30M3 18h30M18 18L6 6M18 18l12-12M18 18l-12 12M18 18l12 12" fill="none"/><path d="M8 7c4 3 16 3 20 0M7 16c3 5 19 5 22 0" fill="none"/>',
    masks: '<path d="M10 6h16v11c0 5-3 9-8 13-5-4-8-8-8-13z" fill="currentColor"/><circle cx="14" cy="16" r="1.8" fill="#fffdf3"/><circle cx="22" cy="16" r="1.8" fill="#fffdf3"/><path d="M13 25c3-2 7-2 10 0" stroke="#fffdf3" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
    television: '<rect x="4" y="7" width="28" height="20" rx="3" fill="currentColor"/><path d="M22 12l-8 5 8 5z" fill="#fffdf3"/><path d="M13 3l5 4 5-4M12 32h12" fill="none" stroke-linecap="round"/>',
    rocket: '<path d="M22 3c5 3 7 9 6 16l-8 8-5-4 3-4-4-4 5-7c1-2 2-4 3-5z" fill="currentColor"/><circle cx="21" cy="13" r="2.6" fill="#fffdf3"/><path d="M9 26c2 2 4 3 6 3-1 2-2 4-4 5-2-1-3-5-2-8z" fill="currentColor"/>',
    crownz: '<path d="M4 28L7 8l7 7 4-11 4 11 7-7 3 20z" fill="currentColor"/><circle cx="7" cy="8" r="2.4" fill="currentColor"/><circle cx="18" cy="3" r="2.4" fill="currentColor"/><circle cx="29" cy="8" r="2.4" fill="currentColor"/>',
    hash: '<path d="M13 4l-4 26M25 4l-4 26M4 12h28M3 22h28" fill="none" stroke-linecap="round"/>',
    spray: '<ellipse cx="18" cy="18" rx="14" ry="12.5" fill="currentColor"/>',
    burst2: '<path d="M20 6l4.6 10.6L36 18.2l-8.4 7.7L30 37l-10-6-10 6 2.4-11.1L4 18.2l11.4-1.6z" fill="currentColor"/>',
    scribbleBig: '<path d="M2 22c6-10 12-14 18-8s14 10 20 0" fill="none" stroke-width="2.8"/>',
    wavy: '<path d="M2 16c4-9 8-9 12 0s8 9 12 0 8-7 10-3 2 6 4 0" fill="none" stroke-width="2.6"/>',
    zap: '<path d="M22 2 8 20h9l-2 14 14-18h-9z" fill="currentColor"/>'
  };
  const count = 26;
  const parts = [];
  // Deterministic pseudo-random layout so every card feels hand-placed but stable.
  let seed = 0;
  for (let i = 0; i < pack.length; i += 1) seed = (seed * 31 + pack.charCodeAt(i)) >>> 0;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i += 1) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    // Percentage anchors keep the wallpaper aligned at any card size; the SVG
    // itself stays at a fixed pixel size so strokes never distort.
    const x = 3 + col * 16.5 + rnd() * 7;
    const y = 4 + row * 33 + rnd() * 14;
    const rot = Math.round(rnd() * 70 - 35);
    // Every fifth mark becomes a big hero scribble so the field reads as
    // graffiti rather than a uniform icon grid.
    const size = i % 5 === 0 ? Math.round(74 + rnd() * 40) : Math.round(34 + rnd() * 28);
    const kind = set[Math.floor(rnd() * set.length)];
    const shape = S[kind] || S.star;
    const tone = i % 5 === 0 ? "doodle-pop" : (i % 3 === 0 ? "doodle-ghost" : "doodle-ink");
    parts.push(
      '<svg class="pack-doodle ' + tone + '" viewBox="0 0 36 36" aria-hidden="true" focusable="false" ' +
      'style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%;width:' + size + 'px;height:' + size + 'px;' +
      '--dr:' + rot + 'deg;animation-delay:' + (i * 0.37).toFixed(2) + 's">' +
      '<g fill="none" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">' +
      shape + '</g></svg>'
    );
  }
  // Loud themed anchors: side panels + glyphs riding over the spray title.
  const sideHero = ["burst2", "spray", "star", "scribbleBig", "wavy", "zap"][packsSeedFor(pack)];
  const titleHero = (PACK_DOODLE_SETS[pack] || PACK_DOODLE_SETS.default)[0];
  parts.push(
    '<svg class="pack-doodle doodle-pop" viewBox="0 0 36 36" aria-hidden="true" focusable="false" ' +
    'style="left:1%;top:34%;width:110px;height:110px;--dr:-16deg;animation-delay:1.1s">' +
    '<g fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">' + S[sideHero] + '</g></svg>'
  );
  parts.push(
    '<svg class="pack-doodle doodle-ink" viewBox="0 0 36 36" aria-hidden="true" focusable="false" ' +
    'style="left:91%;top:26%;width:98px;height:98px;--dr:12deg;animation-delay:2.2s">' +
    '<g fill="none" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">' + S[sideHero] + '</g></svg>'
  );
  // Themed glyphs riding on/around the spray title so type and iconography merge.
  const titleSpots = [[14, 10], [40, 24], [66, 8]];
  titleSpots.forEach((spot, ti) => {
    parts.push(
      '<svg class="pack-doodle title-glyph" viewBox="0 0 36 36" aria-hidden="true" focusable="false" ' +
      'style="left:' + spot[0] + '%;top:' + spot[1] + '%;width:' + (58 + ti * 8) + 'px;height:' + (58 + ti * 8) + 'px;--dr:' + (-8 + ti * 7) + 'deg;animation-delay:' + (0.5 + ti * 0.7).toFixed(1) + 's">' +
      '<g fill="none" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">' + S[titleHero] + '</g></svg>'
    );
  });
  return '<span class="pack-card-doodle" style="--doodle-accent:' + accent + '" aria-hidden="true">' + parts.join("") + '</span>';
}

function packsSeedFor(pack) {
  let seed = 7;
  for (let i = 0; i < pack.length; i += 1) seed = (seed * 31 + pack.charCodeAt(i)) >>> 0;
  return ["burst2", "spray", "star", "scribbleBig", "wavy", "zap"][seed % 6];
}

// Site-harmonious accent per real pack (navy/cream/yellow family, one loud note each).
const PACK_ACCENTS = {
  "All": "#ed2442",
  "Anime": "#45baf0", "Brands": "#f7c948", "Cartoons": "#ff7a59",
  "Characters": "#a855f7", "Featured": "#10b981", "Girlie Pop": "#ff5d8f",
  "Music": "#f59e0b", "Superheroes": "#ed2442", "TV Shows/Movies": "#7c5cff",
  "Pre-made Packs": "#3b82f6", "Packs": "#3b82f6"
};
const PACK_FALLBACK_ACCENTS = ["#3b82f6", "#ec4899", "#14b8a6", "#f97316", "#8b5cf6", "#06b6d4", "#ef4444"];
function getPackAccent(pack) {
  if (PACK_ACCENTS[pack]) return PACK_ACCENTS[pack];
  let hash = 0;
  const key = String(pack || "");
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return PACK_FALLBACK_ACCENTS[hash % PACK_FALLBACK_ACCENTS.length];
}
function getPackPillTextTone(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return "light";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.66 ? "dark" : "light";
}
// Cream paper tint per pack: a whisper of the accent, never a loud block.
const PACK_PAPERS = {
  "Anime": "#eaf6fe", "Brands": "#fff7e0", "Cartoons": "#ffefe9",
  "Characters": "#f5eefc", "Featured": "#e9faf2", "Girlie Pop": "#ffeef4",
  "Music": "#fff3da", "Superheroes": "#ffecec", "TV Shows/Movies": "#efecff", "Pre-made Packs": "#eaf1fe"
};

// Sticker-drop banner artwork: the reference banners themselves, cropped
// from the supplied art and normalised to the Cartoons banner size
// (1291x410) so every drop banner displays at exactly the same size.
const PACK_BANNER_IMG_VERSION = "ref10";
const PACK_BANNER_IMAGES = {
  "Featured": "assets/banners/featured.webp",
  "Anime": "assets/banners/anime.webp",
  "Brands": "assets/banners/brands.webp",
  "Cartoons": "assets/banners/cartoons.webp",
  "Characters": "assets/banners/characters.webp",
  "Superheroes": "assets/banners/superheroes.webp",
  "TV Shows/Movies": "assets/banners/tv-shows-movies.webp",
  "Music": "assets/banners/music.webp",
  "Girlie Pop": "assets/banners/girlie-pop.webp",
  "Pre-made Packs": "assets/banners/pre-made-packs.webp"
};

let activeCollection = "stickers";
let activeStickerPack = "All";
let shuffledPackOrder = [];
let shuffledByPack = new Map();
let stickerCategoryObserver = null;
let stickerRevealFrame = 0;
let stickerRevealHandler = null;

function shuffleArray(items) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randomizeStickerOrder() {
  const allItems = window.HickeyStickers?.items || [];
  const packs = (window.HickeyStickers?.packs || []).filter((p) => p !== "All" && p !== "Pre-made Packs");
  shuffledPackOrder = shuffleArray(packs);
  shuffledByPack = new Map();
  for (const pack of shuffledPackOrder) {
    const inPack = allItems.filter((item) => item.pack === pack);
    shuffledByPack.set(pack, shuffleArray(inPack));
  }
}

function positionPackIndicator(animate = true) {
  const wrap = document.getElementById("sticker-pack-filters");
  if (!wrap) return;
  wrap.style.setProperty("--active-pack-accent", getPackAccent(activeStickerPack));
  if (wrap.offsetParent === null) return;
  let indicator = wrap.querySelector(".pack-pill-indicator");
  const activeBtn = wrap.querySelector(".pack-pill.is-active");
  if (!activeBtn) return;
  if (!indicator) {
    indicator = document.createElement("span");
    indicator.className = "pack-pill-indicator";
    indicator.setAttribute("aria-hidden", "true");
    wrap.prepend(indicator);
  }
  if (!animate) indicator.style.transition = "none";
  const x = activeBtn.offsetLeft;
  const y = activeBtn.offsetTop;
  const w = activeBtn.offsetWidth;
  const h = activeBtn.offsetHeight;
  indicator.style.width = w + "px";
  indicator.style.height = h + "px";
  indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  if (!animate) {
    indicator.offsetHeight;
    indicator.style.transition = "";
  }
}

function getOrderedFilterPacks() {
  return ["All", ...shuffledPackOrder.filter((pack) => pack !== "Pre-made Packs")];
}

function setActiveCollection(nextCollection, options = {}) {
  const valid = ["keychains", "stickers", "all"];
  const previous = activeCollection;
  activeCollection = valid.includes(nextCollection) ? nextCollection : "stickers";
  const keychainsPanel = document.getElementById("panel-keychains");
  const stickersPanel = document.getElementById("panel-stickers");
  if (keychainsPanel) keychainsPanel.hidden = activeCollection === "stickers";
  if (stickersPanel) stickersPanel.hidden = activeCollection === "keychains";

  document.querySelectorAll("[data-collection-tab]").forEach((tab) => {
    const isActive = tab.dataset.collectionTab === activeCollection;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
  });

  if (activeCollection === "stickers" || activeCollection === "all") {
    if (previous !== activeCollection || !shuffledPackOrder.length) {
      randomizeStickerOrder();
      syncDynamicCatalogCounts();
renderStickerPackFilters();
    }
    renderStickers({ direction: "up" });
    positionPackIndicator(false);
  }
  if (typeof applyCommissionContext === "function") applyCommissionContext();
  if (typeof clearSearchView === "function") clearSearchView();
  if (options.scroll) {
    document.getElementById("treasury")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function renderStickerPackFilters() {
  const wrap = document.getElementById("sticker-pack-filters");
  const allItems = window.HickeyStickers?.items || [];
  const packs = getOrderedFilterPacks();
  if (!wrap || !packs.length) return;
  wrap.innerHTML = '<span class="pack-pill-indicator" aria-hidden="true"></span>' + packs.map((pack) => {
    const count = pack === "All" ? allItems.length : (shuffledByPack.get(pack)?.length || 0);
    const isActive = pack === activeStickerPack;
    const pillAccent = getPackAccent(pack);
    const pillTone = getPackPillTextTone(pillAccent);
    return '<button class="pack-pill' + (isActive ? ' is-active' : '') + '" type="button" role="tab" data-pack="' + pack + '" data-pill-tone="' + pillTone + '" style="--pill-accent:' + pillAccent + '" aria-selected="' + isActive + '">' + pack + ' <span>' + count + '</span></button>';
  }).join("") + '<button class="pack-pill" type="button" role="tab" data-pack="Custom Stickers" data-pill-tone="dark" style="--pill-accent:#7c3aed" aria-selected="false">Custom Stickers</button>';
  positionPackIndicator(false);
  renderStickyPackPills();
}

function renderStickerCardMarkup(item, index) {
  const badgeHtml = item.badge ? '<span class="badge sticker-badge">' + item.badge + '</span>' : "";
  const staggerIndex = Math.min(index, 14);
  const isPack = item.category === "sticker-pack";
  const packCount = Number(item.designCount) || (Array.isArray(item.stickerIds) && item.stickerIds.length ? item.stickerIds.length : 5);
  return '<article class="product-card sticker-card' + (isPack ? " sticker-pack-product" : "") + '" style="--card-i:' + staggerIndex + '" data-product-id="' + item.id + '" tabindex="0" role="button" aria-haspopup="dialog" aria-label="View ' + item.title + ' details">' +
    '<div class="product-photo sticker-stage">' + badgeHtml +
    '' + renderCardMediaMarkup(item, item.title + (isPack ? " sticker pack" : " die-cut vinyl sticker")) + '' +
    '<button class="add-button sticker-add-trigger" data-sticker-add-trigger="' + item.id + '" aria-label="Add ' + item.name + ' to your basket">+</button></div>' +
    '<div class="product-info sticker-info"><span class="sticker-pack-tag">' + item.pack + '</span><h3>' + item.title + '</h3><div class="product-price"><strong>' + rupees.format(item.price) + '</strong>' + (isPack ? '<span>· ' + packCount + ' stickers</span>' : '') + '</div></div>' +
    '</article>';
}

function observeStickerCategories(showcase) {
  if (stickerCategoryObserver) {
    stickerCategoryObserver.disconnect();
    stickerCategoryObserver = null;
  }
  if (stickerRevealHandler) {
    window.removeEventListener("scroll", stickerRevealHandler);
    stickerRevealHandler = null;
  }
  if (stickerRevealFrame) {
    cancelAnimationFrame(stickerRevealFrame);
    stickerRevealFrame = 0;
  }

  const groups = Array.from(showcase.querySelectorAll(".sticker-category-group"));
  if (!groups.length) return;

  const isShown = () => showcase.getClientRects().length > 0;
  const isOpen = (group) => group.classList.contains("is-revealed") || group.classList.contains("st-category-visible");

  // Fallback: if we can't observe, reveal everything immediately so cards never stay hidden.
  if (!("IntersectionObserver" in window)) {
    groups.forEach((group) => group.classList.add("is-revealed", "st-category-visible"));
    return;
  }

  // Immediate reveal for first group on page load (preserves original behavior)
  requestAnimationFrame(() => {
    requestAnimationFrame(() => groups[0]?.classList.add("is-revealed"));
  });

  // New observer for scroll-triggered entrance animations
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting && !isOpen(entry.target)) {
        // Add entrance animation class when section enters viewport
        entry.target.classList.add("st-category-visible");
        sectionObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: "0px 0px -80px 0px" });
  stickerCategoryObserver = sectionObserver;

  // Observe all groups for scroll animations
  groups.forEach((group, idx) => {
    if (idx === 0) return; // first group already revealed immediately
    sectionObserver.observe(group);
  });

  // Safety net for fast flings, anchor jumps and End/Home: an observer can
  // miss a section that crosses the viewport between frames, which would leave
  // its cards hidden. This cheap rAF-throttled check reveals anything already
  // at or above the same trigger line the observer uses.
  const revealPassed = () => {
    stickerRevealFrame = 0;
    if (!isShown()) return;
    const triggerLine = window.innerHeight - 80;
    groups.forEach((group) => {
      if (isOpen(group)) return;
      if (group.getBoundingClientRect().top < triggerLine) {
        group.classList.add("st-category-visible");
        sectionObserver.unobserve(group);
      }
    });
    if (groups.every(isOpen)) {
      window.removeEventListener("scroll", onStickerScroll);
      stickerRevealHandler = null;
    }
  };
  const onStickerScroll = () => {
    if (!stickerRevealFrame) stickerRevealFrame = requestAnimationFrame(revealPassed);
  };
  stickerRevealHandler = onStickerScroll;
  window.addEventListener("scroll", onStickerScroll, { passive: true });
  stickerRevealFrame = requestAnimationFrame(revealPassed);
}

let packCardsDesktop = !window.matchMedia("(max-width: 1100px)").matches;
function setPackOpen(group, open) {
  if (!group) return;
  const grid = group.querySelector("[data-lazy-grid]");
  if (open && grid && grid.dataset.built !== "1") buildLazyGrid(grid);
  group.classList.toggle("is-open", open);
  if (open) {
    group.classList.add("is-revealed", "st-category-visible");
  }
  const hit = group.querySelector("[data-expand-pack]");
  if (hit) hit.setAttribute("aria-expanded", String(open));
  const reveal = group.querySelector(".pack-card-reveal");
  if (reveal) {
    reveal.style.transition = "none";
    reveal.style.maxHeight = open ? reveal.scrollHeight + "px" : "0px";
    void reveal.offsetHeight;
    reveal.style.transition = "";
  }
}

function renderStickers(options = {}) {
  const showcase = document.getElementById("sticker-showcase");
  if (!showcase || !shuffledPackOrder.length) return;

  const direction = options.direction || "up";
  const packsToShow = activeStickerPack === "All" ? [...shuffledPackOrder] : [activeStickerPack];

  showcase.dataset.slideDir = direction;
  const showAsCards = activeStickerPack === "All";
  showcase.classList.toggle("is-pack-cards", showAsCards);
  showcase.innerHTML = packsToShow.map((pack, groupIndex) => {
    const items = shuffledByPack.get(pack) || [];
    const meta = { subtitle: "Die-cut waterproof vinyl drops.", accent: getPackAccent(pack), paper: PACK_PAPERS[pack] || "#fffdf3" };
    const bannerImage = PACK_BANNER_IMAGES[pack] || "";
    const bannerMarkup = bannerImage
      ? '<img class="pack-banner-img" src="' + bannerImage + '?v=' + (pack === "Superheroes" ? "ref13-original" : PACK_BANNER_IMG_VERSION) + '" alt="" width="3873" height="1050" loading="lazy" decoding="async" draggable="false">'
      : '<span class="pack-card-name" data-pack="' + escapeHtml(pack) + '">' + escapeHtml(pack) + '</span>';

    if (showAsCards) {
      return '<section class="sticker-category-group sticker-pack-card" style="--cat-accent:' + meta.accent + ';--cat-paper:' + meta.paper + '" data-category-group="' + pack + '">' +
        '<button class="pack-card-hit" type="button" data-expand-pack="' + escapeHtml(pack) + '" aria-expanded="false" aria-controls="pack-grid-' + groupIndex + '" aria-label="' + escapeHtml(pack) + ' sticker drop banner, ' + items.length + ' designs. Show stickers.">' +
          bannerMarkup +
        '</button>' +
        '<div class="pack-card-reveal" id="pack-grid-' + groupIndex + '">' +
          '<div class="pack-card-reveal-inner">' +
            '<div class="sticker-grid" data-lazy-grid="' + escapeHtml(pack) + '"></div>' +
          '</div>' +
        '</div>' +
      '</section>';
    }

    return '<section class="sticker-category-group" style="--cat-accent:' + meta.accent + '" data-category-group="' + pack + '">' +
      '<header class="sticker-cat-head sticker-banner-head">' +
        '<h4 class="sr-only">' + escapeHtml(pack) + ' sticker drop, ' + items.length + ' designs</h4>' +
        bannerMarkup +
      '</header>' +
      '<div class="sticker-grid">' + items.map((item, idx) => renderStickerCardMarkup(item, idx)).join("") + '</div>' +
    '</section>';
  }).join("");

  showcase.insertAdjacentHTML("beforeend",
    '<section class="sticker-category-group custom-stickers-group" id="custom-stickers" data-category-group="Custom Stickers">' +
      '<header class="sticker-cat-head sticker-banner-head">' +
        '<h4 class="sr-only">Custom stickers</h4>' +
        '<img class="pack-banner-img" src="assets/banners/custom-stickers.webp?v=' + PACK_BANNER_IMG_VERSION + '" alt="" width="3873" height="1050" loading="lazy" decoding="async" draggable="false">' +
      '</header>' +
      '<div class="custom-sticker-card-wrap">' +
        '<article class="product-card custom-sticker-card" data-custom-card tabindex="0" role="button" aria-haspopup="dialog" aria-label="Custom sticker — choose a size">' +
          '<div class="product-photo"><img src="assets/custom/question-sticker.webp" alt="Question mark custom sticker" loading="lazy" decoding="async"></div>' +
          '<div class="product-info"><span class="sticker-pack-tag">Custom Stickers</span><h3>Make your own sticker</h3><div class="product-price"><strong>from ₹19</strong><span>· pick a size</span></div></div>' +
        '</article>' +
      '</div>' +
    '</section>');

  if (showAsCards) {
    const startExpanded = !window.matchMedia("(max-width: 1100px)").matches;
    showcase.querySelectorAll(".sticker-pack-card").forEach((group) => {
      if (startExpanded) {
        group.classList.add("is-open", "is-revealed", "st-category-visible");
      } else {
        group.classList.remove("is-open", "is-revealed", "st-category-visible");
      }
      const hit = group.querySelector("[data-expand-pack]");
      if (hit) hit.setAttribute("aria-expanded", String(startExpanded));
      const reveal = group.querySelector(".pack-card-reveal");
      if (reveal) {
        reveal.style.transition = "none";
        reveal.style.maxHeight = startExpanded ? reveal.scrollHeight + "px" : "0px";
        void reveal.offsetHeight;
        reveal.style.transition = "";
      }
    });
  }

  renderProductControls();
  paintCardPanelsIn(showcase);
  observeStickerCategories(showcase);
  scheduleLazyStickerGrids(showcase);
}

let lazyGridObserver = null;
function buildLazyGrid(grid) {
  if (!grid || grid.dataset.built === "1") return;
  const pack = grid.dataset.lazyGrid;
  const items = shuffledByPack.get(pack) || [];
  grid.innerHTML = items.map((item, idx) => renderStickerCardMarkup(item, idx)).join("");
  grid.dataset.built = "1";
  renderProductControls();
  paintCardPanelsIn(grid);
  const group = grid.closest(".sticker-category-group");
  const reveal = group?.querySelector(".pack-card-reveal");
  if (group?.classList.contains("is-open") && reveal) {
    reveal.style.maxHeight = reveal.scrollHeight + "px";
  }
}
function scheduleLazyStickerGrids(scope) {
  const grids = [...scope.querySelectorAll("[data-lazy-grid]")].filter((grid) => grid.dataset.built !== "1");
  if (!grids.length) return;
  // First visible pack is built synchronously via the observer's initial callback; the rest wait until approached.
  if ("IntersectionObserver" in window) {
    lazyGridObserver?.disconnect();
    lazyGridObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          buildLazyGrid(entry.target);
          lazyGridObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "900px 0px" });
    grids.forEach((grid) => lazyGridObserver.observe(grid));
  } else {
    grids.forEach(buildLazyGrid);
  }
}

document.addEventListener("click", (event) => {
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor && !anchor.closest("[data-switch-collection]")) {
    const id = anchor.getAttribute("href").slice(1);
    const target = id ? document.getElementById(id) : null;
    if (target) {
      event.preventDefault();
      if (location.hash !== "#" + id) history.pushState(null, "", "#" + id);
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
  }
  const switcher = event.target.closest("[data-switch-collection]");
  if (switcher) {
    const next = switcher.dataset.switchCollection;
    if (switcher.tagName === "A") event.preventDefault();
    setActiveCollection(next, { scroll: true });
    return;
  }
  const expandPack = event.target.closest("[data-expand-pack]");
  if (expandPack) {
    const group = expandPack.closest(".sticker-category-group");
    if (group) setPackOpen(group, !group.classList.contains("is-open"));
    return;
  }
  const packBtn = event.target.closest("[data-pack]");
  if (packBtn) {
    const nextPack = packBtn.dataset.pack;
    if (nextPack === "Custom Stickers") {
      document.querySelector(".custom-stickers-group")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (nextPack === activeStickerPack) return;
    const ordered = getOrderedFilterPacks();
    const prevIdx = ordered.indexOf(activeStickerPack);
    const nextIdx = ordered.indexOf(nextPack);
    const direction = nextIdx > prevIdx ? "right" : "left";
    activeStickerPack = nextPack;

    document.querySelectorAll("#sticker-pack-filters .pack-pill").forEach((btn) => {
      const isAct = btn.dataset.pack === activeStickerPack;
      btn.classList.toggle("is-active", isAct);
      btn.setAttribute("aria-selected", String(isAct));
    });
    renderStickyPackPills();
    positionPackIndicator(false);
    renderStickers({ direction });
    document.querySelector("#sticker-showcase .sticker-category-group")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest("[data-show-stickers]")) return;
  activeStickerPack = "All";
  document.querySelectorAll("#sticker-pack-filters .pack-pill").forEach((btn) => {
    const isActive = btn.dataset.pack === "All";
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
  positionPackIndicator(false);
  renderStickers({ direction: "left" });
  document.querySelector("#sticker-showcase .sticker-category-group")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
});

window.addEventListener("resize", () => {
  positionPackIndicator(false);
  const isDesktop = !window.matchMedia("(max-width: 1100px)").matches;
  if (isDesktop !== packCardsDesktop) {
    packCardsDesktop = isDesktop;
    document.querySelectorAll(".sticker-pack-card").forEach((group) => setPackOpen(group, isDesktop));
  }
}, { passive: true });

function syncDynamicCatalogCounts() {
  const stickerCount = (window.HickeyStickers?.items || []).length;
  const keychainCount = document.querySelectorAll("#panel-keychains .product-card").length || 14;
  const keychainsTabCount = document.querySelector('[data-collection-tab="keychains"] .tab-count');
  const stickersTabCount = document.querySelector('[data-collection-tab="stickers"] .tab-count');
  const allTabCount = document.querySelector('[data-collection-tab="all"] .tab-count');
  if (keychainsTabCount) keychainsTabCount.textContent = String(keychainCount);
  if (stickersTabCount) stickersTabCount.textContent = String(stickerCount);
  if (allTabCount) allTabCount.textContent = String(keychainCount + stickerCount);
}

randomizeStickerOrder();
syncDynamicCatalogCounts();
renderStickerPackFilters();
if (activeCollection === "stickers" || activeCollection === "all") {
  renderStickers({ direction: "up" });
  positionPackIndicator(false);
}

function applyHashRoute() {
  const hash = location.hash.replace(/^#/, "");
  const collection = hash === "keychains" ? "keychains" : hash === "stickers" ? "stickers" : null;
  if (collection) setActiveCollection(collection, { scroll: false });
  if (hash === "stickers") activeStickerPack = "All";
  if (collection) {
    document.querySelectorAll("#sticker-pack-filters .pack-pill").forEach((btn) => {
      const isActive = btn.dataset.pack === activeStickerPack;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    renderStickers({ direction: "up" });
    positionPackIndicator(false);
  }
  if (collection) {
    document.getElementById("treasury")?.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }
  const target = hash ? document.getElementById(hash) : null;
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }
  return false;
}
applyHashRoute();
window.addEventListener("hashchange", applyHashRoute);
document.querySelectorAll(".product-card").forEach((card) => {
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-haspopup", "dialog");
  card.setAttribute("aria-label", "View " + (card.querySelector(".product-info h3")?.textContent || "product") + " details");
});

document.getElementById("close-product-preview").addEventListener("click", closeProductPreview);
productPreviewLayer.addEventListener("click", (event) => {
  if (event.target === productPreviewLayer) closeProductPreview();
});
document.getElementById("preview-add").addEventListener("click", () => {
  if (previewProductId) addToBasket(previewProductId);
});
document.getElementById("preview-minus").addEventListener("click", () => {
  if (previewProductId) changeQuantity(previewProductId, -1);
});
document.getElementById("preview-plus").addEventListener("click", () => {
  if (previewProductId) addToBasket(previewProductId);
});
document.getElementById("preview-prev").addEventListener("click", () => setPreviewSlide(previewGalleryIndex - 1));
document.getElementById("preview-next").addEventListener("click", () => setPreviewSlide(previewGalleryIndex + 1));
document.getElementById("preview-dots").addEventListener("click", (event) => {
  const dot = event.target.closest("[data-gallery-index]");
  if (dot) setPreviewSlide(Number(dot.dataset.galleryIndex));
});
const previewCarousel = document.getElementById("preview-carousel");
previewCarousel.addEventListener("pointerdown", (event) => {
  if (previewGallery.length < 2 || event.target.closest("button")) return;
  galleryPointerStart = { x: event.clientX, y: event.clientY };
});
previewCarousel.addEventListener("pointerup", (event) => {
  if (!galleryPointerStart) return;
  const dx = event.clientX - galleryPointerStart.x;
  const dy = event.clientY - galleryPointerStart.y;
  galleryPointerStart = null;
  if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
  setPreviewSlide(previewGalleryIndex + (dx < 0 ? 1 : -1));
});
previewCarousel.addEventListener("pointercancel", () => { galleryPointerStart = null; });
document.addEventListener("keydown", (event) => {
  if (!productPreviewLayer.classList.contains("is-open") || previewGallery.length < 2) return;
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    setPreviewSlide(previewGalleryIndex - 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    setPreviewSlide(previewGalleryIndex + 1);
  }
});

const faqItems = Array.from(document.querySelectorAll(".faq-item"));
const faqOpenCount = document.getElementById("faq-open-count");
const faqCounter = document.querySelector(".faq-counter");
const faqAnswerCard = document.getElementById("faq-answer-card");
let faqScrollTimer;
function animateFaqOdometer() {
  faqCounter?.classList.remove("is-changing");
  requestAnimationFrame(() => faqCounter?.classList.add("is-changing"));
}
function animateFaqAnswer() {
  faqAnswerCard?.classList.remove("is-changing");
  requestAnimationFrame(() => faqAnswerCard?.classList.add("is-changing"));
}
function selectFaqItem(item) {
  if (!item) return;
  if (item.id && item.id.startsWith("custom-sticker-")) { openCustomSizeModal(item.id); return; }
  faqItems.forEach((question) => question.setAttribute("aria-pressed", String(question === item)));
  if (faqOpenCount) faqOpenCount.textContent = item.dataset.faqIndex || "01";
  document.getElementById("faq-answer-label").textContent = "NOW READING · QUESTION " + (item.dataset.faqIndex || "01");
  document.getElementById("faq-selected-question").textContent = item.querySelector(".faq-question").textContent;
  document.getElementById("faq-selected-answer").textContent = item.dataset.answer;
  animateFaqOdometer();
  animateFaqAnswer();
}
faqItems.forEach((item) => item.addEventListener("click", () => selectFaqItem(item)));
document.getElementById("faq-list").addEventListener("scroll", () => {
  clearTimeout(faqScrollTimer);
  faqScrollTimer = setTimeout(() => {
    if (!faqItems.length || !faqOpenCount) return;
    const list = document.getElementById("faq-list");
    const pitch = faqItems[0].offsetHeight + parseFloat(getComputedStyle(list).rowGap || "0");
    const index = Math.min(faqItems.length - 1, Math.max(0, Math.round(list.scrollTop / pitch)));
    faqOpenCount.textContent = faqItems[index].dataset.faqIndex;
    animateFaqOdometer();
  }, 90);
}, { passive: true });
document.querySelector(".faq-window").addEventListener("wheel", (event) => {
  if (event.target.closest("#faq-list") || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
  const list = document.getElementById("faq-list");
  const canScroll = event.deltaY < 0 ? list.scrollTop > 0 : list.scrollTop + list.clientHeight < list.scrollHeight - 1;
  if (!canScroll) return;
  event.preventDefault();
  list.scrollTop += event.deltaY;
}, { passive: false });
selectFaqItem(faqItems[0]);

document.getElementById("basket-items").addEventListener("click", (event) => {
  const quantityButton = event.target.closest("[data-quantity]");
  const removeButton = event.target.closest("[data-remove]");
  if (quantityButton) changeQuantity(quantityButton.dataset.quantity, Number(quantityButton.dataset.change));
  if (removeButton) {
    delete basket[removeButton.dataset.remove];
    saveBasket();
  }
});

document.getElementById("open-bag").addEventListener("click", openDrawer);
document.getElementById("close-bag").addEventListener("click", closeDrawer);
document.getElementById("empty-shop").addEventListener("click", () => {
  closeDrawer();
  document.getElementById("treasury").scrollIntoView({ behavior: "smooth" });
});
document.getElementById("start-checkout").addEventListener("click", openCheckout);
document.getElementById("close-checkout").addEventListener("click", closeCheckout);
document.getElementById("continue-shopping").addEventListener("click", () => {
  closeCheckout();
  document.getElementById("treasury").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll("[data-contact-type]").forEach((button) => {
  button.addEventListener("click", () => openContact(button.dataset.contactType, button));
});
document.getElementById("close-contact").addEventListener("click", closeContact);
contactLayer.addEventListener("click", (event) => {
  if (event.target === contactLayer) closeContact();
});
contactForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;
  const submitBtn = contactForm.querySelector('button[type="submit"]');
  const noteEl = document.getElementById("contact-note");
  if (submitBtn) submitBtn.disabled = true;
  if (noteEl) noteEl.textContent = "Sending your message directly to our team…";

  const fields = Object.fromEntries(new FormData(contactForm).entries());
  let attachments = [];
  if (contactType === "custom" && typeof compressContactAttachments === "function") {
    try {
      attachments = await compressContactAttachments();
    } catch (err) {
      if (noteEl) noteEl.textContent = "We couldn't read one of the images — please re-attach it, or just send the message without it.";
      if (submitBtn) submitBtn.disabled = false;
      return;
    }
  }
  const payload = {
    type: contactType,
    message: fields.message,
    name: fields.name || window.HickeyAuth?.user?.name || "",
    email: window.HickeyAuth?.user?.email || "",
    quantity: contactType === "custom" ? fields.quantity : "",
    context: contactType === "custom" ? commissionContext() : "",
    attachments
  };

  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Could not send message.");
    if (noteEl) noteEl.textContent = data.message || "Message sent! We received it directly.";
    contactForm.reset();
    if (typeof clearContactAttachments === "function") clearContactAttachments();
    showToast("Message sent directly to our team!");
    setTimeout(() => closeContact(), 1600);
  } catch (err) {
    if (noteEl) noteEl.textContent = err.message || "Could not send message. Please try again.";
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
});

checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!checkoutForm.reportValidity()) return;
  const formData = Object.fromEntries(new FormData(checkoutForm).entries());
  await startRazorpayCheckout(formData);
});

scrim.addEventListener("click", () => {
  if (checkoutLayer.classList.contains("is-open")) closeCheckout();
  else closeDrawer();
});
checkoutLayer.addEventListener("click", (event) => {
  if (event.target === checkoutLayer) closeCheckout();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (contactLayer.classList.contains("is-open")) closeContact();
    else if (productPreviewLayer.classList.contains("is-open")) closeProductPreview();
    else {
      closeCheckout();
      closeDrawer();
    }
  }
});

let scrollTicking = false;
const cloudTransitions = [...document.querySelectorAll("[data-cloud-scroll]")];

const cloudNodes = cloudTransitions.map((transition) => ({
  el: transition,
  left: transition.querySelector(".cloud-form-left"),
  right: transition.querySelector(".cloud-form-right"),
  particles: Array.from(transition.querySelectorAll(".cloud-particle"))
}));

function updateCloudParallax() {
  const viewportHeight = window.innerHeight || 1;
  const travel = Math.min((window.innerWidth || 1) * 0.32, 420);

  for (const node of cloudNodes) {
    const rect = node.el.getBoundingClientRect();
    if (rect.top > viewportHeight * 1.15 || rect.top < -viewportHeight * 0.45) continue;
    const progress = Math.min(1, Math.max(0, (viewportHeight * 0.82 - rect.top) / (viewportHeight + 1)));
    const presence = Math.sin(progress * Math.PI);
    const drift = (progress - 0.5) * travel;

    if (node.left) {
      node.left.style.transform = `translate3d(${drift - presence * 135}px, ${-presence * 38}px, 0) scale(${0.72 + presence * 0.72})`;
      node.left.style.opacity = String(0.12 + presence * 0.9);
    }
    if (node.right) {
      node.right.style.transform = `translate3d(${-drift + presence * 125}px, ${presence * 34}px, 0) scale(${0.68 + presence * 0.76})`;
      node.right.style.opacity = String(0.1 + presence * 0.94);
    }
    node.particles.forEach((particle, index) => {
      const direction = index % 2 ? 1 : -1;
      const spread = (1 - presence) * direction * (90 + index * 50);
      particle.style.transform = `translate3d(${drift * direction * (0.35 + index * 0.1) + spread}px, ${Math.cos(progress * Math.PI * 2 + index) * 28}px) scale(${0.45 + presence * 1.4})`;
      particle.style.opacity = String(presence * (index ? 0.82 : 1));
    });
  }
}

let marqueeInView = false;
let marqueeOffset = 0;
let marqueeLastScrollY = window.scrollY;
const marqueeTrackEl = document.getElementById("marquee-track");
let cachedMarqueeLoopWidth = marqueeTrackEl?.querySelector(".marquee-flow")?.offsetWidth || 1;

function updateMarquee(trackScroll = true) {
  if (!marqueeTrackEl) return;
  if (!trackScroll) {
    cachedMarqueeLoopWidth = marqueeTrackEl.querySelector(".marquee-flow")?.offsetWidth || 1;
  }
  const currentScrollY = window.scrollY;
  if (trackScroll && !marqueeInView) {
    marqueeLastScrollY = currentScrollY;
    return;
  }
  if (trackScroll && marqueeInView) marqueeOffset -= (currentScrollY - marqueeLastScrollY) * 0.82;
  marqueeLastScrollY = currentScrollY;
  const offset = marqueeOffset % (cachedMarqueeLoopWidth || 1);
  marqueeTrackEl.style.setProperty("--scroll-marquee-offset", `${offset}px`);
}

const fireflyLayer = document.getElementById("firefly-layer");
if (fireflyLayer) {
  let seed = 731;
  const random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 28; i += 1) {
    const firefly = document.createElement("span");
    firefly.className = "firefly";
    firefly.style.setProperty("--x", `${5 + random() * 90}%`);
    firefly.style.setProperty("--y", `${8 + random() * 82}%`);
    firefly.style.setProperty("--size", `${3 + random() * 4}px`);
    firefly.style.setProperty("--duration", `${2.3 + random() * 4.2}s`);
    firefly.style.setProperty("--delay", `${-random() * 5}s`);
    fireflyLayer.appendChild(firefly);
  }
}

window.addEventListener("scroll", () => {
  if (scrollTicking) return;
  scrollTicking = true;
  requestAnimationFrame(() => {
    const current = window.scrollY;
    if (current < 40 || current < lastScrollY - 6) {
      nav.classList.remove("nav-away");
      document.getElementById("theme-housing")?.classList.remove("nav-away");
      document.getElementById("sticky-pack-bar")?.classList.remove("is-nav-hidden");
    } else if (current > lastScrollY + 8 && current > 150) {
      nav.classList.add("nav-away");
      document.getElementById("theme-housing")?.classList.add("nav-away");
      document.getElementById("sticky-pack-bar")?.classList.add("is-nav-hidden");
    }
    lastScrollY = current;
    updateCloudParallax();
    updateMarquee();
    scrollTicking = false;
  });
}, { passive: true });
window.addEventListener("resize", () => { updateCloudParallax(); updateMarquee(false); }, { passive: true });

// Never allow accidental horizontal page shift (trackpad/wheel drift, click-drag, focus scrolls):
// the document must always sit at scrollX === 0; inner scrollers (tiles/pills) are unaffected.
(function guardHorizontalScroll() {
  const enforce = () => {
    if (window.scrollX !== 0) window.scrollTo(0, window.scrollY);
  };
  window.addEventListener("scroll", enforce, { passive: true });
  window.addEventListener("resize", enforce, { passive: true });
  enforce();
})();
updateCloudParallax();
updateMarquee(false);

const hero = document.querySelector(".hero");
if (hero && "IntersectionObserver" in window) {
  const heroObserver = new IntersectionObserver(([entry]) => {
    hero.classList.toggle("is-active", entry.isIntersecting);
  }, { threshold: 0.12 });
  heroObserver.observe(hero);
} else if (hero) hero.classList.add("is-active");

if ("IntersectionObserver" in window) {
  const isMobileViewport = () => window.matchMedia("(max-width: 760px)").matches;
  const marquee = document.querySelector(".marquee");
  if (marquee) {
    const marqueeObserver = new IntersectionObserver(([entry]) => {
      marqueeInView = entry.isIntersecting;
      marquee.classList.toggle("is-in-view", marqueeInView);
      marqueeLastScrollY = window.scrollY;
    }, { threshold: 0.01 });
    marqueeObserver.observe(marquee);
  }

  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.05, rootMargin: "40px 0px 20px 0px" });
  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

  const tileObserver = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) {
      const grid = entry.target.parentElement;
      const tiles = Array.from(grid?.querySelectorAll(".snap-tile") || []);
      const columns = grid ? getComputedStyle(grid).gridTemplateColumns.split(" ").length : 1;
      const tileIndex = tiles.indexOf(entry.target);
      const delay = grid?.classList.contains("faq-list")
        ? (tileIndex % 5) * 35
        : (tileIndex % Math.max(1, columns)) * 35;
      entry.target.style.setProperty("--snap-delay", `${delay}ms`);
      if (entry.target.matches(".faq-item")) entry.target.style.setProperty("--faq-delay", `${delay}ms`);
      entry.target.classList.add("is-snapped");
      // Once snapped/revealed, latch it permanently so scrolling back and forth never glitches or jumps!
      tileObserver.unobserve(entry.target);
    }
  }), { threshold: 0.04, rootMargin: "60px 0px 40px 0px" });
  document.querySelectorAll(".snap-tile").forEach((element) => tileObserver.observe(element));
} else {
  document.querySelector(".marquee")?.classList.add("is-in-view");
  marqueeInView = true;
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
  document.querySelectorAll(".snap-tile").forEach((element) => element.classList.add("is-snapped"));
}

document.getElementById("year").textContent = new Date().getFullYear();
renderBasket();

window.addEventListener("hickey:auth-ready", (event) => {
  const action = event.detail?.action;
  if (action?.type === "add") addToBasket(action.id);
  if (action?.type === "checkout") openCheckout();
});

window.HickeyAuth?.init({
  getBasket: () => basket,
  setBasket: (next) => {
    basket = next;
    saveBasket();
  }
});

// Theme slider toggle with persistence
const themeToggle = document.getElementById("theme-toggle");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  if (themeToggle) themeToggle.setAttribute("aria-checked", String(isDark));
  if (themeMeta) themeMeta.setAttribute("content", isDark ? "#080d18" : "#f3f6ff");
  try { localStorage.setItem("hickey-theme", isDark ? "dark" : "light"); } catch (_) {}
}
if (themeToggle) {
  let initialTheme = "light";
  try { initialTheme = localStorage.getItem("hickey-theme") || "light"; } catch (_) {}
  applyTheme(initialTheme);
  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

/* ---- Contact form image attachments (custom designs) ---- */
var contactAttachState = { files: [] };
function setAttachNote(text) {
  const note = document.getElementById("contact-attach-note");
  if (note) note.textContent = text || "";
}
function renderContactAttachments() {
  const list = document.getElementById("contact-attach-list");
  if (!list) return;
  list.innerHTML = "";
  contactAttachState.files.forEach((entry, idx) => {
    const thumb = document.createElement("div");
    thumb.className = "contact-attach-thumb";
    const img = document.createElement("img");
    img.src = entry.url;
    img.alt = entry.file.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + entry.file.name);
    remove.addEventListener("click", () => {
      URL.revokeObjectURL(entry.url);
      contactAttachState.files.splice(idx, 1);
      renderContactAttachments();
    });
    thumb.append(img, remove);
    list.append(thumb);
  });
}
function clearContactAttachments() {
  contactAttachState.files.forEach((entry) => URL.revokeObjectURL(entry.url));
  contactAttachState.files = [];
  const input = document.getElementById("contact-files");
  if (input) input.value = "";
  renderContactAttachments();
  setAttachNote("");
}
function addContactFiles(fileList) {
  const incoming = [...(fileList || [])].filter((f) => f.type && f.type.startsWith("image/"));
  if (!incoming.length) { setAttachNote("Please choose image files (PNG or JPG)."); return; }
  for (const file of incoming) {
    if (contactAttachState.files.length >= 4) { setAttachNote("You can attach up to 4 images."); break; }
    if (file.size > 12 * 1024 * 1024) { setAttachNote(`"${file.name}" is too large — max 12MB per image.`); continue; }
    contactAttachState.files.push({ file, url: URL.createObjectURL(file) });
  }
  renderContactAttachments();
}
let pendingCustomArtworkMessageId = "";
function compressOneContactImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve({ name: String(file.name || "image").slice(0, 100), type: "image/jpeg", dataUrl: canvas.toDataURL("image/jpeg", 0.82) });
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("bad image")); };
    img.src = url;
  });
}
async function compressContactAttachments() {
  const out = [];
  for (const entry of contactAttachState.files) out.push(await compressOneContactImage(entry.file));
  return out.filter(Boolean);
}
(function initContactAttachments() {
  const input = document.getElementById("contact-files");
  const zone = document.getElementById("contact-dropzone");
  if (!input || !zone) return;
  input.addEventListener("change", () => { addContactFiles(input.files); input.value = ""; });
  ["dragenter", "dragover"].forEach((name) => zone.addEventListener(name, (e) => { e.preventDefault(); zone.classList.add("is-dragover"); }));
  ["dragleave", "drop"].forEach((name) => zone.addEventListener(name, (e) => { e.preventDefault(); zone.classList.remove("is-dragover"); }));
  zone.addEventListener("drop", (e) => addContactFiles(e.dataTransfer?.files));
})();

/* ---- Smart search (stickers + keychains, alias-aware) ---- */
var searchResultsEl = null, searchGridEl = null, searchTitleEl = null, searchInputEl = null, searchSuggestEl = null, searchClearBtn = null;
var searchIndexCache = null, suggestItemsCache = [], suggestHighlight = -1;
const SEARCH_ALIAS_GROUPS = [
  ["pokemon", "pikachu", "pikacute", "charizard", "bulbasaur", "ivysaur", "venusaur", "charmander", "charmeleon", "eevee", "gengar", "snorlax", "jigglypuff", "psyduck", "mewtwo", "mew", "trainer", "pokeball", "pokedex"],
  ["spiderman", "spider-man", "spidey", "spider", "marvel"],
  ["batman", "bathman", "dark", "knight"],
  ["superman", "superhero", "superheroes", "dc", "supergirl"],
  ["naruto", "ninja", "uzumaki", "sasuke", "sakura", "boruto"],
  ["one", "piece", "luffy", "zoro", "pirate", "mugiwara", "strawhat"],
  ["dragon", "ball", "dragonball", "goku", "vegeta", "gohan", "kamehameha"],
  ["cat", "kitty", "meow", "ginger", "gingerrrrr", "paw", "whiskers"],
  ["dog", "puppy", "pup"],
  ["gym", "workout", "fitness", "training", "exercise", "muscle"],
  ["study", "exam", "college", "notes", "hostel", "student", "backlog"],
  ["love", "couple", "valentine", "heart", "romance", "crush"],
  ["funny", "meme", "joke", "comedy"],
  ["horror", "scary", "ghost", "haunted", "creepy"],
  ["music", "song", "singer", "rapper", "eminem", "weeknd", "radiohead"],
  ["cricket", "ipl", "kohli", "dhoni", "batting"],
  ["football", "soccer", "fifa", "messi", "ronaldo"],
  ["anime", "manga", "otaku", "weeb"],
  ["marvel", "avengers", "ironman", "iron-man", "thanos", "hulk", "thor"],
  ["doraemon", "nobita", "shizuka", "gian", "doremon"],
  ["shinchan", "shin-chan", "crayon"],
  ["sleep", "sleepy", "tired", "nap", "snooze"],
  ["money", "rich", "billionaire", "sigma", "hustle"],
  ["cricket", "ipl"]
];
const searchAliasMap = new Map();
SEARCH_ALIAS_GROUPS.forEach((group) => {
  const stems = group.map((w) => searchStemWord(w));
  group.forEach((word, i) => {
    const key = stems[i];
    if (!searchAliasMap.has(key)) searchAliasMap.set(key, new Set());
    stems.forEach((other) => searchAliasMap.get(key).add(other));
  });
});
function searchStemWord(t) {
  t = String(t || "").toLowerCase();
  if (t.length > 4 && t.endsWith("ies")) return t.slice(0, -3) + "y";
  if (t.length > 3 && t.endsWith("es") && !t.endsWith("ss")) return t.slice(0, -2);
  if (t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}
function searchTokens(text) {
  return (String(text || "").toLowerCase().match(/[a-z0-9]+/g) || []).map(searchStemWord).filter(Boolean);
}
function searchLevenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}
function buildSearchIndex() {
  if (searchIndexCache) return searchIndexCache;
  const stickers = (window.HickeyStickers?.items || []).map((it) => ({
    type: "sticker", id: it.id || "", name: it.name || it.title || "", pack: it.pack || "",
    desc: it.description || "", price: it.price ? "₹" + it.price : "", img: it.image || ""
  }));
  const keychains = [...document.querySelectorAll("#panel-keychains .product-card")].map((card) => ({
    type: "keychain",
    id: card.dataset.productId || "",
    name: card.querySelector("h3")?.textContent.trim() || "",
    pack: "Keychains",
    desc: card.querySelector(".product-info p")?.textContent.trim() || "",
    price: card.querySelector(".product-price strong")?.textContent.trim() || "",
    img: card.querySelector("img")?.getAttribute("src") || ""
  }));
  const all = [...stickers, ...keychains];
  CUSTOM_STICKER_SIZES.forEach((s) => {
    all.push({
      type: "sticker", id: s.id, name: "Custom Sticker " + s.size, pack: "Custom Stickers",
      desc: "Make your own custom die-cut vinyl sticker", price: "₹" + s.price,
      img: "assets/custom/question-sticker.webp"
    });
  });
  all.forEach((it) => {
    it.nameTokens = new Set(searchTokens(it.name));
    it.packTokens = new Set(searchTokens(it.pack));
    it.descTokens = new Set(searchTokens(it.desc));
    it.idTokens = new Set(searchTokens(String(it.id).replace(/-/g, " ")));
    const expanded = new Set();
    [...it.nameTokens, ...it.packTokens, ...it.idTokens].forEach((t) => {
      (searchAliasMap.get(t) || []).forEach((a) => expanded.add(a));
    });
    it.aliasTokens = expanded;
  });
  searchIndexCache = all;
  return all;
}
function scoreSearchItem(it, qTokens, phrase) {
  let score = 0;
  const matchSet = (set, qt, exactW, subW) => {
    if (set.has(qt)) return exactW;
    if (qt.length >= 4) for (const t of set) if (t.length >= 4 && (t.includes(qt) || qt.includes(t))) return subW;
    return 0;
  };
  for (const qt of qTokens) {
    let best = 0;
    best = Math.max(best, matchSet(it.nameTokens, qt, 6, 4));
    best = Math.max(best, matchSet(it.aliasTokens, qt, 6, 4));
    best = Math.max(best, matchSet(it.packTokens, qt, 4, 3));
    best = Math.max(best, matchSet(it.idTokens, qt, 3, 2));
    best = Math.max(best, matchSet(it.descTokens, qt, 2, 1));
    if (!best && qt.length >= 5) {
      for (const t of [...it.nameTokens, ...it.aliasTokens]) {
        let prefix = 0;
        while (prefix < qt.length && prefix < t.length && qt[prefix] === t[prefix]) prefix += 1;
        if (searchLevenshtein(qt, t) <= (qt.length >= 8 ? 2 : 1) || prefix >= 5) { best = 5; break; }
      }
    }
    score += best;
  }
  if (phrase && it.name.toLowerCase().includes(phrase)) score += 8;
  return score;
}
function runSmartSearch(query) {
  const tokens = [...new Set(searchTokens(query))];
  if (!tokens.length) return [];
  const phrase = query.trim().toLowerCase();
  return buildSearchIndex()
    .map((it) => ({ ...it, score: scoreSearchItem(it, tokens, phrase) }))
    .filter((it) => it.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
function hideSearchSuggest() {
  if (searchSuggestEl) searchSuggestEl.hidden = true;
  if (searchInputEl) searchInputEl.setAttribute("aria-expanded", "false");
  suggestHighlight = -1;
}
function clearSearchView() {
  if (typeof searchResultsEl === "undefined" || !searchResultsEl) return;
  searchResultsEl.hidden = true;
  searchGridEl.innerHTML = "";
  hideSearchSuggest();
  if (searchInputEl) searchInputEl.value = "";
  if (searchClearBtn) searchClearBtn.hidden = true;
}
function flashSearchCard(card) {
  if (!card) return;
  card.classList.add("search-flash");
  setTimeout(() => card.classList.remove("search-flash"), 3600);
}
function expandPackGroup(group) {
  setPackOpen(group, true);
}

function findSearchTargetCard(item) {
  const cssId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(item.id) : item.id;
  const panelSelector = item.type === "sticker" ? "#panel-stickers" : "#panel-keychains";
  let card = document.querySelector(`${panelSelector} [data-product-id="${cssId}"]`);
  if (card) return card;
  if (item.type === "sticker") {
    const builds = [...document.querySelectorAll("[data-lazy-grid]")].filter((g) => g.dataset.built !== "1");
    builds.forEach((g) => { if (typeof buildLazyGrid === "function") buildLazyGrid(g); });
    card = document.querySelector(`${panelSelector} [data-product-id="${cssId}"]`);
  }
  return card;
}

function navigateToSearchItem(item) {
  hideSearchSuggest();
  if (searchResultsEl) searchResultsEl.hidden = true;
  if (!item) return;
  if (item.type === "sticker") {
    setActiveCollection("stickers", { scroll: false });
    const pill = document.querySelector(`#sticker-pack-filters .pack-pill[data-pack="${item.pack}"]`);
    if (pill && !pill.classList.contains("is-active")) pill.click();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const card = findSearchTargetCard(item);
      if (card) {
        expandPackGroup(card.closest(".sticker-category-group"));
        requestAnimationFrame(() => {
          card.scrollIntoView({ behavior: "smooth", block: "center" });
          flashSearchCard(card);
        });
      } else {
        document.getElementById("treasury")?.scrollIntoView({ behavior: "smooth" });
      }
    }));
  } else {
    setActiveCollection("keychains", { scroll: false });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const card = findSearchTargetCard(item);
      if (card) { card.scrollIntoView({ behavior: "smooth", block: "center" }); flashSearchCard(card); }
      else document.getElementById("treasury")?.scrollIntoView({ behavior: "smooth" });
    }));
  }
}
function submitSmartSearch() {
  const q = (searchInputEl?.value || document.getElementById("float-search-input")?.value || "").trim();
  if (!q) return;
  hideSearchSuggest();
  const results = runSmartSearch(q);
  searchTitleEl.textContent = results.length
    ? `${results.length} result${results.length === 1 ? "" : "s"} for “${q}”`
    : `No results for “${q}” — try “pokemon”, “cat” or “anime”`;
  searchGridEl.innerHTML = "";
  results.slice(0, 80).forEach((item) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "search-result-card";
    const img = document.createElement("img");
    img.src = item.img; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
    const body = document.createElement("span");
    body.className = "search-result-body";
    body.innerHTML = `<span class="search-result-name">${escapeHtml(item.name)}</span><span class="search-result-meta"><span class="search-type${item.type === "keychain" ? " is-keychain" : ""}">${item.type === "keychain" ? "Keychain" : "Sticker"}</span><span>${escapeHtml(item.pack)}</span><span class="search-result-price">${escapeHtml(item.price)}</span></span>`;
    card.append(img, body);
    card.addEventListener("click", () => navigateToSearchItem(item));
    searchGridEl.append(card);
  });
  const keychainsPanel = document.getElementById("panel-keychains");
  const stickersPanel = document.getElementById("panel-stickers");
  if (keychainsPanel) keychainsPanel.hidden = true;
  if (stickersPanel) stickersPanel.hidden = true;
  searchResultsEl.hidden = false;
  searchResultsEl.scrollIntoView({ behavior: "smooth", block: "start" });
}
(function initSmartSearch() {
  searchInputEl = document.getElementById("site-search-input");
  searchSuggestEl = document.getElementById("site-search-suggest");
  searchClearBtn = document.getElementById("site-search-clear");
  searchResultsEl = document.getElementById("search-results");
  searchGridEl = document.getElementById("search-results-grid");
  searchTitleEl = document.getElementById("search-results-title");
  if (!searchResultsEl) return;
  let debounce = null;
  const renderSuggest = (items) => {
    suggestItemsCache = items;
    suggestHighlight = -1;
    searchSuggestEl.innerHTML = "";
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "search-suggest-empty";
      empty.textContent = "No matches — try “pokemon”, “cat” or “anime”.";
      searchSuggestEl.append(empty);
    } else {
      items.forEach((item, idx) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "search-suggest-item";
        row.setAttribute("role", "option");
        if (idx === suggestHighlight) row.classList.add("is-highlight");
        row.innerHTML = `<img src="${escapeHtml(item.img)}" alt=""><span><span class="search-suggest-name">${escapeHtml(item.name)}</span><span class="search-suggest-meta">${escapeHtml(item.pack)}${item.price ? " · " + escapeHtml(item.price) : ""}</span></span><span class="search-type${item.type === "keychain" ? " is-keychain" : ""}">${item.type === "keychain" ? "Keychain" : "Sticker"}</span>`;
        row.addEventListener("click", () => navigateToSearchItem(item));
        searchSuggestEl.append(row);
      });
    }
    searchSuggestEl.hidden = false;
    searchInputEl.setAttribute("aria-expanded", "true");
  };
  searchInputEl?.addEventListener("input", () => {
    const q = searchInputEl.value.trim();
    if (searchClearBtn) searchClearBtn.hidden = !q;
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      if (q.length < 2) { hideSearchSuggest(); return; }
      renderSuggest(runSmartSearch(q).slice(0, 6));
    }, 130);
  });
  searchInputEl?.addEventListener("keydown", (e) => {
    if (!searchSuggestEl.hidden && suggestItemsCache.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        suggestHighlight = e.key === "ArrowDown"
          ? Math.min(suggestHighlight + 1, suggestItemsCache.length - 1)
          : Math.max(suggestHighlight - 1, 0);
        [...searchSuggestEl.querySelectorAll(".search-suggest-item")].forEach((row, idx) => row.classList.toggle("is-highlight", idx === suggestHighlight));
        return;
      }
      if (e.key === "Enter" && suggestHighlight >= 0) {
        e.preventDefault();
        navigateToSearchItem(suggestItemsCache[suggestHighlight]);
        return;
      }
    }
    if (e.key === "Enter") { e.preventDefault(); submitSmartSearch(); }
    if (e.key === "Escape") hideSearchSuggest();
  });
  document.getElementById("site-search-btn")?.addEventListener("click", submitSmartSearch);
  searchClearBtn?.addEventListener("click", () => { searchInputEl.value = ""; if (searchClearBtn) searchClearBtn.hidden = true; hideSearchSuggest(); clearSearchView(); setActiveCollection(activeCollection, { scroll: false }); });
  document.getElementById("search-results-clear")?.addEventListener("click", () => { clearSearchView(); setActiveCollection(activeCollection, { scroll: false }); });
  document.addEventListener("click", (e) => {
    if (searchSuggestEl && !searchSuggestEl.hidden && !e.target.closest(".site-search-box")) hideSearchSuggest();
  });
})();
applyCommissionContext();

/* ---- Housing search (in the theme pill housing; hover/click slides the box out) ---- */
(function initHousingSearch() {
  const housing = document.getElementById("theme-housing");
  const btn = document.getElementById("theme-search-btn");
  const panel = document.getElementById("theme-search-panel");
  const input = document.getElementById("float-search-input");
  const suggest = document.getElementById("float-search-suggest");
  if (!housing || !btn || !panel || !input || !suggest) return;
  let pinned = false;
  let floatItems = [];
  let floatHighlight = -1;
  let floatDebounce = null;

  function openSearch(pin) {
    panel.classList.add("is-open");
    housing.classList.add("is-open");
    if (typeof scheduleStickyPackLayout === "function") scheduleStickyPackLayout(700);
    btn.setAttribute("aria-expanded", "true");
    if (pin) pinned = true;
  }
  function closeSearch() {
    panel.classList.remove("is-open");
    housing.classList.remove("is-open");
    if (typeof scheduleStickyPackLayout === "function") scheduleStickyPackLayout(700);
    pinned = false;
    btn.setAttribute("aria-expanded", "false");
    suggest.hidden = true;
    floatHighlight = -1;
  }
  function renderFloatSuggest(items) {
    floatItems = items;
    floatHighlight = -1;
    suggest.innerHTML = "";
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "search-suggest-empty";
      empty.textContent = "No matches — try “pokemon”, “cat” or “anime”.";
      suggest.append(empty);
    } else {
      items.forEach((item) => {
        const row = document.createElement("button");
        row.type = "button";
        row.className = "search-suggest-item";
        row.setAttribute("role", "option");
        row.innerHTML = `<img src="${escapeHtml(item.img)}" alt=""><span><span class="search-suggest-name">${escapeHtml(item.name)}</span><span class="search-suggest-meta">${escapeHtml(item.pack)}${item.price ? " · " + escapeHtml(item.price) : ""}</span></span><span class="search-type${item.type === "keychain" ? " is-keychain" : ""}">${item.type === "keychain" ? "Keychain" : "Sticker"}</span>`;
        row.addEventListener("pointerdown", (e) => { e.preventDefault(); closeSearch(); navigateToSearchItem(item); });
        row.addEventListener("click", () => { if (panel.classList.contains("is-open")) { closeSearch(); navigateToSearchItem(item); } });
        suggest.append(row);
      });
    }
    suggest.hidden = false;
  }
  function submitFloatSearch() {
    const q = input.value.trim();
    if (!q) return;
    const mainInput = document.getElementById("site-search-input");
    if (mainInput) mainInput.value = q;
    closeSearch();
    submitSmartSearch();
  }

  btn.addEventListener("mouseenter", () => openSearch(false));
  btn.addEventListener("focus", () => openSearch(false));
  btn.addEventListener("click", () => {
    if (pinned) { closeSearch(); }
    else { openSearch(true); setTimeout(() => input.focus(), 60); }
  });
  housing.addEventListener("mouseleave", () => {
    if (!pinned && !panel.contains(document.activeElement)) closeSearch();
  });
  panel.addEventListener("focusout", (e) => {
    if (!pinned && !housing.contains(e.relatedTarget)) closeSearch();
  });
  document.getElementById("float-search-close")?.addEventListener("click", closeSearch);
  document.getElementById("float-search-go")?.addEventListener("click", submitFloatSearch);
  input.addEventListener("input", () => {
    const q = input.value.trim();
    clearTimeout(floatDebounce);
    floatDebounce = setTimeout(() => {
      if (q.length < 2) { suggest.hidden = true; return; }
      renderFloatSuggest(runSmartSearch(q).slice(0, 6));
    }, 130);
  });
  input.addEventListener("keydown", (e) => {
    if (!suggest.hidden && floatItems.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        floatHighlight = e.key === "ArrowDown"
          ? Math.min(floatHighlight + 1, floatItems.length - 1)
          : Math.max(floatHighlight - 1, 0);
        [...suggest.querySelectorAll(".search-suggest-item")].forEach((row, idx) => row.classList.toggle("is-highlight", idx === floatHighlight));
        return;
      }
      if (e.key === "Enter" && floatHighlight >= 0) {
        e.preventDefault();
        const item = floatItems[floatHighlight];
        closeSearch();
        navigateToSearchItem(item);
        return;
      }
    }
    if (e.key === "Enter") { e.preventDefault(); submitFloatSearch(); }
    if (e.key === "Escape") closeSearch();
  });
  document.addEventListener("click", (e) => {
    if (panel.classList.contains("is-open") && !e.target.closest(".theme-housing")) closeSearch();
  });
})();

/* ---- Custom sticker size picker + artwork upload ---- */
var customUploadFiles = [];
var selectedCustomSizeId = null;
function showCustomStep(step) {
  const sizesStep = document.getElementById("custom-size-step-sizes");
  const uploadStep = document.getElementById("custom-size-step-upload");
  if (sizesStep) sizesStep.hidden = step !== "sizes";
  if (uploadStep) uploadStep.hidden = step !== "upload";
}
function clearCustomUploads() {
  pendingCustomArtworkMessageId = "";
  customUploadFiles.forEach((entry) => URL.revokeObjectURL(entry.url));
  customUploadFiles = [];
  const input = document.getElementById("custom-upload-input");
  if (input) input.value = "";
  renderCustomUploadThumbs();
  const note = document.getElementById("custom-upload-note");
  if (note) note.textContent = "";
}
function renderCustomUploadThumbs() {
  const list = document.getElementById("custom-upload-list");
  if (!list) return;
  list.innerHTML = "";
  customUploadFiles.forEach((entry, idx) => {
    const thumb = document.createElement("div");
    thumb.className = "contact-attach-thumb";
    const img = document.createElement("img");
    img.src = entry.url;
    img.alt = entry.file.name;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", "Remove " + entry.file.name);
    remove.addEventListener("click", () => {
      URL.revokeObjectURL(entry.url);
      customUploadFiles.splice(idx, 1);
      renderCustomUploadThumbs();
    });
    thumb.append(img, remove);
    list.append(thumb);
  });
}
function addCustomUploadFiles(fileList) {
  const note = document.getElementById("custom-upload-note");
  const incoming = [...(fileList || [])].filter((f) => f.type && f.type.startsWith("image/"));
  if (!incoming.length) { if (note) note.textContent = "Please choose image files (PNG or JPG)."; return; }
  for (const file of incoming) {
    if (customUploadFiles.length >= 4) { if (note) note.textContent = "You can attach up to 4 images."; break; }
    if (file.size > 12 * 1024 * 1024) { if (note) note.textContent = `"${file.name}" is too large — max 12MB per image.`; continue; }
    customUploadFiles.push({ file, url: URL.createObjectURL(file) });
  }
  if (note) note.textContent = "";
  renderCustomUploadThumbs();
}
function openCustomSizeModal(preselectId) {
  const layer = document.getElementById("custom-size-layer");
  if (!layer) return;
  selectedCustomSizeId = preselectId || null;
  document.querySelectorAll(".custom-size-option").forEach((btn) => {
    btn.classList.toggle("is-selected", btn.dataset.customSizeId === preselectId);
  });
  clearCustomUploads();
  showCustomStep("sizes");
  layer.classList.add("is-open");
  layer.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => document.getElementById("close-custom-size")?.focus(), 60);
}
function closeCustomSizeModal() {
  const layer = document.getElementById("custom-size-layer");
  if (!layer) return;
  layer.classList.remove("is-open");
  layer.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}
function selectCustomSize(id) {
  selectedCustomSizeId = id;
  document.querySelectorAll(".custom-size-option").forEach((btn) => {
    btn.classList.toggle("is-selected", btn.dataset.customSizeId === id);
  });
  const size = CUSTOM_STICKER_SIZES.find((s) => s.id === id);
  const label = document.getElementById("custom-upload-size-label");
  if (label) label.textContent = size ? `${size.size} custom sticker` : "custom sticker";
  showCustomStep("upload");
}
async function finishCustomOrder(withArtwork) {
  const id = selectedCustomSizeId;
  if (!id) return;
  const size = CUSTOM_STICKER_SIZES.find((s) => s.id === id);
  const user = window.HickeyAuth?.user;
  if (withArtwork && customUploadFiles.length) {
    try {
      const atts = [];
      for (const entry of customUploadFiles) atts.push(await compressOneContactImage(entry.file));
      const savedAttachments = atts.filter(Boolean);
      if (!savedAttachments.length) throw new Error("Your artwork image could not be read.");
      const uploadResponse = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "custom",
          message: `Custom sticker artwork for ${size ? size.size : id} (${id})`,
          name: user?.name || "",
          email: user?.email || "",
          quantity: "1",
          context: "stickers",
          attachments: savedAttachments
        })
      });
      const uploadData = await uploadResponse.json().catch(() => null);
      if (!uploadResponse.ok) throw new Error(uploadData?.error || "Your artwork could not be saved. Please try again before checkout.");
      pendingCustomArtworkMessageId = String(uploadData?.messageId || uploadData?.id || "");
    } catch (err) {
      const note = document.getElementById("custom-upload-note");
      if (note) note.textContent = err?.message || "Your artwork could not be saved. Please try again.";
      return;
    }
  }
  closeCustomSizeModal();
  addToBasket(id);
  if (user) openDrawer();
}
(function initCustomSizeModal() {
  const layer = document.getElementById("custom-size-layer");
  if (!layer) return;
  document.getElementById("close-custom-size")?.addEventListener("click", closeCustomSizeModal);
  layer.addEventListener("click", (e) => { if (e.target === layer) closeCustomSizeModal(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && layer.classList.contains("is-open")) closeCustomSizeModal();
    if ((e.key === "Enter" || e.key === " ") && e.target.closest?.("[data-custom-card]")) {
      e.preventDefault();
      openCustomSizeModal(null);
    }
  });
  document.addEventListener("click", (e) => {
    const tile = e.target.closest("[data-custom-tile]");
    if (tile) {
      e.preventDefault();
      const goToCustom = () => document.querySelector(".custom-stickers-group")?.scrollIntoView({ behavior: "instant", block: "start" });
      if (activeCollection !== "stickers") {
        setActiveCollection("stickers", { scroll: false });
        setTimeout(goToCustom, 450);
      } else {
        goToCustom();
      }
      return;
    }
    const card = e.target.closest("[data-custom-card]");
    if (card) { openCustomSizeModal(null); return; }
    const option = e.target.closest("[data-custom-size-id]");
    if (option) { selectCustomSize(option.dataset.customSizeId); }
  });
  const uploadInput = document.getElementById("custom-upload-input");
  const uploadZone = document.getElementById("custom-upload-zone");
  uploadInput?.addEventListener("change", () => { addCustomUploadFiles(uploadInput.files); uploadInput.value = ""; });
  if (uploadZone) {
    ["dragenter", "dragover"].forEach((name) => uploadZone.addEventListener(name, (e) => { e.preventDefault(); uploadZone.classList.add("is-dragover"); }));
    ["dragleave", "drop"].forEach((name) => uploadZone.addEventListener(name, (e) => { e.preventDefault(); uploadZone.classList.remove("is-dragover"); }));
    uploadZone.addEventListener("drop", (e) => addCustomUploadFiles(e.dataTransfer?.files));
  }
  document.getElementById("custom-upload-back")?.addEventListener("click", () => showCustomStep("sizes"));
  document.getElementById("custom-upload-skip")?.addEventListener("click", () => finishCustomOrder(false));
  document.getElementById("custom-upload-continue")?.addEventListener("click", () => finishCustomOrder(true));
})();

/* Live stock badges ("Selling Out Soon!" when <= 5 pieces left out of 10) */
async function refreshStockBadges() {
  try {
    const res = await fetch("/api/stock", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json().catch(() => null);
    const stock = data?.stock;
    if (!stock) return;
    document.querySelectorAll(".product-card[data-product-id]").forEach((card) => {
      const id = card.dataset.productId;
      const info = stock[id];
      const photo = card.querySelector(".product-photo");
      if (!info || !photo) return;
      photo.querySelector(".badge-selling-soon")?.remove();
      if (card.classList.contains("is-sold-out")) return;
      if (info.soldOut) {
        if (PRODUCTS[id]) PRODUCTS[id].soldOut = true;
        card.classList.add("is-sold-out");
        photo.querySelector(".add-button")?.remove();
        photo.querySelector(".product-quantity")?.remove();
        if (!photo.querySelector(".sold-out-badge")) {
          const badge = document.createElement("span");
          badge.className = "sold-out-badge";
          badge.textContent = "Sold out";
          photo.prepend(badge);
        }
        card.parentElement?.appendChild(card);
      } else if (info.lowStock) {
        const hasOtherBadge = Boolean(photo.querySelector(".badge"));
        const badge = document.createElement("span");
        badge.className = "badge badge-selling-soon" + (hasOtherBadge ? " badge-stacked" : "");
        badge.textContent = "Selling Out Soon!";
        photo.prepend(badge);
      }
    });
  } catch (_) {}
}
refreshStockBadges();
/* ---- Sticky top-centre pack filter bar (visible after scrolling past the main filter bar) ---- */
function renderStickyPackPills() {
  const mainWrap = document.getElementById("sticker-pack-filters");
  const stickyWrap = document.getElementById("sticky-pack-filters");
  if (!mainWrap || !stickyWrap) return;
  stickyWrap.innerHTML = "";
  mainWrap.querySelectorAll(".pack-pill").forEach((pill) => stickyWrap.appendChild(pill.cloneNode(true)));
}
function layoutStickyPackBar() {
  const bar = document.getElementById("sticky-pack-bar");
  const filters = document.getElementById("sticky-pack-filters");
  if (!bar || !filters) return;
  if (window.innerWidth <= 1100) { bar.style.left = ""; filters.style.maxWidth = ""; return; }
  const housing = document.getElementById("theme-housing");
  const nav = document.getElementById("float-nav");
  const housingVisible = housing && !housing.classList.contains("nav-away");
  const navVisible = nav && !nav.classList.contains("nav-away");
  const leftBound = housingVisible ? housing.getBoundingClientRect().right : 0;
  const rightBound = navVisible ? nav.getBoundingClientRect().left : window.innerWidth;
  filters.style.maxWidth = Math.max(220, rightBound - leftBound - 28) + "px";
  const barW = bar.getBoundingClientRect().width;
  const center = (leftBound + rightBound) / 2;
  bar.style.left = Math.max(leftBound + 8, center - barW / 2) + "px";
}
let stickyLayoutFrame = null;
let stickyLayoutUntil = 0;
function scheduleStickyPackLayout(durationMs = 700) {
  const start = performance.now();
  stickyLayoutUntil = Math.max(stickyLayoutUntil, start + durationMs);
  const frame = () => {
    layoutStickyPackBar();
    if (performance.now() < stickyLayoutUntil) {
      stickyLayoutFrame = requestAnimationFrame(frame);
    } else {
      stickyLayoutFrame = null;
      layoutStickyPackBar();
    }
  };
  if (!stickyLayoutFrame) stickyLayoutFrame = requestAnimationFrame(frame);
}

function updateStickyPackBar() {
  const bar = document.getElementById("sticky-pack-bar");
  const toolbar = document.querySelector(".stickers-toolbar");
  const panel = document.getElementById("panel-stickers");
  if (!bar || !toolbar || !panel) return;
  const past = !panel.hidden && toolbar.getBoundingClientRect().bottom < 0;
  bar.classList.toggle("is-visible", past);
  bar.setAttribute("aria-hidden", String(!past));
  layoutStickyPackBar();
}
(function initStickyPackBar() {
  const stickyWrap = document.getElementById("sticky-pack-filters");
  stickyWrap?.addEventListener("click", (e) => {
    const pill = e.target.closest(".pack-pill");
    if (!pill) return;
    document.querySelector(`#sticker-pack-filters .pack-pill[data-pack="${pill.dataset.pack}"]`)?.click();
  });
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; updateStickyPackBar(); });
  }, { passive: true });
  const toolbar = document.querySelector(".stickers-toolbar");
  if (toolbar && "IntersectionObserver" in window) {
    new IntersectionObserver(updateStickyPackBar, { threshold: 0 }).observe(toolbar);
  }
  window.addEventListener("resize", updateStickyPackBar, { passive: true });
  updateStickyPackBar();
})();
