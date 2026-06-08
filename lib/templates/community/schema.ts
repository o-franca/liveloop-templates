/**
 * Schema for community-authored templates.
 *
 * A community template is just a regular artifact whose author chose
 * to attach a parameterized form to it. The form lives in the version
 * row's `template_schema` jsonb column; placeholders in the artifact
 * code reference the fields via `{{field_key}}`.
 *
 * Keep this shape narrow on purpose — every type expansion widens the
 * substitution-engine threat surface. New types should land with new
 * escaping rules + tests.
 */

export type TemplateFieldType = "text" | "color" | "number" | "select";

export interface TemplateField {
  /** Placeholder key. Used as `{{key}}` in the artifact code. */
  key: string;
  /** UI label shown above the input. */
  label: string;
  /** Field kind — drives validation + escaping at substitute time. */
  type: TemplateFieldType;
  /** Default value (string for all types, coerced for number). */
  default: string;
  /** Number-only: minimum bound. */
  min?: number;
  /** Number-only: maximum bound. */
  max?: number;
  /** Select-only: option list. */
  options?: ReadonlyArray<{ value: string; label: string }>;
}

export interface TemplateSchema {
  fields: TemplateField[];
}

/** Hard limits — server validates against these before persisting. */
export const TEMPLATE_LIMITS = {
  /** Max number of fields per template. */
  maxFields: 10,
  /** Max length of a field key (must be a valid placeholder name). */
  maxKeyLength: 32,
  /** Max length of a field label. */
  maxLabelLength: 80,
  /** Max length of a text default value. */
  maxDefaultLength: 200,
  /** Max number of options for a select field. */
  maxOptions: 10,
  /** Max length of a select option value or label. */
  maxOptionLength: 80,
} as const;

/**
 * Field-key regex. ASCII identifiers — letter/digit/underscore, starting
 * with a letter. Matches the placeholder format `{{name}}` and keeps the
 * regex used by the substitution engine simple + safe.
 */
const FIELD_KEY_REGEX = /^[a-zA-Z][a-zA-Z0-9_]{0,31}$/;

export interface SchemaValidation {
  ok: boolean;
  schema?: TemplateSchema;
  error?: string;
}

/**
 * Validates a candidate schema object. Returns either a clean
 * normalized schema, or an error string explaining why it was rejected.
 * Never throws — callers can surface the error in the UI.
 */
export function validateSchema(raw: unknown): SchemaValidation {
  if (raw == null) {
    return { ok: true, schema: { fields: [] } };
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Template schema must be an object." };
  }
  const obj = raw as Record<string, unknown>;
  const rawFields = obj.fields;
  if (!Array.isArray(rawFields)) {
    return { ok: false, error: "Template schema.fields must be an array." };
  }
  if (rawFields.length > TEMPLATE_LIMITS.maxFields) {
    return {
      ok: false,
      error: `Template schema may have at most ${TEMPLATE_LIMITS.maxFields} fields.`,
    };
  }

  const seenKeys = new Set<string>();
  const fields: TemplateField[] = [];
  for (let i = 0; i < rawFields.length; i++) {
    const r = rawFields[i];
    if (typeof r !== "object" || r == null || Array.isArray(r)) {
      return { ok: false, error: `Field ${i + 1} is not an object.` };
    }
    const f = r as Record<string, unknown>;
    const key = typeof f.key === "string" ? f.key.trim() : "";
    if (!FIELD_KEY_REGEX.test(key)) {
      return {
        ok: false,
        error: `Field ${i + 1} key "${key}" is invalid — letters / digits / underscore, starting with a letter, max ${TEMPLATE_LIMITS.maxKeyLength} chars.`,
      };
    }
    if (seenKeys.has(key)) {
      return { ok: false, error: `Field key "${key}" is duplicated.` };
    }
    seenKeys.add(key);

    const label =
      typeof f.label === "string"
        ? f.label.trim().slice(0, TEMPLATE_LIMITS.maxLabelLength)
        : "";
    if (!label) {
      return { ok: false, error: `Field "${key}" needs a label.` };
    }

    const type = f.type;
    if (
      type !== "text" &&
      type !== "color" &&
      type !== "number" &&
      type !== "select"
    ) {
      return {
        ok: false,
        error: `Field "${key}" type must be text / color / number / select.`,
      };
    }

    const def =
      typeof f.default === "string"
        ? f.default.slice(0, TEMPLATE_LIMITS.maxDefaultLength)
        : typeof f.default === "number"
          ? String(f.default)
          : "";

    const out: TemplateField = { key, label, type, default: def };

    if (type === "number") {
      if (typeof f.min === "number" && Number.isFinite(f.min)) out.min = f.min;
      if (typeof f.max === "number" && Number.isFinite(f.max)) out.max = f.max;
      if (out.min !== undefined && out.max !== undefined && out.min > out.max) {
        return {
          ok: false,
          error: `Field "${key}" has min > max.`,
        };
      }
    }

    if (type === "select") {
      const rawOptions = Array.isArray(f.options) ? f.options : null;
      if (!rawOptions || rawOptions.length === 0) {
        return {
          ok: false,
          error: `Field "${key}" (select) needs at least one option.`,
        };
      }
      if (rawOptions.length > TEMPLATE_LIMITS.maxOptions) {
        return {
          ok: false,
          error: `Field "${key}" has more than ${TEMPLATE_LIMITS.maxOptions} options.`,
        };
      }
      const options: Array<{ value: string; label: string }> = [];
      const seenValues = new Set<string>();
      for (let j = 0; j < rawOptions.length; j++) {
        const o = rawOptions[j];
        if (typeof o !== "object" || o == null) {
          return {
            ok: false,
            error: `Field "${key}" option ${j + 1} is not an object.`,
          };
        }
        const oo = o as Record<string, unknown>;
        const value =
          typeof oo.value === "string"
            ? oo.value.trim().slice(0, TEMPLATE_LIMITS.maxOptionLength)
            : "";
        const oLabel =
          typeof oo.label === "string"
            ? oo.label.trim().slice(0, TEMPLATE_LIMITS.maxOptionLength)
            : value;
        if (!value) {
          return {
            ok: false,
            error: `Field "${key}" option ${j + 1} has no value.`,
          };
        }
        if (seenValues.has(value)) {
          return {
            ok: false,
            error: `Field "${key}" option value "${value}" is duplicated.`,
          };
        }
        seenValues.add(value);
        options.push({ value, label: oLabel || value });
      }
      out.options = options;
      // If the supplied default doesn't match an option, snap to the first.
      if (!seenValues.has(def)) {
        out.default = options[0].value;
      }
    }

    fields.push(out);
  }

  return { ok: true, schema: { fields } };
}

/** Convenience type-guard. */
export function hasTemplateSchema(
  value: TemplateSchema | null | undefined,
): value is TemplateSchema {
  return Boolean(value && value.fields && value.fields.length > 0);
}
