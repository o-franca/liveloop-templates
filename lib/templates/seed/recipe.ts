import type { SeedTemplate } from "./types";

/**
 * Recipe template — non-game, non-quiz seed. Demonstrates that the
 * template kind suits practical content too: a single dish with
 * ingredients, steps, and a friendly serve count.
 *
 * Interactive: ingredients are tappable (check them off as you shop or
 * gather) and steps are tappable (mark them done as you cook, with a
 * progress bar). Both checklists persist per-viewer via
 * `window.liveloop.storage`, so closing and reopening the card keeps
 * your place.
 */
const RECIPE: SeedTemplate = {
  id: "recipe",
  title: "Recipe card",
  description:
    "An interactive recipe card. Tick off ingredients and steps as you cook.",
  icon: "🍳",
  fields: [
    {
      key: "title",
      type: "text",
      label: "Recipe name",
      default: "Bolo de bolacha",
    },
    {
      key: "servings",
      type: "text",
      label: "Serves",
      default: "8 slices",
    },
    {
      key: "ingredients",
      type: "list",
      label: "Ingredients",
      description: "Add or remove rows freely.",
      default: [
        "200g Maria biscuits",
        "200g butter",
        "200g icing sugar",
        "4 egg yolks",
        "200ml strong coffee",
        "Cocoa powder for dusting",
      ],
      maxItems: 24,
      itemPlaceholder: "e.g. 200g butter",
      addLabel: "Add ingredient",
    },
    {
      key: "steps",
      type: "list",
      label: "Steps",
      description: "Numbered automatically. Add or remove as needed.",
      default: [
        "Beat butter and sugar until pale.",
        "Whisk in egg yolks, one at a time.",
        "Dip each biscuit in coffee for ~1 second.",
        "Layer biscuits + cream; repeat 6 times.",
        "Chill for 4h. Dust with cocoa before serving.",
      ],
      maxItems: 16,
      itemPlaceholder: "Describe a step",
      addLabel: "Add step",
    },
    {
      key: "accent",
      type: "color",
      label: "Accent color",
      default: "#92400e",
    },
  ],
  build(values) {
    const title = text(values.title, "Bolo de bolacha", 120);
    const servings = text(values.servings, "8 slices", 40);
    const ingredients = lines(values.ingredients, 24, 120);
    const steps = lines(values.steps, 16, 240);
    const accent = color(values.accent, "#92400e");

    if (ingredients.length === 0) ingredients.push("Add an ingredient.");
    if (steps.length === 0) steps.push("Describe the first step.");

    const ingredientItems = ingredients
      .map(
        (line, i) =>
          `<li><button type="button" class="check" data-kind="ing" data-i="${i}" aria-pressed="false"><span class="box"></span><span class="lbl">${escapeHtml(
            line,
          )}</span></button></li>`,
      )
      .join("");
    const stepItems = steps
      .map(
        (line, i) =>
          `<li><button type="button" class="check step" data-kind="step" data-i="${i}" aria-pressed="false"><span class="num">${
            i + 1
          }</span><span class="lbl">${escapeHtml(line)}</span></button></li>`,
      )
      .join("");

    return `<style>
  html, body { background: #fffbeb; color: #1f2937; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
  .wrap { display: flex; flex-direction: column; height: 100%; padding: 1.25rem 1.25rem 1.5rem; overflow-y: auto; -webkit-overflow-scrolling: touch; }
  header { padding-bottom: 0.75rem; border-bottom: 1px dashed ${accent}33; }
  h1 { margin: 0; font-size: 1.4rem; line-height: 1.2; letter-spacing: -0.01em; color: ${accent}; }
  .serves { margin: 0.35rem 0 0; font-size: 0.78rem; letter-spacing: 0.08em; text-transform: uppercase; color: #78716c; }
  .progress { margin: 0.6rem 0 0; height: 6px; border-radius: 9999px; background: ${accent}1f; overflow: hidden; }
  .progress > span { display: block; height: 100%; width: 0%; background: ${accent}; transition: width 0.25s ease; }
  .progress-label { margin: 0.3rem 0 0; font-size: 0.72rem; color: #78716c; }
  section { padding: 0.9rem 0 0.25rem; }
  h2 { margin: 0 0 0.5rem; font-size: 0.8rem; letter-spacing: 0.12em; text-transform: uppercase; color: #78716c; font-weight: 600; }
  ul, ol { list-style: none; padding: 0; margin: 0; }
  li { border-bottom: 1px solid ${accent}14; }
  li:last-child { border-bottom: 0; }
  .check { display: flex; align-items: flex-start; gap: 0.6rem; width: 100%; padding: 0.5rem 0.15rem; background: none; border: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .check .lbl { font-size: 0.92rem; line-height: 1.45; }
  .box { flex: 0 0 auto; width: 1.15rem; height: 1.15rem; margin-top: 0.05rem; border: 2px solid ${accent}80; border-radius: 0.4rem; position: relative; transition: background 0.15s, border-color 0.15s; }
  .num { flex: 0 0 auto; width: 1.4rem; height: 1.4rem; border-radius: 9999px; background: ${accent}1f; color: ${accent}; font-size: 0.78rem; font-weight: 700; display: flex; align-items: center; justify-content: center; transition: background 0.15s, color 0.15s; }
  .check[aria-pressed="true"] .lbl { text-decoration: line-through; color: #a8a29e; }
  .check[aria-pressed="true"] .box { background: ${accent}; border-color: ${accent}; }
  .check[aria-pressed="true"] .box::after { content: ""; position: absolute; left: 0.3rem; top: 0.08rem; width: 0.3rem; height: 0.55rem; border: solid #fffbeb; border-width: 0 2px 2px 0; transform: rotate(45deg); }
  .check[aria-pressed="true"] .num { background: ${accent}; color: #fffbeb; }
  .check:active { transform: scale(0.99); }
  footer { margin-top: auto; padding-top: 0.75rem; font-size: 0.72rem; color: #a8a29e; text-align: center; }
  .done-note { color: ${accent}; font-weight: 600; }
</style>
<div class="wrap">
  <header>
    <h1>${escapeHtml(title)}</h1>
    <p class="serves">Serves · ${escapeHtml(servings)}</p>
    <div class="progress" aria-hidden="true"><span id="bar"></span></div>
    <p class="progress-label" id="plabel">Tap a step as you go.</p>
  </header>
  <section>
    <h2>Ingredients</h2>
    <ul>${ingredientItems}</ul>
  </section>
  <section>
    <h2>Steps</h2>
    <ol>${stepItems}</ol>
  </section>
  <footer id="footer">Tap ❤︎ if it worked out · Remix to share your version</footer>
</div>
<script>
(function(){
  var STEP_COUNT = ${steps.length};
  var bar = document.getElementById('bar');
  var plabel = document.getElementById('plabel');
  var footer = document.getElementById('footer');
  var buttons = Array.prototype.slice.call(document.querySelectorAll('.check'));
  var state = { ing: {}, step: {} };

  function key(btn){ return btn.getAttribute('data-kind'); }

  function render(){
    var doneSteps = 0;
    buttons.forEach(function(btn){
      var k = key(btn), i = btn.getAttribute('data-i');
      var on = !!(state[k] && state[k][i]);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (k === 'step' && on) doneSteps++;
    });
    var pct = STEP_COUNT ? Math.round(100 * doneSteps / STEP_COUNT) : 0;
    bar.style.width = pct + '%';
    if (doneSteps === 0) {
      plabel.textContent = 'Tap a step as you go.';
    } else if (doneSteps >= STEP_COUNT) {
      plabel.innerHTML = '<span class="done-note">All steps done — enjoy!</span>';
    } else {
      plabel.textContent = doneSteps + ' of ' + STEP_COUNT + ' steps done';
    }
  }

  function persist(){
    if (window.liveloop && window.liveloop.storage) {
      try { window.liveloop.storage.set(state); } catch (e) {}
    }
  }

  buttons.forEach(function(btn){
    btn.addEventListener('click', function(){
      var k = key(btn), i = btn.getAttribute('data-i');
      if (!state[k]) state[k] = {};
      state[k][i] = !state[k][i];
      render();
      persist();
    });
  });

  if (window.liveloop && window.liveloop.storage) {
    window.liveloop.storage.get().then(function(saved){
      if (saved && typeof saved === 'object') {
        if (saved.ing && typeof saved.ing === 'object') state.ing = saved.ing;
        if (saved.step && typeof saved.step === 'object') state.step = saved.step;
      }
      render();
    }, function(){ render(); });
  } else {
    render();
  }
})();
</script>`;
  },
};

export default RECIPE;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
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

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
