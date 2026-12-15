import { METADATA_SECTIONS } from "./metadata-spec";
import type {
  MetadataFieldDefinition,
  MetadataFieldType,
  MetadataSectionDefinition,
} from "./metadata-spec";

const DEFAULT_SCHEMA_VERSION = 1;

/** One flat metadata row: `group` is the section, `field` a dot-path within it. */
interface MetadataItem {
  group: string;
  field: string;
  value: unknown;
}

/** Canonical metadata document: a schema version plus a flat row list. */
export interface MetadataDocument {
  _schema_version: number;
  items: MetadataItem[];
}

/**
 * Parse the raw `metadata` JSON string into the canonical document.
 * Returns an empty document for empty input and `null` when the string is not
 * JSON or not the supported `{_schema_version, items}` shape (so callers can
 * block editing instead of overwriting unreadable data).
 */
export function parseMetadata(raw: string | null | undefined): MetadataDocument | null {
  if (raw == null || raw.trim() === "") {
    return { _schema_version: DEFAULT_SCHEMA_VERSION, items: [] };
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      Array.isArray((parsed as { items?: unknown }).items)
    ) {
      const document = parsed as { _schema_version?: unknown; items: MetadataItem[] };
      return {
        _schema_version:
          typeof document._schema_version === "number"
            ? document._schema_version
            : DEFAULT_SCHEMA_VERSION,
        items: document.items,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/** Map a spec key to its row coordinates: `capacity.max_total` → group capacity / field max_total. */
function splitKey(key: string): { group: string; field: string } {
  const [group, ...rest] = key.split(".").filter(Boolean);
  return { group: group ?? key, field: rest.length > 0 ? rest.join(".") : key };
}

/** List-typed fields expand to one row per element; scalars to a single row. */
function isListField(type: MetadataFieldType): boolean {
  return (
    type === "string_array" ||
    type === "enum_multi" ||
    type === "contacts" ||
    type === "record_array"
  );
}

/**
 * Whether the scalar AI extractor may fill this field. Structured fields
 * (e.g. `contacts`) hold object rows and are excluded, so auto-fill cannot
 * overwrite them with a plain string.
 */
export function isAutoFillEligible(definition: MetadataFieldDefinition): boolean {
  return (
    !definition.readOnly && definition.type !== "contacts" && definition.type !== "record_array"
  );
}

/** Read a field's value from the flat rows (an array for list-typed fields). */
export function resolveFieldValue(
  metadata: MetadataDocument | null,
  definition: MetadataFieldDefinition,
): unknown {
  if (!metadata) return undefined;
  const { group, field } = splitKey(definition.key);
  const values = metadata.items
    .filter((item) => item.group === group && item.field === field)
    .map((item) => item.value);
  if (isListField(definition.type)) return values;
  return values.length > 0 ? values[0] : undefined;
}

/** `null`, `undefined`, `""` and empty arrays count as empty; `false` and `0` do not. */
export function isFieldEmpty(value: unknown): boolean {
  if (value == null || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * Return a copy of the document with a field written as flat rows.
 * Empty values remove the field's rows rather than storing them.
 */
export function setFieldValue(
  metadata: MetadataDocument,
  definition: MetadataFieldDefinition,
  value: unknown,
): MetadataDocument {
  const { group, field } = splitKey(definition.key);
  const values = isListField(definition.type)
    ? Array.isArray(value)
      ? value
      : []
    : isFieldEmpty(value)
      ? []
      : [value];

  const kept = metadata.items.filter((item) => !(item.group === group && item.field === field));
  const added: MetadataItem[] = values.map((item) => ({ group, field, value: item }));
  return { ...metadata, items: [...kept, ...added] };
}

/** Count of populated editable fields in a section, for the completeness badge. */
export function sectionCompleteness(
  fields: MetadataFieldDefinition[],
  metadata: MetadataDocument | null,
): { filled: number; total: number } {
  const editable = fields.filter((field) => !field.readOnly);
  const filled = editable.filter(
    (field) => !isFieldEmpty(resolveFieldValue(metadata, field)),
  ).length;
  return { filled, total: editable.length };
}

/** Per-section completeness row. */
export interface MetadataSectionCompleteness {
  key: string;
  label: string;
  filled: number;
  total: number;
}

/** Overall completeness of a metadata document, for the profile completeness display. */
export interface MetadataCompleteness {
  filled: number;
  total: number;
  /** Whole percent, `0` when the spec has no editable fields. */
  percent: number;
  sections: MetadataSectionCompleteness[];
}

/**
 * Roll `sectionCompleteness` up across every section. Read-only fields count
 * towards neither numerator nor denominator.
 */
export function overallCompleteness(
  metadata: MetadataDocument | null,
  sections: readonly MetadataSectionDefinition[] = METADATA_SECTIONS,
): MetadataCompleteness {
  const rows = sections.map((section) => ({
    key: section.key,
    label: section.label,
    ...sectionCompleteness(section.fields, metadata),
  }));
  const filled = rows.reduce((sum, row) => sum + row.filled, 0);
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  return {
    filled,
    total,
    percent: total === 0 ? 0 : Math.round((filled / total) * 100),
    sections: rows,
  };
}

// ─── Presentation helpers for metadata change history ─────────────────────────

/** Render one metadata value (any JSON shape) as plain text; null becomes an em dash. */
export function formatMetadataValue(value: unknown): string {
  if (value == null) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(formatMetadataValue).join(", ");
  // A structured row (e.g. a record_array line `{name, amount, unit}`) reads as `name: amount unit`.
  const record = value as Record<string, unknown>;
  const label = typeof record.name === "string" ? record.name : "";
  const unit = typeof record.unit === "string" ? record.unit : "";
  const body = Object.entries(record)
    .filter(([key, entry]) => key !== "name" && key !== "unit" && entry != null && entry !== "")
    .map(([, entry]) => formatMetadataValue(entry))
    .join(", ");
  const withUnit = unit ? (body ? `${body} ${unit}` : unit) : body;
  return (label ? (withUnit ? `${label}: ${withUnit}` : label) : withUnit) || "—";
}

/**
 * Human-readable text for a raw JSON metadata value.
 * `{"name":"per person for cocktail party","unit":"GBP","amount":20}` renders as
 * `per person for cocktail party: 20 GBP`. Non-JSON text is returned unchanged.
 */
export function formatMetadataChangeValue(value: string | null): string {
  if (value == null) return "—";
  try {
    return formatMetadataValue(JSON.parse(value));
  } catch {
    return value;
  }
}

/**
 * Resolve a change's group/field to display labels, falling back to the raw keys.
 * The group is the first segment of a field key (`profile.category` → group `profile`),
 * which is not the section key (`venue_profile`), so we match on the reconstructed key.
 */
export function describeMetadataField(
  group: string,
  field: string,
): { section: string; field: string } {
  const key = `${group}.${field}`;
  for (const section of METADATA_SECTIONS) {
    const match = section.fields.find((candidate) => candidate.key === key);
    if (match) return { section: section.label, field: match.label };
  }
  return { section: group, field };
}
