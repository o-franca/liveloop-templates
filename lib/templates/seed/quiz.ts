import type { SeedTemplate, QuizQuestion } from "./types";

const DEFAULT_QUESTIONS: QuizQuestion[] = [
  { q: "What is 7 × 8?", a: ["54", "56", "64"], correct: 1 },
  {
    q: "Which planet is the Red Planet?",
    a: ["Venus", "Mars", "Jupiter"],
    correct: 1,
  },
  {
    q: "How many continents are there?",
    a: ["5", "6", "7"],
    correct: 2,
  },
];

const QUIZ: SeedTemplate = {
  id: "quiz",
  title: "Quick quiz",
  description: "A multi-question quiz. Add as many questions as you like.",
  icon: "❓",
  fields: [
    {
      key: "title",
      type: "text",
      label: "Title",
      default: "Quick quiz",
    },
    {
      key: "subtitle",
      type: "text",
      label: "Subtitle",
      default: "How well do you know your stuff?",
    },
    {
      key: "questions",
      type: "quiz",
      label: "Questions",
      description: "Add questions, 2–4 options each, and mark the right one.",
      default: DEFAULT_QUESTIONS,
    },
    {
      key: "accent",
      type: "color",
      label: "Accent color",
      default: "#6B4EFE",
    },
  ],
  build(values) {
    const title = text(values.title, "Quick quiz", 100);
    const subtitle = text(values.subtitle, "", 140);
    const accent = color(values.accent, "#6B4EFE");
    const questions = quizQuestions(values.questions);
    // Always ship at least one question so the artifact isn't blank.
    const safe = questions.length > 0 ? questions : DEFAULT_QUESTIONS;

    return `<style>
  /* Soft, warm look — matches the Liveloop design system. */
  html, body { margin: 0; height: 100%; overflow: hidden; background: #FFF3EA; color: #16110D; font-family: "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif; -webkit-font-smoothing: antialiased; }
  .orb { position: absolute; border-radius: 50%; filter: blur(48px); opacity: 0.6; pointer-events: none; }
  .o1 { width: 260px; height: 260px; background: #FFD0AE; top: -80px; left: -60px; }
  .o2 { width: 220px; height: 220px; background: #E8E2FF; bottom: -60px; right: -40px; }
  .wrap { position: absolute; inset: 0; display: flex; flex-direction: column; padding: 26px 22px; z-index: 1; box-sizing: border-box; }
  .badge { display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; background: #fff; border: 1px solid rgba(22,17,13,0.08); border-radius: 9999px; padding: 6px 12px; font-size: 12px; font-weight: 500; color: ${accent}; margin-bottom: 10px; }
  .badge i { width: 6px; height: 6px; background: ${accent}; border-radius: 50%; }
  h1 { font-family: "Instrument Serif", Georgia, serif; font-weight: 400; font-size: 30px; line-height: 1.08; margin: 0 0 4px; letter-spacing: -0.01em; }
  .sub { font-size: 13px; color: #5C544C; margin: 0 0 16px; }
  .bar { height: 6px; border-radius: 99px; background: rgba(22,17,13,0.06); overflow: hidden; margin-bottom: 18px; }
  .bar i { display: block; height: 100%; width: 0%; background: linear-gradient(90deg, ${accent}, #FF5A1F); transition: width 0.35s ease; border-radius: 99px; }
  .opts { display: flex; flex-direction: column; gap: 10px; }
  .opt { background: #fff; border: 1.5px solid rgba(22,17,13,0.08); border-radius: 18px; padding: 14px 16px; cursor: pointer; display: flex; align-items: center; gap: 12px; font-size: 15px; font-weight: 500; text-align: left; transition: transform 0.12s ease, border-color 0.15s ease, background 0.15s ease; color: inherit; }
  .opt:hover { border-color: #16110D; }
  .opt:active { transform: scale(0.98); }
  .opt .k { width: 28px; height: 28px; border-radius: 8px; background: #F4EEE3; display: flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 600; color: #5C544C; font-family: "JetBrains Mono", ui-monospace, monospace; flex-shrink: 0; }
  .opt.correct { border-color: ${accent}; background: ${accent}1a; }
  .opt.correct .k { background: ${accent}; color: #fff; }
  .opt.wrong { border-color: #E14C8F; background: #FAD5E4; }
  .opt[disabled] { cursor: default; }
  .foot { margin-top: auto; display: flex; align-items: center; justify-content: space-between; font-size: 12px; color: #8F857B; padding-top: 16px; }
  .result { display: none; flex-direction: column; justify-content: center; align-items: center; text-align: center; flex: 1; }
  .result.on { display: flex; }
  .result .emoji { font-size: 64px; line-height: 1; margin-bottom: 8px; }
  .result h2 { font-family: "Instrument Serif", Georgia, serif; font-weight: 400; font-size: 42px; margin: 0 0 6px; }
  .result p { color: #5C544C; margin: 0 0 22px; max-width: 240px; }
  .result button { background: #16110D; color: #F4EEE3; border: 0; border-radius: 9999px; padding: 12px 22px; font-weight: 500; font-size: 14px; cursor: pointer; font-family: inherit; }
</style>
<div class="orb o1"></div>
<div class="orb o2"></div>
<div class="wrap" id="qWrap">
  <span class="badge"><i></i><span id="badge"></span></span>
  <h1>${escapeHtml(title)}</h1>
  ${subtitle ? `<p class="sub">${escapeHtml(subtitle)}</p>` : ""}
  <div class="bar"><i id="bar"></i></div>
  <div class="opts" id="opts"></div>
  <div class="foot"><span id="count"></span><span>tap to answer →</span></div>
</div>
<div class="wrap result" id="rWrap">
  <div class="emoji" id="rEmoji">🎉</div>
  <h2 id="rTitle"></h2>
  <p id="rText"></p>
  <button id="rBtn">Try again</button>
</div>
<script>
(function(){
  var QS = ${safeJsonForScript(safe)};
  var KEYS = ['A','B','C','D'];
  var qWrap = document.getElementById('qWrap');
  var rWrap = document.getElementById('rWrap');
  var optsEl = document.getElementById('opts');
  var badgeEl = document.getElementById('badge');
  var barEl = document.getElementById('bar');
  var countEl = document.getElementById('count');
  var i = 0, score = 0, locked = false;
  badgeEl.textContent = QS.length + (QS.length === 1 ? ' question' : '-question quiz');

  function render(){
    var item = QS[i];
    countEl.textContent = (i + 1) + ' of ' + QS.length;
    barEl.style.width = ((i + 1) / QS.length * 100) + '%';
    optsEl.innerHTML = '';
    item.a.forEach(function(optText, idx){
      var el = document.createElement('button');
      el.className = 'opt';
      el.type = 'button';
      var k = document.createElement('div'); k.className = 'k'; k.textContent = KEYS[idx] || '?';
      var label = document.createElement('div'); label.textContent = optText;
      el.appendChild(k); el.appendChild(label);
      el.addEventListener('click', function(){
        if (locked) return;
        locked = true;
        var children = optsEl.children;
        for (var j = 0; j < children.length; j++) {
          children[j].disabled = true;
          if (j === item.correct) children[j].classList.add('correct');
        }
        if (idx === item.correct) score++;
        else el.classList.add('wrong');
        setTimeout(advance, 850);
      });
      optsEl.appendChild(el);
    });
  }

  function advance(){
    i++;
    if (i >= QS.length) { finish(); return; }
    locked = false;
    render();
  }

  function finish(){
    var ratio = score / QS.length;
    var emoji = ratio >= 0.8 ? '🏆' : ratio >= 0.5 ? '👍' : '🌱';
    document.getElementById('rEmoji').textContent = emoji;
    document.getElementById('rTitle').textContent = score + ' / ' + QS.length;
    document.getElementById('rText').textContent =
      ratio >= 0.8 ? 'Nailed it.' : ratio >= 0.5 ? 'Nice — give it another go?' : 'Warm up and try again.';
    qWrap.style.display = 'none';
    rWrap.classList.add('on');
  }

  document.getElementById('rBtn').addEventListener('click', function(){
    i = 0; score = 0; locked = false;
    rWrap.classList.remove('on');
    qWrap.style.display = 'flex';
    render();
  });

  render();
})();
</script>`;
  },
};

export default QUIZ;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

/** Validate + clamp the author's question list into safe quiz data. */
function quizQuestions(value: unknown): QuizQuestion[] {
  if (!Array.isArray(value)) return [];
  const out: QuizQuestion[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const row = item as { q?: unknown; a?: unknown; correct?: unknown };
    const q = typeof row.q === "string" ? row.q.slice(0, 200) : "";
    const a = (Array.isArray(row.a) ? row.a : [])
      .filter((x): x is string => typeof x === "string")
      .map((x) => x.slice(0, 80))
      .filter((x) => x.trim().length > 0)
      .slice(0, 4);
    if (!q.trim() || a.length < 2) continue;
    let correct = typeof row.correct === "number" ? Math.floor(row.correct) : 0;
    if (correct < 0 || correct >= a.length) correct = 0;
    out.push({ q, a, correct });
    if (out.length >= 12) break;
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

/**
 * Serializes a value to JSON safe to embed in a <script> body — escapes
 * "<"/">" and the U+2028/U+2029 line separators so nothing can break out.
 */
function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll(" ", "\\u2028")
    .replaceAll(" ", "\\u2029");
}
