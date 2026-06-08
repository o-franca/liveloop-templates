import type { SeedTemplate } from "./types";

/**
 * Wheel — paste a list of names, tap to draw a random pick. Brief
 * shuffle animation before settling, so the result feels deserved.
 * The remaining names are shown as small chips below so viewers can
 * see what's still in the pool.
 *
 * Useful for raffles, "who pays for coffee", "who goes first",
 * standup rotations, etc.
 */
const WHEEL: SeedTemplate = {
  id: "wheel",
  title: "Random pick",
  description:
    "Paste names, tap to draw. A roulette-style shuffle picks one fairly each time.",
  icon: "🎯",
  fields: [
    {
      key: "title",
      type: "text",
      label: "Title",
      default: "Who's it?",
    },
    {
      key: "names",
      type: "list",
      label: "Names",
      description: "Add as many as you like — one per row.",
      default: ["Alice", "Bob", "Carol", "David", "Elena", "Frank"],
      maxItems: 60,
      itemPlaceholder: "A name",
      addLabel: "Add a name",
    },
    {
      key: "accent",
      type: "color",
      label: "Accent color",
      default: "#FF5A1F",
    },
  ],
  build(values) {
    const title = text(values.title, "Who's it?", 80);
    const accent = color(values.accent, "#f59e0b");
    const names = lines(values.names, 60, 60);
    if (names.length === 0) {
      names.push("Add a name", "Add another");
    }
    if (names.length === 1) names.push("…");

    return `<style>
  /* Soft, warm Liveloop look. */
  html, body { margin: 0; height: 100%; overflow: hidden; background: #FFF3EA; color: #16110D; font-family: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  .orb { position: absolute; border-radius: 50%; filter: blur(48px); opacity: 0.55; pointer-events: none; }
  .o1 { width: 240px; height: 240px; background: #E8E2FF; top: -70px; left: -50px; }
  .o2 { width: 220px; height: 220px; background: #FFD0AE; bottom: -60px; right: -40px; }
  .wrap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 24px; gap: 18px; text-align: center; z-index: 1; box-sizing: border-box; }
  h1 { margin: 0; font-size: 0.72rem; letter-spacing: 0.16em; text-transform: uppercase; color: #8F857B; }
  .pick {
    font-family: "Instrument Serif", Georgia, serif; font-weight: 400;
    font-size: 2.9rem; line-height: 1.05; color: ${accent};
    min-height: 1.3em; padding: 0 0.5rem;
    transition: transform 0.12s ease; overflow-wrap: anywhere;
  }
  .pick.locked { transform: scale(1.06); }
  .spin {
    padding: 0.7rem 1.6rem; border-radius: 9999px; border: 0;
    background: #16110D; color: #F4EEE3; font-weight: 500; font-size: 0.95rem; cursor: pointer;
    transition: transform 0.12s; font-family: inherit;
  }
  .spin:active { transform: scale(0.96); }
  .spin[disabled] { opacity: 0.6; cursor: wait; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.35rem; justify-content: center; max-height: 5rem; overflow: auto; }
  .chip { padding: 0.2rem 0.6rem; border-radius: 9999px; background: #fff; border: 1px solid rgba(22,17,13,0.08); color: #5C544C; font-size: 0.72rem; }
  .chip.gone { text-decoration: line-through; opacity: 0.45; }
  .meta { font-size: 0.72rem; color: #8F857B; }
</style>
<div class="orb o1"></div>
<div class="orb o2"></div>
<div class="wrap">
  <h1>${escapeHtml(title)}</h1>
  <div class="pick" id="pick">Tap to draw</div>
  <button class="spin" id="spin">Spin</button>
  <p class="meta" id="meta"></p>
  <div class="chips" id="chips"></div>
</div>
<script>
(function(){
  var pool = ${safeJsonForScript(names)};
  var drawn = [];
  var spinning = false;
  var pick = document.getElementById('pick');
  var btn = document.getElementById('spin');
  var meta = document.getElementById('meta');
  var chipsEl = document.getElementById('chips');

  function renderChips(){
    chipsEl.innerHTML = '';
    pool.forEach(function(n){
      var c = document.createElement('span');
      c.className = 'chip' + (drawn.indexOf(n) >= 0 ? ' gone' : '');
      c.textContent = n;
      chipsEl.appendChild(c);
    });
    meta.textContent = drawn.length + ' / ' + pool.length + ' drawn';
  }

  function available(){
    return pool.filter(function(n){ return drawn.indexOf(n) < 0; });
  }

  function spin(){
    if (spinning) return;
    var rest = available();
    if (rest.length === 0) {
      drawn = [];
      renderChips();
      pick.textContent = 'Pool reset';
      pick.classList.remove('locked');
      return;
    }
    spinning = true;
    btn.disabled = true;
    pick.classList.remove('locked');
    var frames = 16 + Math.floor(Math.random() * 8);
    var delay = 50;
    var i = 0;
    function tick(){
      var sample = rest[Math.floor(Math.random() * rest.length)];
      pick.textContent = sample;
      i++;
      delay += 12;
      if (i >= frames) {
        var winner = rest[Math.floor(Math.random() * rest.length)];
        pick.textContent = winner;
        pick.classList.add('locked');
        drawn.push(winner);
        renderChips();
        spinning = false;
        btn.disabled = false;
        return;
      }
      setTimeout(tick, delay);
    }
    tick();
  }

  btn.addEventListener('click', spin);
  pick.addEventListener('click', spin);
  renderChips();
})();
</script>`;
  },
};

export default WHEEL;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

function lines(
  value: unknown,
  maxCount: number,
  maxLen: number,
): string[] {
  // Accepts a list field's string[] or a legacy newline string.
  const arr = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/\r?\n/)
      : [];
  return arr
    .map((line) => (typeof line === "string" ? line.trim() : ""))
    .filter((line) => line.length > 0)
    .slice(0, maxCount)
    .map((line) => line.slice(0, maxLen));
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
