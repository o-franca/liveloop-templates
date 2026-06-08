/**
 * Seed template contract.
 *
 * Phase 0 / M1 ships a small set of canonical templates as TypeScript
 * modules. In M5, community members can contribute their own template
 * artifacts via the standard publish flow. The seed templates migrate
 * to that system at that point (created_by = system, kind = template).
 */

export type SeedFieldType =
  | "text"
  | "number"
  | "color"
  | "select"
  | "boolean"
  /** A variable-length list of text rows the author can add/remove. */
  | "list"
  /** A single uploaded image — value is the delivery URL (or ""). */
  | "image"
  /** A variable-length list of uploaded images (delivery URLs). */
  | "imageList"
  /** A variable-length list of quiz questions (text + options + the
   *  correct option index). Value is `QuizQuestion[]`. */
  | "quiz"
  /** A variable-length list of "pick one" options (icon/photo + label +
   *  result message). Value is `ChoiceOption[]`. */
  | "choices";

/** One multiple-choice question for the `quiz` field type. */
export interface QuizQuestion {
  /** The question text. */
  q: string;
  /** Answer options (2–4). */
  a: string[];
  /** Index into `a` of the correct option. */
  correct: number;
}

/** One option for the `choices` field type ("choose one of N"). */
export interface ChoiceOption {
  /** Emoji or short text shown when there's no photo. */
  icon: string;
  /** Short option label. */
  label: string;
  /** Result message revealed when this option is picked. */
  message: string;
  /** Optional photo delivery URL — shown instead of the icon. */
  image: string;
}

export interface SeedField {
  key: string;
  type: SeedFieldType;
  label: string;
  description?: string;
  default:
    | string
    | number
    | boolean
    | ReadonlyArray<string>
    | ReadonlyArray<QuizQuestion>
    | ReadonlyArray<ChoiceOption>;
  /** Min/max for `number`. */
  min?: number;
  max?: number;
  /** Options for `select`. */
  options?: ReadonlyArray<{ value: string; label: string }>;
  /** Max items for `list` / `imageList`. */
  maxItems?: number;
  /** Per-row placeholder for `list`. */
  itemPlaceholder?: string;
  /** Label for the "add" button on `list` / `imageList`. */
  addLabel?: string;
}

export interface SeedTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;
  fields: ReadonlyArray<SeedField>;
  /**
   * Builds the final artifact code from filled-in form values.
   * The returned string is the artifact source — same shape as a
   * paste-code submission.
   */
  build: (values: Record<string, unknown>) => string;
}
