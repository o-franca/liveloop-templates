import type { SeedTemplate, ChoiceOption } from "./types";

/**
 * "Choose one" — the viewer picks one of several cards (emoji or photo +
 * label) and reads the result message the author wrote for it. Great for
 * "Which X are you?" posts. Soft, warm Liveloop look.
 */
const DEFAULT_CHOICES: ChoiceOption[] = [
  {
    icon: "🌅",
    label: "Sunrise",
    message:
      "Early riser. You start the day before the day knows it's started.",
    image: "",
  },
  {
    icon: "🌊",
    label: "Ocean",
    message: "Calm on the surface, depth underneath. You read rooms.",
    image: "",
  },
  {
    icon: "🔥",
    label: "Fire",
    message: "Direct, intense, contagious. People follow your energy.",
    image: "",
  },
  {
    icon: "🌲",
    label: "Forest",
    message: "Quiet, rooted, alive. You give people somewhere to land.",
    image: "",
  },
];

const CHOOSE_FOUR: SeedTemplate = {
  id: "choose-four",
  title: "Choose one",
  description: "Pick a card, reveal your result. Add 2–6 options.",
  icon: "🎴",
  fields: [
    { key: "title", type: "text", label: "Title", default: "Which one are you?" },
    { key: "prompt", type: "text", label: "Prompt", default: "Pick one" },
    {
      key: "choices",
      type: "choices",
      label: "Options",
      description:
        "Each option is a card with an emoji or photo, a label, and the result message it reveals.",
      default: DEFAULT_CHOICES,
    },
    { key: "accent", type: "color", label: "Accent color", default: "#6B4EFE" },
  ],
  build(values) {
    const title = text(values.title, "Which one are you?", 80);
    const prompt = text(values.prompt, "Pick one", 80);
    const accent = color(values.accent, "#6B4EFE");
    const opts = choices(values.choices);
    const safe = opts.length >= 2 ? opts : DEFAULT_CHOICES;

    return `<style>
  /* Soft, warm Liveloop look. */
  html, body { margin: 0; height: 100%; overflow: hidden; background: #FFF3EA; color: #16110D; font-family: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  .orb { position: absolute; border-radius: 50%; filter: blur(48px); opacity: 0.55; pointer-events: none; }
  .o1 { width: 240px; height: 240px; background: #E8E2FF; top: -70px; left: -50px; }
  .o2 { width: 220px; height: 220px; background: #FFD0AE; bottom: -60px; right: -40px; }
  .wrap { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 24px 20px; gap: 12px; z-index: 1; box-sizing: border-box; }
  h1 { font-family: "Instrument Serif", Georgia, serif; font-weight: 400; font-size: 28px; line-height: 1.05; margin: 0; text-align: center; letter-spacing: -0.01em; }
  .prompt { margin: 0; text-align: center; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: #8F857B; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; flex: 1; min-height: 0; }
  .card { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; border-radius: 18px; border: 1.5px solid rgba(22,17,13,0.08); background: #fff; cursor: pointer; padding: 12px; min-height: 0; transition: transform 0.18s ease, opacity 0.25s ease, border-color 0.18s, background 0.18s; appearance: none; font: inherit; color: inherit; }
  .card:hover { border-color: #16110D; }
  .card:active { transform: scale(0.97); }
  .card .ic { font-size: 2.4rem; line-height: 1; }
  .card .ic-img { width: 3.2rem; height: 3.2rem; object-fit: cover; border-radius: 12px; }
  .card .lb { font-size: 0.92rem; font-weight: 500; text-align: center; }
  .grid.picked .card { opacity: 0.35; pointer-events: none; }
  .grid.picked .card.win { opacity: 1; border-color: ${accent}; background: ${accent}14; transform: translateY(-2px); }
  .result { display: none; padding: 14px 16px; border-radius: 16px; background: ${accent}; color: #fff; line-height: 1.45; font-size: 0.96rem; }
  .result.show { display: block; }
  .again { display: none; padding: 11px 20px; border-radius: 9999px; border: 0; background: #16110D; color: #F4EEE3; font-weight: 500; cursor: pointer; font-size: 0.85rem; align-self: center; font-family: inherit; }
  .again.show { display: inline-block; }
</style>
<div class="orb o1"></div>
<div class="orb o2"></div>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <p class="prompt">${escapeHtml(prompt)}</p>
  <div class="grid" id="grid">
    ${safe
      .map(
        (o, i) => `
    <button class="card" type="button" data-i="${i}">
      ${
        o.image
          ? `<img class="ic-img" src="${escapeHtml(o.image)}" alt="" />`
          : `<span class="ic">${escapeHtml(o.icon || "✨")}</span>`
      }
      <span class="lb">${escapeHtml(o.label)}</span>
    </button>`,
      )
      .join("")}
  </div>
  <div class="result" id="result"></div>
  <button class="again" id="again" type="button">Try again</button>
</div>
<script>
(function(){
  var msgs = ${safeJsonForScript(safe.map((o) => o.message))};
  var grid = document.getElementById('grid');
  var result = document.getElementById('result');
  var again = document.getElementById('again');
  grid.querySelectorAll('.card').forEach(function(btn){
    btn.addEventListener('click', function(){
      if (grid.classList.contains('picked')) return;
      var i = parseInt(btn.getAttribute('data-i'), 10);
      btn.classList.add('win');
      grid.classList.add('picked');
      result.textContent = msgs[i] || '';
      result.classList.add('show');
      again.classList.add('show');
    });
  });
  again.addEventListener('click', function(){
    grid.classList.remove('picked');
    grid.querySelectorAll('.card').forEach(function(b){ b.classList.remove('win'); });
    result.classList.remove('show');
    result.textContent = '';
    again.classList.remove('show');
  });
})();
</script>`;
  },
};

export default CHOOSE_FOUR;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

/** Validate + clamp the author's option list (2–6 cards). */
function choices(value: unknown): ChoiceOption[] {
  if (!Array.isArray(value)) return [];
  const out: ChoiceOption[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<ChoiceOption>;
    const label = typeof row.label === "string" ? row.label.slice(0, 40) : "";
    const icon = typeof row.icon === "string" ? row.icon.slice(0, 8) : "";
    const message =
      typeof row.message === "string" ? row.message.slice(0, 280) : "";
    const image =
      typeof row.image === "string" && /^https:\/\/[^\s'"<>]+$/.test(row.image)
        ? row.image
        : "";
    // A card needs at least a label or some visual.
    if (!label.trim() && !icon.trim() && !image) continue;
    out.push({ icon, label, message, image });
    if (out.length >= 6) break;
  }
  return out;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll(" ", "\\u2028")
    .replaceAll(" ", "\\u2029");
}
