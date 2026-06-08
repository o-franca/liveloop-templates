/**
 * Unified media controls for templates.
 *
 * PLATFORM RULE: every loop that plays video or audio must be driven by the
 * platform's chrome control layer (pause + sound + fullscreen) and honor the
 * feed-wide mute, so sound carries from one loop to the next and a loop pauses
 * when the viewer scrolls away. See ArtifactContainer + window.liveloop
 * (declareMedia / onMute / onPause) in src/lib/sandbox/sdk.ts.
 *
 * Templates are hand-authored HTML, so we can't rely on every author wiring
 * this. Instead the seed-template registry appends `LIVELOOP_MEDIA_AUTOWIRE`
 * to EVERY template build (see ./seed/index.ts), and prepareArtifactBody does
 * the same for community templates. The snippet is a no-op for templates with
 * no media (it scans, finds nothing, returns), so it's safe to add everywhere.
 *
 * Any `<video>` / `<audio>` element a template includes is then automatically:
 *   - declared to the chrome (so the pause/sound buttons appear),
 *   - started from the feed-wide mute preference,
 *   - muted/unmuted with the feed (onMute) — sound carries across loops,
 *   - paused/resumed by the chrome pause button (onPause).
 *
 * Excluded from auto-wiring:
 *   - elements whose id starts with `ll-` (platform-managed background video
 *     `#ll-bgv` / music `#ll-bgm`, which wire themselves), and
 *   - elements marked `data-ll-unmanaged` (an explicit author opt-out).
 *
 * Limitation: continuous Web Audio (AudioContext) has no media element to
 * scan, so it isn't auto-wired — a template using it for ONGOING sound must
 * call window.liveloop.declareMedia + onMute itself. Short tap-triggered Web
 * Audio SFX are exempt from the rule (they don't need a mute control).
 */

/** Idempotency marker — kept inside the snippet so a double-append is a no-op. */
export const MEDIA_CONTROLS_MARKER = "ll-media-controls";

/**
 * A self-contained `<script>` that auto-wires a template's `<video>`/`<audio>`
 * elements to the platform chrome controls. Inert when there is no media.
 */
export const LIVELOOP_MEDIA_AUTOWIRE = `
<script>/*${MEDIA_CONTROLS_MARKER}*/
(function(){
  function wire(){
    var ll = window.liveloop; if(!ll || !ll.declareMedia) return;
    var nodes = [].slice.call(document.querySelectorAll('video,audio')).filter(function(el){
      return !(el.id && el.id.indexOf('ll-')===0) && !el.hasAttribute('data-ll-unmanaged');
    });
    if(!nodes.length) return;
    var hasVideo = nodes.some(function(el){ return el.tagName==='VIDEO'; });
    ll.declareMedia({ sound:true, playback:hasVideo });
    var paused=false;
    function play(el){ try{ var p=el.play&&el.play(); if(p&&p.catch)p.catch(function(){}); }catch(e){} }
    function applyMuted(m){ nodes.forEach(function(el){ try{ el.muted=m; }catch(e){} if(!m&&!paused) play(el); }); }
    function applyPaused(p){ paused=p; nodes.forEach(function(el){ try{ if(p){ el.pause&&el.pause(); } else { play(el); } }catch(e){} }); }
    applyMuted(!!ll.muted);
    if(ll.onMute) ll.onMute(applyMuted);
    if(ll.onPause) ll.onPause(applyPaused);
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', wire); } else { wire(); }
})();
</script>`;

/**
 * Appends the media auto-wire to a template's artifact source. Idempotent:
 * if the snippet is already present (e.g. a seed build that was then re-run
 * through prepareArtifactBody), it returns the source unchanged.
 */
export function appendMediaControls(source: string): string {
  if (typeof source !== "string" || source.length === 0) return source;
  if (source.includes(MEDIA_CONTROLS_MARKER)) return source;
  return source + LIVELOOP_MEDIA_AUTOWIRE;
}
