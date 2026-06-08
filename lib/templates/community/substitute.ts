import type { TemplateField, TemplateSchema } from "./schema";

/**
 * Substitution engine for community-template placeholders.
 *
 * The code that an author publishes can reference field values via
 * `{{field_key}}`. At "use this template" time we walk the schema,
 * look up the viewer's value for each field, validate + escape it
 * according to its type, and replace each occurrence.
 *
 * Security posture:
 *   - text values are HTML-escaped (no markup can land in the page)
 *   - color values pass a strict regex; bad input falls back to default
 *   - number values get coerced + clamped; bad input falls back to default
 *   - select values must match an option.value; bad input falls back to default
 *   - placeholder regex is anchored to `{{ identifier }}` only — no
 *     nested expressions, no method calls, no JS-like syntax. Anything
 *     that doesn't match an explicit field is left as a literal.
 *
 * The output of this function feeds straight into the same sandbox
 * iframe + CSP that vanilla HTML artifacts run in. The escaping rules
 * here are defense in depth — even if a placeholder slips into a
 * `<script>` body, the sanitization for that context is still on the
 * caller (which keeps inline scripts under `'unsafe-inline'`).
 */

const PLACEHOLDER_REGEX = /\{\{\s*([a-zA-Z][a-zA-Z0-9_]{0,31})\s*\}\}/g;
const COLOR_REGEX = /^#[0-9a-fA-F]{3,8}$/;

export interface SubstituteOptions {
  /** Field values keyed by field.key. Missing keys fall back to defaults. */
  values: Record<string, string | number | undefined>;
}

export function substituteTemplate(
  code: string,
  schema: TemplateSchema,
  options: SubstituteOptions,
): string {
  const byKey = new Map<string, TemplateField>();
  for (const f of schema.fields) byKey.set(f.key, f);

  return code.replace(PLACEHOLDER_REGEX, (match, rawKey: string) => {
    const field = byKey.get(rawKey);
    if (!field) {
      // Unknown placeholder — leave the literal text in place so the
      // author sees their typo at preview time instead of having it
      // silently disappear.
      return match;
    }
    const provided = options.values[rawKey];
    return escapeForField(field, provided);
  });
}

/**
 * Surfaces the safe + escaped string the engine will emit for a given
 * (field, value) pair. Exported so the editor's preview can pre-flight
 * the substitution before publish.
 */
export function escapeForField(
  field: TemplateField,
  raw: string | number | undefined,
): string {
  switch (field.type) {
    case "text":
      return escapeHtml(coerceString(raw, field.default));
    case "color": {
      const v = coerceString(raw, field.default).trim();
      return COLOR_REGEX.test(v) ? v : sanitizeColorFallback(field.default);
    }
    case "number":
      return String(coerceNumber(raw, field));
    case "select": {
      const v = coerceString(raw, field.default);
      const allowed = (field.options ?? []).some((o) => o.value === v);
      // Escape the value too — select values are author-controlled
      // strings that might still land in HTML contexts.
      return escapeHtml(allowed ? v : field.default);
    }
  }
}

function coerceString(
  raw: string | number | undefined,
  fallback: string,
): string {
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
  return fallback;
}

function coerceNumber(
  raw: string | number | undefined,
  field: TemplateField,
): number {
  const n =
    typeof raw === "number"
      ? raw
      : typeof raw === "string"
        ? Number.parseFloat(raw)
        : NaN;
  const fallback = Number.parseFloat(field.default);
  const value = Number.isFinite(n)
    ? n
    : Number.isFinite(fallback)
      ? fallback
      : 0;
  const clamped =
    field.min !== undefined && value < field.min
      ? field.min
      : field.max !== undefined && value > field.max
        ? field.max
        : value;
  return clamped;
}

function sanitizeColorFallback(value: string): string {
  return COLOR_REGEX.test(value.trim()) ? value.trim() : "#000000";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
