import type { SeedTemplate } from "./types";

/**
 * Group Chat template — the first *realtime* seed.
 *
 * Everyone who opens the published loop and enters the **same room code**
 * lands in the same live room. The realtime channel is namespaced
 * `rt:<artifactId>:<roomCode>` by the relay, so a room code scopes a
 * private sub-room *within* this one loop — share the code with friends
 * and they chat together; a different code is a different room.
 *
 * The "fill in the blanks" the creator customises are cosmetic + config:
 * room name, emoji, welcome line, an optional pre-filled code (so friends
 * just tap Join), accent colour, and the quick-reaction emojis. The chat
 * itself runs entirely on `window.liveloop.realtime` (join / send /
 * onMessage / onPlayers). Broadcast is `self:false`, so a sender echoes
 * its own message locally (handled below).
 *
 * Messages are rendered with `textContent` (never innerHTML), so a
 * participant cannot inject markup into anyone else's view.
 */
const GROUP_CHAT: SeedTemplate = {
  id: "group-chat",
  title: "Group chat",
  description:
    "A live room your friends join with a shared code. Real-time messages, who's online, and quick reactions.",
  icon: "💬",
  fields: [
    {
      key: "roomName",
      type: "text",
      label: "Room name",
      default: "Trip Squad",
    },
    {
      key: "emoji",
      type: "text",
      label: "Room emoji",
      description: "Shown in the title bar.",
      default: "💬",
    },
    {
      key: "welcome",
      type: "text",
      label: "Welcome message",
      description: "Greets people on the join screen.",
      default: "Welcome! Drop your name and say hi 👋",
    },
    {
      key: "defaultCode",
      type: "text",
      label: "Room code",
      description:
        "Friends who enter this code share a room. Pre-fill it so they just tap Join — or leave blank to make everyone type one.",
      default: "squad",
    },
    {
      key: "accent",
      type: "color",
      label: "Accent color",
      default: "#7c3aed",
    },
    {
      key: "reactions",
      type: "list",
      label: "Quick reactions",
      description: "One-tap emoji. Add or remove freely.",
      default: ["👍", "😂", "❤️", "🔥", "🎉"],
      maxItems: 8,
      itemPlaceholder: "e.g. 🎉",
      addLabel: "Add reaction",
    },
  ],
  build(values) {
    const roomName = text(values.roomName, "Trip Squad", 40);
    const emoji = text(values.emoji, "💬", 4) || "💬";
    const welcome = text(values.welcome, "Welcome! Drop your name and say hi 👋", 140);
    const defaultCode = text(values.defaultCode, "squad", 24)
      .replace(/[^A-Za-z0-9_-]/g, "")
      .slice(0, 24);
    const accent = color(values.accent, "#7c3aed");
    const reactions = lines(values.reactions, 8, 8);
    if (reactions.length === 0) reactions.push("👍", "❤️");

    const reactionButtons = reactions
      .map(
        (emo) =>
          `<button type="button" class="react" data-emo="${escapeHtml(
            emo,
          )}">${escapeHtml(emo)}</button>`,
      )
      .join("");

    return `<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body { height: 100%; }
  body { margin: 0; background: #fffbeb; color: #1c1917; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
  .screen { position: absolute; inset: 0; display: flex; flex-direction: column; }
  /* ---- Join gate ---- */
  .gate { align-items: center; justify-content: center; padding: 1.5rem; text-align: center; }
  .gate .emoji { font-size: 2.6rem; line-height: 1; }
  .gate h1 { margin: 0.6rem 0 0; font-size: 1.5rem; letter-spacing: -0.01em; }
  .gate .welcome { margin: 0.4rem 0 1.2rem; font-size: 0.92rem; color: #57534e; line-height: 1.45; }
  .field { display: block; text-align: left; margin: 0 auto 0.7rem; max-width: 18rem; }
  .field span { display: block; font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase; color: #78716c; margin-bottom: 0.25rem; }
  .field input { width: 100%; padding: 0.7rem 0.8rem; font-size: 1rem; border: 1.5px solid ${accent}40; border-radius: 0.7rem; background: #fff; color: inherit; }
  .field input:focus { outline: none; border-color: ${accent}; }
  .cta { width: 100%; max-width: 18rem; margin: 0.4rem auto 0; padding: 0.8rem; font-size: 1rem; font-weight: 700; color: #fff; background: ${accent}; border: 0; border-radius: 0.8rem; cursor: pointer; }
  .cta:disabled { opacity: 0.6; cursor: default; }
  .err { min-height: 1.1rem; margin: 0.6rem 0 0; font-size: 0.82rem; color: #dc2626; }
  /* ---- Room ---- */
  .room { display: none; }
  .room.on { display: flex; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.7rem 0.9rem; border-bottom: 1px solid ${accent}1f; background: ${accent}0d; }
  .bar .title { font-weight: 700; font-size: 0.98rem; }
  .bar .online { font-size: 0.74rem; color: ${accent}; font-weight: 600; white-space: nowrap; }
  .log { flex: 1; list-style: none; margin: 0; padding: 0.8rem; overflow-y: auto; -webkit-overflow-scrolling: touch; display: flex; flex-direction: column; gap: 0.45rem; }
  .m { max-width: 82%; align-self: flex-start; }
  .m.mine { align-self: flex-end; text-align: right; }
  .m .who { display: block; font-size: 0.68rem; color: #a8a29e; margin: 0 0.3rem 0.1rem; }
  .m .bubble { display: inline-block; padding: 0.5rem 0.7rem; border-radius: 1rem; background: #f5f5f4; font-size: 0.95rem; line-height: 1.35; word-break: break-word; white-space: pre-wrap; text-align: left; }
  .m.mine .bubble { background: ${accent}; color: #fff; }
  .m.sys { align-self: center; max-width: 90%; }
  .m.sys .bubble { background: transparent; color: #a8a29e; font-size: 0.78rem; padding: 0.1rem; }
  .reactions { display: flex; gap: 0.3rem; padding: 0.4rem 0.8rem; overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .react { flex: 0 0 auto; padding: 0.25rem 0.55rem; font-size: 1.15rem; line-height: 1; background: #f5f5f4; border: 0; border-radius: 9999px; cursor: pointer; }
  .react:active { transform: scale(0.92); }
  .composer { display: flex; gap: 0.5rem; padding: 0.6rem 0.8rem 0.85rem; border-top: 1px solid ${accent}1f; }
  .composer input { flex: 1; padding: 0.65rem 0.8rem; font-size: 1rem; border: 1.5px solid ${accent}40; border-radius: 9999px; background: #fff; color: inherit; }
  .composer input:focus { outline: none; border-color: ${accent}; }
  .composer button { flex: 0 0 auto; padding: 0 1rem; font-weight: 700; color: #fff; background: ${accent}; border: 0; border-radius: 9999px; cursor: pointer; }
</style>
<div class="screen gate" id="gate">
  <div>
    <div class="emoji">${escapeHtml(emoji)}</div>
    <h1>${escapeHtml(roomName)}</h1>
    <p class="welcome">${escapeHtml(welcome)}</p>
    <label class="field"><span>Your name</span><input id="name" maxlength="24" placeholder="e.g. Alex" autocomplete="off"></label>
    <label class="field"><span>Room code</span><input id="code" maxlength="24" placeholder="e.g. squad" autocomplete="off"></label>
    <button class="cta" id="join">Join chat</button>
    <p class="err" id="gateErr"></p>
  </div>
</div>
<div class="screen room" id="room">
  <div class="bar">
    <span class="title">${escapeHtml(emoji)} ${escapeHtml(roomName)}</span>
    <span class="online" id="online">connecting…</span>
  </div>
  <ul class="log" id="log"></ul>
  <div class="reactions">${reactionButtons}</div>
  <form class="composer" id="composer">
    <input id="msg" maxlength="280" placeholder="Message…" autocomplete="off">
    <button type="submit">Send</button>
  </form>
</div>
<script>
(function(){
  var RT = window.liveloop && window.liveloop.realtime;
  var DEFAULT_CODE = ${JSON.stringify(defaultCode)};
  var gate = document.getElementById('gate');
  var room = document.getElementById('room');
  var nameIn = document.getElementById('name');
  var codeIn = document.getElementById('code');
  var joinBtn = document.getElementById('join');
  var gateErr = document.getElementById('gateErr');
  var log = document.getElementById('log');
  var online = document.getElementById('online');
  var msgIn = document.getElementById('msg');
  var composer = document.getElementById('composer');
  var myName = '';

  codeIn.value = DEFAULT_CODE;

  if (!RT) {
    gateErr.textContent = 'Live chat runs once this loop is published.';
    joinBtn.disabled = true;
  }

  function add(name, body, kind){
    var li = document.createElement('li');
    li.className = 'm' + (kind ? ' ' + kind : '');
    if (kind !== 'sys') {
      var who = document.createElement('span');
      who.className = 'who';
      who.textContent = name || 'Someone';
      li.appendChild(who);
    }
    var bubble = document.createElement('span');
    bubble.className = 'bubble';
    bubble.textContent = body;
    li.appendChild(bubble);
    log.appendChild(li);
    log.scrollTop = log.scrollHeight;
  }

  function setOnline(n){
    online.textContent = (n || 0) + ' online';
  }

  function doJoin(){
    if (!RT) return;
    myName = (nameIn.value || '').trim().slice(0, 24);
    if (!myName) { gateErr.textContent = 'Enter your name to join.'; nameIn.focus(); return; }
    var code = ((codeIn.value || '').trim() || 'main').slice(0, 24);
    joinBtn.disabled = true; joinBtn.textContent = 'Joining…';
    RT.join(code).then(function(res){
      if (!res || !res.ok) {
        gateErr.textContent = (res && res.error) || 'Could not join the room.';
        joinBtn.disabled = false; joinBtn.textContent = 'Join chat';
        return;
      }
      gate.style.display = 'none';
      room.className = 'screen room on';
      setOnline((res.players && res.players.length) || 1);
      add('', 'You joined as ' + myName, 'sys');
      msgIn.focus();
    }, function(){
      gateErr.textContent = 'Could not join the room.';
      joinBtn.disabled = false; joinBtn.textContent = 'Join chat';
    });
  }

  function sendMsg(body){
    if (!RT || !body) return;
    add(myName, body, 'mine');       // echo locally — broadcast is self:false
    RT.send({ name: myName, text: body });
  }

  joinBtn.addEventListener('click', doJoin);
  codeIn.addEventListener('keydown', function(e){ if (e.key === 'Enter') doJoin(); });
  nameIn.addEventListener('keydown', function(e){ if (e.key === 'Enter') { e.preventDefault(); codeIn.focus(); } });

  composer.addEventListener('submit', function(e){
    e.preventDefault();
    var body = (msgIn.value || '').trim().slice(0, 280);
    if (!body) return;
    msgIn.value = '';
    sendMsg(body);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.react'), function(btn){
    btn.addEventListener('click', function(){ sendMsg(btn.getAttribute('data-emo')); });
  });

  if (RT) {
    RT.onMessage(function(evt){
      var d = evt && evt.data;
      if (!d || typeof d !== 'object') return;
      add(String(d.name || 'Someone').slice(0, 24), String(d.text || '').slice(0, 280), '');
    });
    RT.onPlayers(function(ids){ setOnline((ids && ids.length) || 0); });
  }
})();
</script>`;
  },
};

export default GROUP_CHAT;

function text(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== "string") return fallback;
  return value.slice(0, maxLen);
}

function lines(value: unknown, maxCount: number, maxLen: number): string[] {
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
