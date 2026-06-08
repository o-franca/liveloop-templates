import snake from "./snake";
import quiz from "./quiz";
import memory from "./memory";
import recipe from "./recipe";
import chooseFour from "./choose-four";
import spotlight from "./spotlight";
import wheel from "./wheel";
import groupChat from "./group-chat";
import leadCapture from "./lead-capture";
import type { SeedTemplate } from "./types";
import { appendMediaControls } from "../media-controls";

/**
 * Wraps a template so its built source ALWAYS carries the unified media
 * controls (see ../media-controls.ts). This is how the platform rule — every
 * loop with video/audio gets the chrome pause/sound/fullscreen layer + the
 * feed-wide mute — is enforced for every current AND future seed template
 * without each author having to remember it. It's a no-op for templates with
 * no media, so it's safe to apply to all of them.
 */
function withMediaControls(template: SeedTemplate): SeedTemplate {
  return {
    ...template,
    build: (values) => appendMediaControls(template.build(values)),
  };
}

/**
 * Registry of canonical seed templates.
 *
 * Breadth coverage:
 *   - Snake (arcade game)
 *   - Quick quiz (knowledge)
 *   - Memory cards (matching)
 *   - Recipe card (practical / structured content)
 *   - Choose one of four (personality quiz)
 *   - Spotlight reveal (touch-driven image reveal)
 *   - Random pick (raffle / draw)
 *   - Group chat (realtime room joined by a shared code)
 *   - Lead capture (configurable email signup card)
 *
 * Community-created templates plug into the same registry surface
 * in a later slice — when that lands, this array merges with rows
 * pulled from the DB.
 */
export const SEED_TEMPLATES: ReadonlyArray<SeedTemplate> = [
  snake,
  quiz,
  memory,
  recipe,
  chooseFour,
  spotlight,
  wheel,
  groupChat,
  leadCapture,
].map(withMediaControls);

export function findTemplate(id: string): SeedTemplate | undefined {
  return SEED_TEMPLATES.find((t) => t.id === id);
}

export type {
  SeedTemplate,
  SeedField,
  SeedFieldType,
  QuizQuestion,
  ChoiceOption,
} from "./types";
