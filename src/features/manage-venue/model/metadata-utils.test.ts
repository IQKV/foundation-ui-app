import { describe, expect, it } from "vitest";
import { METADATA_CARD_GROUPS, METADATA_SECTIONS } from "./metadata-spec";
import type { MetadataFieldDefinition } from "./metadata-spec";
import {
  describeMetadataField,
  formatMetadataChangeValue,
  formatMetadataValue,
  overallCompleteness,
  parseMetadata,
  resolveFieldValue,
  setFieldValue,
} from "./metadata-utils";
import type { MetadataDocument } from "./metadata-utils";

const EMPTY: MetadataDocument = { _schema_version: 1, items: [] };

/** A value `setFieldValue` will actually store for the given field type. */
function sampleValue(field: MetadataFieldDefinition): unknown {
  if (field.type === "contacts") return [{ name: "value", role: "Venue Manager" }];
  if (field.type === "record_array") {
    return [
      Object.fromEntries(
        (field.recordFields ?? []).map((recordField) => [recordField.key, "value"]),
      ),
    ];
  }
  if (field.type === "string_array" || field.type === "enum_multi") return ["value"];
  if (field.type === "boolean") return true;
  return "value";
}

describe("overallCompleteness", () => {
  it("assigns each metadata section to a presentation card group", () => {
    expect(
      METADATA_SECTIONS.every((section) =>
        METADATA_CARD_GROUPS.some((group) => group.key === section.cardGroup),
      ),
    ).toBe(true);
    expect(
      METADATA_CARD_GROUPS.every((group) =>
        METADATA_SECTIONS.some((section) => section.cardGroup === group.key),
      ),
    ).toBe(true);
  });

  it("reports 0% and one row per section for an empty document", () => {
    const result = overallCompleteness(parseMetadata(null));

    expect(result.filled).toBe(0);
    expect(result.percent).toBe(0);
    expect(result.total).toBeGreaterThan(0);
    expect(result.sections).toHaveLength(METADATA_SECTIONS.length);
    expect(result.sections.every((row) => row.filled === 0)).toBe(true);
  });

  it("counts only editable fields in the denominator", () => {
    const expectedTotal = METADATA_SECTIONS.reduce(
      (total, section) => total + section.fields.filter((field) => !field.readOnly).length,
      0,
    );

    expect(overallCompleteness(EMPTY).total).toBe(expectedTotal);
  });

  it("does not throw on an unreadable document", () => {
    expect(overallCompleteness(null).percent).toBe(0);
    expect(overallCompleteness(parseMetadata("{not json")).percent).toBe(0);
  });

  it("reaches 100% when every editable field is filled", () => {
    let document = EMPTY;
    for (const section of METADATA_SECTIONS) {
      for (const field of section.fields) {
        if (field.readOnly) continue;
        document = setFieldValue(document, field, sampleValue(field));
      }
    }

    const result = overallCompleteness(document);

    expect(result.filled).toBe(result.total);
    expect(result.percent).toBe(100);
    expect(result.sections.every((row) => row.filled === row.total)).toBe(true);
  });

  it("rounds the percentage and reports the filled section", () => {
    const section = METADATA_SECTIONS.find((candidate) =>
      candidate.fields.some((field) => !field.readOnly),
    );
    const field = section?.fields.find((candidate) => !candidate.readOnly);
    if (!section || !field) throw new Error("metadata spec has no editable fields");

    const result = overallCompleteness(setFieldValue(EMPTY, field, sampleValue(field)));

    expect(result.filled).toBe(1);
    expect(result.percent).toBe(Math.round((1 / result.total) * 100));
    expect(result.sections.find((row) => row.key === section.key)?.filled).toBe(1);
  });

  it("round-trips repeatable structured rows using the existing flat metadata format", () => {
    const field = METADATA_SECTIONS.flatMap((section) => section.fields).find(
      (candidate) => candidate.type === "record_array",
    );
    if (!field) throw new Error("metadata spec has no repeatable record field");
    const rows = [{ name: "Main floor", seated: 300, standing: 800, notes: "Open plan" }];

    const saved = setFieldValue(EMPTY, field, rows);
    const parsed = parseMetadata(JSON.stringify(saved));

    expect(resolveFieldValue(parsed, field)).toEqual(rows);
  });
});

describe("metadata change presentation helpers", () => {
  it("renders a structured row as `name: amount unit`", () => {
    expect(
      formatMetadataValue({ name: "per person for cocktail party", unit: "GBP", amount: 20 }),
    ).toBe("per person for cocktail party: 20 GBP");
  });

  it("renders scalars, arrays and empty values", () => {
    expect(formatMetadataValue("plain")).toBe("plain");
    expect(formatMetadataValue(0)).toBe("0");
    expect(formatMetadataValue(["a", "b"])).toBe("a, b");
    expect(formatMetadataValue(null)).toBe("—");
    expect(formatMetadataValue({})).toBe("—");
  });

  it("parses a raw JSON change value and passes non-JSON through", () => {
    expect(formatMetadataChangeValue('{"name":"Main floor","amount":300,"unit":"per day"}')).toBe(
      "Main floor: 300 per day",
    );
    expect(formatMetadataChangeValue("not json")).toBe("not json");
    expect(formatMetadataChangeValue(null)).toBe("—");
  });

  it("resolves display labels for a known field and falls back for unknown keys", () => {
    const section = METADATA_SECTIONS.find((candidate) => candidate.fields.length > 0);
    const field = section?.fields[0];
    if (!section || !field) throw new Error("metadata spec has no fields");
    const [group, ...rest] = field.key.split(".");

    expect(describeMetadataField(group, rest.join("."))).toEqual({
      section: section.label,
      field: field.label,
    });
    expect(describeMetadataField("nope", "nope")).toEqual({ section: "nope", field: "nope" });
  });
});
