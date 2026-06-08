import type { SeedTemplate } from "./types";

/**
 * Spotlight — a hide-and-seek reveal. The card starts as a black
 * surface; while the viewer presses (or holds) their finger / cursor,
 * a circular spotlight follows them and reveals the image underneath.
 * When they release, the cover comes back.
 *
 * Author provides:
 *   - an image URL (any https:// host; Liveloop CSP allows img-src https:)
 *   - the spotlight radius
 *   - a hint message shown faintly until the viewer interacts
 */
const SPOTLIGHT: SeedTemplate = {
  id: "spotlight",
  title: "Spotlight reveal",
  description:
    "Hold to peek. A circular torchlight follows your finger and reveals the image underneath.",
  icon: "🔦",
  fields: [
    {
      key: "title",
      type: "text",
      label: "Title",
      default: "Hold to peek",
    },
    {
      key: "image",
      type: "text",
      label: "Image URL (https://…)",
      description:
        "Any https image — Wikipedia, Imgur, Cloudflare, your own server.",
      default:
        "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=720",
    },
    {
      key: "hint",
      type: "text",
      label: "Hint message",
      default: "Press and drag to reveal",
    },
    {
      key: "radius",
      type: "number",
      label: "Spotlight radius (px)",
      default: 110,
      min: 40,
      max: 240,
    },
  ],
  build(values) {
    const title = text(values.title, "Hold to peek", 80);
    const hint = text(values.hint, "Press and drag to reveal", 80);
    const image = safeHttpsUrl(
      values.image,
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=720",
    );
    const radius = clampNumber(values.radius, 110, 40, 240);

    return `<style>
  html, body { margin: 0; height: 100%; background: #0E0A1F; color: #F4EEE3; font-family: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif; overflow: hidden; -webkit-font-smoothing: antialiased; }
  .wrap { position: relative; width: 100%; height: 100%; user-select: none; touch-action: none; }
  .title { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); margin: 0; font-family: "Instrument Serif", Georgia, serif; font-weight: 400; font-size: 1.25rem; opacity: 0.92; z-index: 3; pointer-events: none; }
  .photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  /* Default: an opaque cover hides the image. A 0px-radius radial mask
     is degenerate (iOS Safari renders it transparent, leaking the
     image), so the mask is only applied via .on while pressing. The
     cover is a soft dark gradient instead of flat black. */
  .cover {
    position: absolute; inset: 0;
    background: radial-gradient(120% 80% at 50% 18%, #2A1D54 0%, #1B1338 45%, #0E0A1F 100%);
    --x: 50%; --y: 50%; --r: 0px;
  }
  .cover.on {
    -webkit-mask-image: radial-gradient(circle var(--r) at var(--x) var(--y), transparent 0, transparent 99%, black 100%);
    mask-image: radial-gradient(circle var(--r) at var(--x) var(--y), transparent 0, transparent 99%, black 100%);
  }
  .hint { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); display: inline-flex; align-items: center; gap: 8px; font-size: 0.9rem; letter-spacing: 0.01em; color: #F4EEE3; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.16); padding: 10px 16px; border-radius: 9999px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); pointer-events: none; z-index: 2; text-align: center; }
  .hint.hidden { opacity: 0; transition: opacity 0.25s; }
</style>
<div class="wrap" id="wrap">
  <p class="title">${escapeHtml(title)}</p>
  <img class="photo" src="${escapeAttr(image)}" alt="" referrerpolicy="no-referrer" />
  <div class="cover" id="cover"></div>
  <p class="hint" id="hint">🔦 ${escapeHtml(hint)}</p>
</div>
<script>
(function(){
  var wrap = document.getElementById('wrap');
  var cover = document.getElementById('cover');
  var hint = document.getElementById('hint');
  var RADIUS = ${radius};
  var pressing = false;

  function rect(){ return wrap.getBoundingClientRect(); }
  function setSpot(x, y, r) {
    cover.style.setProperty('--x', x + 'px');
    cover.style.setProperty('--y', y + 'px');
    cover.style.setProperty('--r', r + 'px');
  }
  function start(ev){
    pressing = true;
    hint.classList.add('hidden');
    cover.classList.add('on');
    move(ev);
  }
  function move(ev){
    if (!pressing) return;
    var r = rect();
    var p = ev.touches ? ev.touches[0] : ev;
    var x = (p.clientX || 0) - r.left;
    var y = (p.clientY || 0) - r.top;
    setSpot(x, y, RADIUS);
  }
  function end(){
    pressing = false;
    // Drop the mask entirely so the cover is solid black again.
    cover.classList.remove('on');
  }
  wrap.addEventListener('pointerdown', start);
  wrap.addEventListener('pointermove', move);
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointerleave', end);
  wrap.addEventListener('pointercancel', end);
})();
</script>`;
  },
};

export default SPOTLIGHT;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  const n =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number.parseInt(value, 10)
        : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/**
 * Accepts only well-formed https URLs. Falls back to a neutral demo
 * image otherwise — keeps the template from breaking when a viewer
 * publishes with a malformed value, and dodges javascript:/data:
 * payloads inside the src attribute.
 */
function safeHttpsUrl(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return fallback;
    return u.toString();
  } catch {
    return fallback;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value: string): string {
  return escapeHtml(value);
}
