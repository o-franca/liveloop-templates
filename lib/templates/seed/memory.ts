import type { SeedTemplate } from "./types";

const MEMORY: SeedTemplate = {
  id: "memory",
  title: "Memory cards",
  description: "Flip cards to find matching pairs. Customize the emoji set.",
  icon: "🃏",
  fields: [
    {
      key: "title",
      type: "text",
      label: "Title",
      default: "Memory",
    },
    {
      key: "emojis",
      type: "text",
      label: "Emojis (space-separated, 4-8)",
      description:
        "Each emoji becomes a pair. We use the first 6 if you provide more.",
      default: "🌟 🌈 🍕 🎲 🦊 🚀",
    },
    {
      key: "images",
      type: "imageList",
      label: "Photos (optional)",
      description:
        "Each photo becomes a pair; emojis fill the remaining slots (up to 6 pairs).",
      default: [],
      maxItems: 6,
    },
    {
      key: "background",
      type: "color",
      label: "Background",
      default: "#fef9c3",
    },
    {
      key: "cardColor",
      type: "color",
      label: "Card color",
      default: "#fde047",
    },
  ],
  build(values) {
    const title = text(values.title, "Memory", 100);
    const emojiInput = text(values.emojis, "🌟 🌈 🍕 🎲 🦊 🚀", 200);
    // Strip any HTML-significant characters from emoji tokens so user
    // input cannot break out of the embedded <script> block.
    const emojis = emojiInput
      .split(/\s+/)
      .map((s) => s.replace(/[<>&"'`/\\]/g, ""))
      .filter((s) => s.length > 0 && s.length <= 8)
      .slice(0, 6);
    const background = color(values.background, "#fef9c3");
    const cardColor = color(values.cardColor, "#fde047");
    // Mix photos + emojis: every uploaded photo becomes a pair (even a
    // single one), then emojis fill the remaining slots, capped at 6
    // pairs. No photos → all emojis, exactly as before. We also pad to a
    // minimum of 4 pairs so the grid always has something to play.
    const images = imageList(values.images);
    const faces = [...images, ...emojis].slice(0, 6);
    while (faces.length < 4) faces.push("⭐");

    return `<style>
  html, body { background: ${background}; color: #111; font-family: system-ui, sans-serif; }
  .wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; gap: 0.75rem; padding: 1rem; }
  h1 { margin: 0; font-size: 0.875rem; letter-spacing: 0.15em; text-transform: uppercase; color: #71717a; font-weight: 600; }
  .grid { display: grid; gap: 0.5rem; }
  /* Cards are real <button>s (reliable tap target) with the native
     button chrome reset away. A face-down card is genuinely empty —
     the emoji text is only added when flipped. The old approach hid
     the emoji with color:transparent and revealed it by switching the
     color back, which did not repaint emoji glyphs on mobile Safari
     (flipped cards showed blank white). */
  .card { appearance: none; -webkit-appearance: none; border: 0; margin: 0; padding: 0; font-family: inherit; color: inherit; aspect-ratio: 1; display: flex; align-items: center; justify-content: center; border-radius: 0.5rem; background: ${cardColor}; font-size: 1.5rem; line-height: 1; cursor: pointer; user-select: none; -webkit-user-select: none; touch-action: manipulation; transition: background-color 0.15s; }
  .card.flipped { background: #fff; }
  .card .face-img { width: 82%; height: 82%; object-fit: cover; border-radius: 0.35rem; }
  .card.matched { background: #86efac; cursor: default; }
  .status { font-size: 0.875rem; color: #52525b; }
  .again { padding: 0.5rem 1rem; border-radius: 9999px; border: 0; background: #18181b; color: white; font-weight: 500; cursor: pointer; display: none; }
  .again.visible { display: inline-block; }
</style>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <div class="grid" id="grid"></div>
  <div class="status" id="status">Tap a card to begin</div>
  <button class="again" id="again">Play again</button>
</div>
<script>
(function(){
  var pairs = ${safeJsonForScript(faces)};
  function isImg(v){ return typeof v === 'string' && v.indexOf('https://') === 0; }
  function setFace(card, v){
    if (isImg(v)) {
      var img = document.createElement('img');
      img.src = v; img.alt = ''; img.className = 'face-img';
      card.innerHTML = ''; card.appendChild(img);
    } else { card.textContent = v; }
  }
  function clearFace(card){ card.innerHTML = ''; }
  var grid = document.getElementById('grid');
  var statusEl = document.getElementById('status');
  var againBtn = document.getElementById('again');
  var deck, flipped, matched, moves;

  // Tap handling via pointer events instead of 'click'. Inside the
  // scroll-snap feed on mobile, the browser frequently classifies a
  // touch on a small target as a scroll and never synthesizes the
  // 'click' — so cards looked dead. pointerdown/up fire regardless;
  // we just confirm the finger barely moved (a tap, not a drag) and
  // bail on pointercancel (the browser took the gesture for scroll).
  function onTap(el, handler) {
    var sx = 0, sy = 0, armed = false;
    el.addEventListener('pointerdown', function(e){
      armed = true; sx = e.clientX; sy = e.clientY;
    });
    el.addEventListener('pointercancel', function(){ armed = false; });
    el.addEventListener('pointerup', function(e){
      if (!armed) return;
      armed = false;
      if (Math.abs(e.clientX - sx) < 14 && Math.abs(e.clientY - sy) < 14) {
        handler();
      }
    });
  }

  function setup() {
    deck = pairs.concat(pairs).sort(function(){ return Math.random() - 0.5; });
    flipped = [];
    matched = 0;
    moves = 0;
    var cols = pairs.length <= 4 ? 4 : 4;
    grid.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
    grid.style.width = 'min(70vmin, 320px)';
    grid.innerHTML = '';
    deck.forEach(function(emoji, i){
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.dataset.idx = i;
      card.dataset.emoji = emoji;
      // Face-down: empty. The emoji is added on flip (see flip()).
      card.textContent = '';
      onTap(card, function(){ flip(card); });
      grid.appendChild(card);
    });
    statusEl.textContent = 'Tap a card to begin';
    againBtn.classList.remove('visible');
  }

  function flip(card) {
    if (card.classList.contains('flipped') || card.classList.contains('matched')) return;
    if (flipped.length >= 2) return;
    card.classList.add('flipped');
    setFace(card, card.dataset.emoji);
    flipped.push(card);
    if (flipped.length === 2) {
      moves++;
      var a = flipped[0], b = flipped[1];
      if (a.dataset.emoji === b.dataset.emoji) {
        a.classList.add('matched');
        b.classList.add('matched');
        matched += 2;
        flipped = [];
        if (matched === deck.length) {
          statusEl.textContent = '✓ Cleared in ' + moves + ' moves';
          againBtn.classList.add('visible');
        }
      } else {
        setTimeout(function(){
          a.classList.remove('flipped');
          b.classList.remove('flipped');
          clearFace(a);
          clearFace(b);
          flipped = [];
        }, 700);
      }
    }
  }

  onTap(againBtn, setup);
  setup();
})();
</script>`;
  },
};

export default MEMORY;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

function imageList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (v): v is string =>
        typeof v === "string" && /^https:\/\/[^\s'"<>]+$/.test(v),
    )
    .slice(0, 6);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Serializes a value to JSON safe to embed in a <script> body.
 * Replaces "<" and ">" with their \uXXXX escapes so that "</script>"
 * cannot terminate the parent block.
 */
function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll(" ", "\\u2028")
    .replaceAll(" ", "\\u2029");
}
