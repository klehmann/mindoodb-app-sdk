/**
 * Activity feed contract (`activity` in haven-app.json): which of an app's
 * documents appear in Haven's change feeds, as what, and how a line reads.
 *
 * Taking part is opt-in: an app without an `activity` block never shows up
 * in a feed, and only the document types it names are reported. Haven
 * evaluates the rules against the database's summary fields without starting
 * the app; "More" on a feed line starts the app with a link whose target is
 * `changes=<ref>` (see `open`), and the app shows what changed.
 *
 * Templates are text, not HTML: `{placeholder}` (optionally `{field:format}`)
 * plus `**bold**` and `*italic*`. Values are never read as markup.
 */

import type { MindooDBAppLocalizedText } from "./appDefinition";

/** A field value a rule compares against; a list means "one of". */
export type MindooDBAppActivityMatchValue = string | number | boolean | null;

export type MindooDBAppActivityMatch = Record<string, MindooDBAppActivityMatchValue | MindooDBAppActivityMatchValue[]>;

/** A business event from a field change, e.g. a deal that was won. */
export interface MindooDBAppActivityFieldEvent {
  /** Stable id, used as the event's verb, e.g. `won`. Lowercase letters, digits, `-`, `_`. */
  id: string;
  when: {
    field: string;
    to?: MindooDBAppActivityMatchValue;
    from?: MindooDBAppActivityMatchValue;
    changed?: boolean;
  };
  /** Emphasized in feeds and digests. */
  highlight?: boolean;
  /** The line for this event (template). */
  render?: MindooDBAppLocalizedText;
}

/** A kind of document that appears in feeds as "the thing" (a Word document, a deal). */
export interface MindooDBAppActivitySubject {
  /** Stable id, e.g. `word`. Lowercase letters, digits, `-`, `_`. */
  id: string;
  /** Logical databases of the app this rule applies to (default: all). */
  databases?: string[];
  match: MindooDBAppActivityMatch;
  idPrefix?: string;
  /** Name of the kind, e.g. "Word document". */
  kind?: MindooDBAppLocalizedText;
  /** Icon name (same set as `components[].icon`). */
  icon?: string;
  /** Summary fields kept with every event and usable in templates; `title` is the line's title. */
  fields?: string[];
  /** Verbs to report: `create`, `edit`, `delete`, `restore` and the `as` verbs of parts. Default: all. */
  report?: string[];
  /** Business events from field changes. */
  events?: MindooDBAppActivityFieldEvent[];
  /** Line per verb (template), e.g. `{ "edit": { "en": "{actor} edited **{title}**" } }`. */
  render?: Record<string, MindooDBAppLocalizedText>;
  /** Second line per verb (template), e.g. `{parts} sections · {count} changes`. */
  detail?: Record<string, MindooDBAppLocalizedText>;
  /** Sentence for digests with `{n}`, e.g. "{n} documents edited". */
  digest?: MindooDBAppLocalizedText;
  /**
   * What "More" opens: the subject in the app (`links.onOpened`). With
   * `target: "changes"` the link carries `changes=<ref>` and the app asks
   * `activity.getChange(ref)` what changed; any other value is passed as is.
   * Absent: the subject is opened without a target.
   */
  open?: { target?: string };
}

/** Documents that belong to a subject (Word chunks, comments). */
export interface MindooDBAppActivityPart {
  databases?: string[];
  match: MindooDBAppActivityMatch;
  idPrefix?: string;
  /** Summary field with the id of the subject (or of another part). */
  subject: string;
  /** Verb every change of the part counts as for the subject (default `edit`). */
  as?: string;
  /**
   * Fields of the part kept with each event (e.g. a node's `subject`), so a
   * line can name what changed inside the subject: `{partTitles}` in templates.
   */
  fields?: string[];
}

/** The `activity` block of haven-app.json. */
export interface MindooDBAppActivitySpec {
  subjects: MindooDBAppActivitySubject[];
  parts?: MindooDBAppActivityPart[];
}

export const MINDOODB_APP_ACTIVITY_SUBJECTS_MAX = 32;
export const MINDOODB_APP_ACTIVITY_PARTS_MAX = 32;
export const MINDOODB_APP_ACTIVITY_TEMPLATE_MAX = 300;
export const MINDOODB_APP_ACTIVITY_FIELDS_MAX = 16;

const ID_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;
const FIELD_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$.-]{0,63}$/;
const VERB_PATTERN = /^[a-z][a-z0-9_-]{0,31}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown, label: string, errors: string[]): MindooDBAppLocalizedText | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.length > MINDOODB_APP_ACTIVITY_TEMPLATE_MAX) {
      errors.push(`${label} must not be longer than ${MINDOODB_APP_ACTIVITY_TEMPLATE_MAX} characters.`);
      return undefined;
    }
    return text || undefined;
  }
  if (!isPlainObject(value)) {
    errors.push(`${label} must be a string or an object of per-locale strings.`);
    return undefined;
  }
  const result: Record<string, string> = {};
  for (const [locale, text] of Object.entries(value)) {
    if (typeof text !== "string" || text.trim().length > MINDOODB_APP_ACTIVITY_TEMPLATE_MAX) {
      errors.push(`${label}.${locale} must be a string of at most ${MINDOODB_APP_ACTIVITY_TEMPLATE_MAX} characters.`);
      return undefined;
    }
    if (text.trim()) result[locale] = text.trim();
  }
  if (!Object.keys(result).length) return undefined;
  if (!result.en) {
    errors.push(`${label} must include an "en" entry as the fallback for other locales.`);
    return undefined;
  }
  return result as MindooDBAppLocalizedText;
}

function isMatchValue(value: unknown): value is MindooDBAppActivityMatchValue {
  return value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function readMatch(value: unknown, label: string, errors: string[]): MindooDBAppActivityMatch | undefined {
  if (!isPlainObject(value) || !Object.keys(value).length) {
    errors.push(`${label} must be an object of field values, e.g. { "type": "word" }.`);
    return undefined;
  }
  const result: MindooDBAppActivityMatch = {};
  for (const [field, expected] of Object.entries(value)) {
    if (!FIELD_PATTERN.test(field)) {
      errors.push(`${label} has an invalid field name ${JSON.stringify(field)}.`);
      return undefined;
    }
    if (Array.isArray(expected) ? !expected.length || !expected.every(isMatchValue) : !isMatchValue(expected)) {
      errors.push(`${label}.${field} must be a string, number, boolean, null or a list of them.`);
      return undefined;
    }
    result[field] = Array.isArray(expected)
      ? [...(expected as MindooDBAppActivityMatchValue[])]
      : (expected as MindooDBAppActivityMatchValue);
  }
  return result;
}

function readStringList(value: unknown, label: string, pattern: RegExp, max: number, errors: string[]): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.length > max || !value.every((entry) => typeof entry === "string" && pattern.test(entry))) {
    errors.push(`${label} must be a list of at most ${max} names.`);
    return undefined;
  }
  return [...new Set(value as string[])];
}

function readOptionalId(value: unknown, label: string, errors: string[]): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string" || !value.trim()) {
    errors.push(`${label} must be a non-empty string.`);
    return undefined;
  }
  return value.trim();
}

function readTemplates(value: unknown, label: string, errors: string[]): Record<string, MindooDBAppLocalizedText> | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object of templates by verb.`);
    return undefined;
  }
  const result: Record<string, MindooDBAppLocalizedText> = {};
  for (const [verb, template] of Object.entries(value)) {
    if (!VERB_PATTERN.test(verb)) {
      errors.push(`${label} has an invalid verb ${JSON.stringify(verb)}.`);
      return undefined;
    }
    const text = readText(template, `${label}.${verb}`, errors);
    if (text) result[verb] = text;
  }
  return result;
}

function readFieldEvents(value: unknown, label: string, errors: string[]): MindooDBAppActivityFieldEvent[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || value.length > 16) {
    errors.push(`${label} must be a list of at most 16 events.`);
    return undefined;
  }
  const result: MindooDBAppActivityFieldEvent[] = [];
  for (const [index, entry] of value.entries()) {
    const at = `${label}[${index}]`;
    if (!isPlainObject(entry) || typeof entry.id !== "string" || !ID_PATTERN.test(entry.id)) {
      errors.push(`${at}.id must be 1-32 lowercase letters, digits, "-" or "_", starting with a letter.`);
      return undefined;
    }
    const when = entry.when;
    if (!isPlainObject(when) || typeof when.field !== "string" || !FIELD_PATTERN.test(when.field)) {
      errors.push(`${at}.when.field must name a summary field.`);
      return undefined;
    }
    const hasTo = when.to !== undefined;
    const hasFrom = when.from !== undefined;
    if ((hasTo && !isMatchValue(when.to)) || (hasFrom && !isMatchValue(when.from))) {
      errors.push(`${at}.when.to / from must be a string, number, boolean or null.`);
      return undefined;
    }
    if (!hasTo && !hasFrom && when.changed !== true) {
      errors.push(`${at}.when needs "to", "from" or "changed": true.`);
      return undefined;
    }
    const event: MindooDBAppActivityFieldEvent = {
      id: entry.id,
      when: {
        field: when.field,
        ...(hasTo ? { to: when.to as MindooDBAppActivityMatchValue } : {}),
        ...(hasFrom ? { from: when.from as MindooDBAppActivityMatchValue } : {}),
        ...(when.changed === true ? { changed: true } : {}),
      },
    };
    if (entry.highlight === true) event.highlight = true;
    const render = readText(entry.render, `${at}.render`, errors);
    if (render) event.render = render;
    result.push(event);
  }
  return result;
}

function readSubject(entry: unknown, at: string, errors: string[]): MindooDBAppActivitySubject | undefined {
  if (!isPlainObject(entry)) {
    errors.push(`${at} must be an object.`);
    return undefined;
  }
  if (typeof entry.id !== "string" || !ID_PATTERN.test(entry.id)) {
    errors.push(`${at}.id must be 1-32 lowercase letters, digits, "-" or "_", starting with a letter.`);
    return undefined;
  }
  const count = errors.length;
  const match = readMatch(entry.match, `${at}.match`, errors);
  const subject: MindooDBAppActivitySubject = { id: entry.id, match: match ?? {} };
  const databases = readStringList(entry.databases, `${at}.databases`, /^[a-z0-9][a-z0-9._-]*$/i, 32, errors);
  if (databases) subject.databases = databases;
  const idPrefix = readOptionalId(entry.idPrefix, `${at}.idPrefix`, errors);
  if (idPrefix) subject.idPrefix = idPrefix;
  const kind = readText(entry.kind, `${at}.kind`, errors);
  if (kind) subject.kind = kind;
  const icon = readOptionalId(entry.icon, `${at}.icon`, errors);
  if (icon) subject.icon = icon;
  const fields = readStringList(entry.fields, `${at}.fields`, FIELD_PATTERN, MINDOODB_APP_ACTIVITY_FIELDS_MAX, errors);
  if (fields) subject.fields = fields;
  const report = readStringList(entry.report, `${at}.report`, VERB_PATTERN, 16, errors);
  if (report) subject.report = report;
  const events = readFieldEvents(entry.events, `${at}.events`, errors);
  if (events?.length) subject.events = events;
  const render = readTemplates(entry.render, `${at}.render`, errors);
  if (render && Object.keys(render).length) subject.render = render;
  const detail = readTemplates(entry.detail, `${at}.detail`, errors);
  if (detail && Object.keys(detail).length) subject.detail = detail;
  const digest = readText(entry.digest, `${at}.digest`, errors);
  if (digest) subject.digest = digest;
  if (entry.open !== undefined) {
    if (!isPlainObject(entry.open) || (entry.open.target !== undefined && (typeof entry.open.target !== "string" || entry.open.target.length > 200))) {
      errors.push(`${at}.open must be { "target"?: string }.`);
    } else {
      subject.open = entry.open.target ? { target: entry.open.target } : {};
    }
  }
  return errors.length === count ? subject : undefined;
}

function readPart(entry: unknown, at: string, errors: string[]): MindooDBAppActivityPart | undefined {
  if (!isPlainObject(entry)) {
    errors.push(`${at} must be an object.`);
    return undefined;
  }
  const count = errors.length;
  const match = readMatch(entry.match, `${at}.match`, errors);
  if (typeof entry.subject !== "string" || !FIELD_PATTERN.test(entry.subject)) {
    errors.push(`${at}.subject must name the summary field that holds the subject's id, e.g. "parentId".`);
  }
  const part: MindooDBAppActivityPart = { match: match ?? {}, subject: String(entry.subject) };
  const databases = readStringList(entry.databases, `${at}.databases`, /^[a-z0-9][a-z0-9._-]*$/i, 32, errors);
  if (databases) part.databases = databases;
  const idPrefix = readOptionalId(entry.idPrefix, `${at}.idPrefix`, errors);
  if (idPrefix) part.idPrefix = idPrefix;
  const fields = readStringList(entry.fields, `${at}.fields`, FIELD_PATTERN, MINDOODB_APP_ACTIVITY_FIELDS_MAX, errors);
  if (fields) part.fields = fields;
  if (entry.as !== undefined) {
    if (typeof entry.as !== "string" || !VERB_PATTERN.test(entry.as)) {
      errors.push(`${at}.as must be a verb: lowercase letters, digits, "-" or "_".`);
    } else {
      part.as = entry.as;
    }
  }
  return errors.length === count ? part : undefined;
}

/** Reads an `activity` block; problems go to `errors`. */
export function readMindooDBAppActivitySpec(value: unknown, errors: string[]): MindooDBAppActivitySpec | undefined {
  if (value === undefined || value === null) return undefined;
  const label = "App definition activity";
  if (!isPlainObject(value)) {
    errors.push(`${label} must be an object.`);
    return undefined;
  }
  const count = errors.length;
  if (!Array.isArray(value.subjects) || !value.subjects.length || value.subjects.length > MINDOODB_APP_ACTIVITY_SUBJECTS_MAX) {
    errors.push(`${label}.subjects must be a list of 1-${MINDOODB_APP_ACTIVITY_SUBJECTS_MAX} subjects.`);
    return undefined;
  }
  const subjects: MindooDBAppActivitySubject[] = [];
  const ids = new Set<string>();
  for (const [index, entry] of value.subjects.entries()) {
    const subject = readSubject(entry, `${label}.subjects[${index}]`, errors);
    if (!subject) continue;
    if (ids.has(subject.id)) {
      errors.push(`${label}.subjects[${index}].id "${subject.id}" is used twice.`);
      continue;
    }
    ids.add(subject.id);
    subjects.push(subject);
  }
  let parts: MindooDBAppActivityPart[] | undefined;
  if (value.parts !== undefined && value.parts !== null) {
    if (!Array.isArray(value.parts) || value.parts.length > MINDOODB_APP_ACTIVITY_PARTS_MAX) {
      errors.push(`${label}.parts must be a list of at most ${MINDOODB_APP_ACTIVITY_PARTS_MAX} parts.`);
    } else {
      parts = [];
      for (const [index, entry] of value.parts.entries()) {
        const part = readPart(entry, `${label}.parts[${index}]`, errors);
        if (part) parts.push(part);
      }
    }
  }
  if (errors.length !== count) return undefined;
  return { subjects, ...(parts?.length ? { parts } : {}) };
}

/** Validates an `activity` block on its own (for hosts that read it from another manifest format). */
export function validateMindooDBAppActivitySpec(value: unknown): { activity: MindooDBAppActivitySpec | undefined; errors: string[] } {
  const errors: string[] = [];
  const activity = readMindooDBAppActivitySpec(value, errors);
  return { activity: errors.length ? undefined : activity, errors };
}

/**
 * The rules of an `activity` block for one of the app's logical databases,
 * in the form MindooDB's `createSummaryRuleClassifier` takes.
 */
export function activityRulesForDatabase(
  spec: MindooDBAppActivitySpec,
  logicalDatabaseId: string,
): {
  subjects: Array<{ id: string; match: MindooDBAppActivityMatch; idPrefix?: string; fields?: string[]; report?: string[]; events?: Array<{ id: string; when: MindooDBAppActivityFieldEvent["when"]; highlight?: boolean }> }>;
  parts: Array<{ match: MindooDBAppActivityMatch; idPrefix?: string; subject: string; as?: string; fields?: string[] }>;
} {
  const applies = (databases: string[] | undefined) => !databases || databases.includes(logicalDatabaseId);
  return {
    subjects: spec.subjects.filter((subject) => applies(subject.databases)).map((subject) => ({
      id: subject.id,
      match: subject.match,
      ...(subject.idPrefix ? { idPrefix: subject.idPrefix } : {}),
      // The title is always kept, so a line can name its document.
      fields: [...new Set(["title", ...(subject.fields ?? [])])],
      ...(subject.report ? { report: subject.report } : {}),
      ...(subject.events
        ? { events: subject.events.map((event) => ({ id: event.id, when: event.when, ...(event.highlight ? { highlight: true } : {}) })) }
        : {}),
    })),
    parts: (spec.parts ?? []).filter((part) => applies(part.databases)).map((part) => ({
      match: part.match,
      ...(part.idPrefix ? { idPrefix: part.idPrefix } : {}),
      subject: part.subject,
      ...(part.as ? { as: part.as } : {}),
      ...(part.fields?.length ? { fields: [...part.fields] } : {}),
    })),
  };
}

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

/** A piece of a rendered line. */
export interface MindooDBAppActivitySegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

/** Formats `{field:format}` understands. */
export type MindooDBAppActivityFormat = "number" | "date" | "datetime" | "time" | "currency";

function formatValue(value: unknown, format: string | undefined, locale: string, values: Record<string, unknown>): string {
  if (value === undefined || value === null) return "";
  try {
    if (format === "number" && typeof value === "number") return new Intl.NumberFormat(locale).format(value);
    if (format === "currency" && typeof value === "number") {
      const currency = typeof values.currency === "string" && /^[A-Z]{3}$/.test(values.currency) ? values.currency : "EUR";
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(value);
    }
    if (format === "date" || format === "datetime" || format === "time") {
      const date = new Date(typeof value === "number" || typeof value === "string" ? value : NaN);
      if (!Number.isNaN(date.getTime())) {
        const options: Intl.DateTimeFormatOptions =
          format === "date" ? { dateStyle: "medium" } : format === "time" ? { timeStyle: "short" } : { dateStyle: "medium", timeStyle: "short" };
        return new Intl.DateTimeFormat(locale, options).format(date);
      }
    }
  } catch {
    // Unknown locale or currency: fall through to the plain value.
  }
  if (Array.isArray(value)) return value.map((item) => formatValue(item, format, locale, values)).join(", ");
  if (typeof value === "object") return "";
  return String(value);
}

/** Picks the text for `locale`: exact, language, then `en`. */
function pickLocale(text: MindooDBAppLocalizedText, locale: string): string {
  if (typeof text === "string") return text;
  const map = text as Record<string, string>;
  return map[locale] ?? map[locale.split("-")[0]] ?? (locale.startsWith("n") ? map.nb : undefined) ?? map.en ?? "";
}

/**
 * Renders a template to segments. Placeholders are `{name}` or
 * `{name:format}` (see {@link MindooDBAppActivityFormat}); `**…**` and `*…*`
 * in the template mark bold and italic. Values are inserted as text: markup
 * in a value is shown as written. Unknown placeholders become empty.
 */
export function renderMindooDBAppActivityTemplate(
  template: MindooDBAppLocalizedText,
  values: Record<string, unknown>,
  locale: string,
): MindooDBAppActivitySegment[] {
  const text = pickLocale(template, locale);
  const segments: MindooDBAppActivitySegment[] = [];
  let bold = false;
  let italic = false;
  let buffer = "";
  const push = (piece: string) => {
    if (!piece) return;
    const last = segments[segments.length - 1];
    if (last && !!last.bold === bold && !!last.italic === italic) {
      last.text += piece;
      return;
    }
    segments.push({ text: piece, ...(bold ? { bold: true } : {}), ...(italic ? { italic: true } : {}) });
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === "*" && text[i + 1] === "*") {
      push(buffer);
      buffer = "";
      bold = !bold;
      i++;
      continue;
    }
    if (char === "*") {
      push(buffer);
      buffer = "";
      italic = !italic;
      continue;
    }
    if (char === "{") {
      const end = text.indexOf("}", i);
      if (end > i) {
        const [name, format] = text.slice(i + 1, end).split(":");
        push(buffer);
        buffer = "";
        push(formatValue(values[name.trim()], format?.trim(), locale, values));
        i = end;
        continue;
      }
    }
    buffer += char;
  }
  push(buffer);
  return segments;
}

/** The plain text of rendered segments. */
export function activitySegmentsToText(segments: MindooDBAppActivitySegment[]): string {
  return segments.map((segment) => segment.text).join("");
}
