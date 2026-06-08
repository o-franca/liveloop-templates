import type { SeedTemplate } from "./types";

/**
 * Lead capture template — a configurable signup card.
 *
 * This is the cleanest "fill in the blanks" of the lot: the creator fills
 * in the headline, supporting line, button label and success message; the
 * built artifact renders a one-field email form that submits through the
 * sanctioned `window.liveloop.captureLead({ email, label, purpose })` SDK
 * call. That's the *only* sanctioned way an artifact may collect an email
 * — a raw form would be blocked by the sandbox CSP (`form-action 'none'`)
 * and isn't wired to anything. Leads land where the loop owner can see them.
 *
 * Optional hero image (an `image` field) shows above the headline when set.
 */
const LEAD_CAPTURE: SeedTemplate = {
  id: "lead-capture",
  title: "Lead capture",
  description:
    "A signup card that collects emails. Set the headline, offer and button — leads go to you.",
  icon: "✉️",
  fields: [
    {
      key: "headline",
      type: "text",
      label: "Headline",
      default: "Join the waitlist",
    },
    {
      key: "subtext",
      type: "text",
      label: "Supporting line",
      description: "One sentence on what they get.",
      default: "Be the first to know when we launch. No spam, ever.",
    },
    {
      key: "buttonLabel",
      type: "text",
      label: "Button label",
      default: "Notify me",
    },
    {
      key: "successMessage",
      type: "text",
      label: "Success message",
      description: "Shown after they sign up.",
      default: "You're on the list! 🎉 We'll be in touch.",
    },
    {
      key: "purpose",
      type: "text",
      label: "What's this for? (internal)",
      description:
        "A short note stored with each lead so you remember the campaign. Not shown to signups.",
      default: "Waitlist signup",
    },
    {
      key: "image",
      type: "image",
      label: "Hero image (optional)",
      default: "",
    },
    {
      key: "accent",
      type: "color",
      label: "Accent color",
      default: "#7c3aed",
    },
  ],
  build(values) {
    const headline = text(values.headline, "Join the waitlist", 80);
    const subtext = text(
      values.subtext,
      "Be the first to know when we launch. No spam, ever.",
      200,
    );
    const buttonLabel = text(values.buttonLabel, "Notify me", 32);
    const successMessage = text(
      values.successMessage,
      "You're on the list! 🎉 We'll be in touch.",
      160,
    );
    const purpose = text(values.purpose, "Waitlist signup", 80);
    const accent = color(values.accent, "#7c3aed");
    const image = url(values.image);

    const hero = image
      ? `<img class="hero" src="${escapeHtml(image)}" alt="">`
      : "";

    return `<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { height: 100%; }
  body { margin: 0; background: #fffbeb; color: #1c1917; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
  .wrap { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 1.6rem; text-align: center; }
  .hero { width: 100%; max-width: 16rem; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 1rem; margin-bottom: 1.1rem; box-shadow: 0 8px 24px ${accent}26; }
  h1 { margin: 0; font-size: 1.7rem; line-height: 1.15; letter-spacing: -0.02em; }
  .sub { margin: 0.6rem 0 1.3rem; font-size: 0.95rem; color: #57534e; line-height: 1.5; max-width: 20rem; }
  form { width: 100%; max-width: 19rem; display: flex; flex-direction: column; gap: 0.6rem; }
  input { width: 100%; padding: 0.8rem 0.9rem; font-size: 1rem; border: 1.5px solid ${accent}40; border-radius: 0.8rem; background: #fff; color: inherit; text-align: center; }
  input:focus { outline: none; border-color: ${accent}; }
  button { width: 100%; padding: 0.85rem; font-size: 1rem; font-weight: 700; color: #fff; background: ${accent}; border: 0; border-radius: 0.8rem; cursor: pointer; }
  button:disabled { opacity: 0.6; cursor: default; }
  .note { min-height: 1.1rem; margin: 0.7rem 0 0; font-size: 0.85rem; }
  .note.err { color: #dc2626; }
  .done { display: none; flex-direction: column; align-items: center; gap: 0.6rem; }
  .done.on { display: flex; }
  .done .tick { width: 3.2rem; height: 3.2rem; border-radius: 9999px; background: ${accent}; color: #fff; font-size: 1.6rem; display: flex; align-items: center; justify-content: center; }
  .done p { margin: 0; font-size: 1.05rem; line-height: 1.45; max-width: 18rem; }
  .hidden { display: none !important; }
</style>
<div class="wrap">
  <div id="card">
    ${hero}
    <h1>${escapeHtml(headline)}</h1>
    <p class="sub">${escapeHtml(subtext)}</p>
    <form id="form">
      <input id="email" type="email" inputmode="email" autocomplete="email" placeholder="you@email.com" required>
      <button type="submit" id="submit">${escapeHtml(buttonLabel)}</button>
    </form>
    <p class="note" id="note" aria-live="polite"></p>
  </div>
  <div class="done" id="done">
    <div class="tick">✓</div>
    <p>${escapeHtml(successMessage)}</p>
  </div>
</div>
<script>
(function(){
  var card = document.getElementById('card');
  var done = document.getElementById('done');
  var form = document.getElementById('form');
  var email = document.getElementById('email');
  var submit = document.getElementById('submit');
  var note = document.getElementById('note');
  var LABEL = ${js(headline)};
  var PURPOSE = ${js(purpose)};

  function fail(msg){ note.textContent = msg; note.className = 'note err'; }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    var value = (email.value || '').trim();
    if (value.indexOf('@') === -1 || value.indexOf('.') === -1) {
      fail('Please enter a valid email.');
      email.focus();
      return;
    }
    if (!(window.liveloop && window.liveloop.captureLead)) {
      fail('Signups go live once this loop is published.');
      return;
    }
    note.textContent = '';
    submit.disabled = true;
    var prev = submit.textContent;
    submit.textContent = 'Sending…';
    window.liveloop.captureLead({ email: value, label: LABEL, purpose: PURPOSE }).then(function(res){
      if (res && res.ok) {
        card.className = 'hidden';
        done.className = 'done on';
      } else {
        submit.disabled = false;
        submit.textContent = prev;
        fail((res && res.error) || 'Something went wrong. Try again.');
      }
    }, function(){
      submit.disabled = false;
      submit.textContent = prev;
      fail('Something went wrong. Try again.');
    });
  });
})();
</script>`;
  },
};

export default LEAD_CAPTURE;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function color(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

/** An image field's delivery URL — only http(s) or data:image allowed. */
function url(value: unknown): string {
  if (typeof value !== "string") return "";
  const v = value.trim();
  if (/^https?:\/\//i.test(v) || /^data:image\//i.test(v)) return v.slice(0, 4000);
  return "";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** JSON literal safe to embed inside a `<script>` block: neutralises
 *  `</script>` and `<!--` so author text can't break out of the tag. */
function js(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}
