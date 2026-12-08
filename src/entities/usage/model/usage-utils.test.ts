import { describe, it, expect } from "vitest";
import { findUsageEntry, formatUsageValue, metricDisplayLabel } from "./usage-utils";
import type { SubjectUsage } from "../types";

const usage: SubjectUsage = {
  subjectType: "TENANT",
  subjectKey: "acme",
  metrics: [
    { metric: "platform.members", unit: "COUNT", value: 4, updatedAt: "2026-01-01T00:00:00" },
  ],
};

describe("findUsageEntry", () => {
  it("returns the matching entry", () => {
    expect(findUsageEntry(usage, "platform.members")?.value).toBe(4);
  });

  it("returns undefined for an unknown metric or missing usage", () => {
    expect(findUsageEntry(usage, "catalog.storage.bytes")).toBeUndefined();
    expect(findUsageEntry(undefined, "platform.members")).toBeUndefined();
  });
});

describe("formatUsageValue", () => {
  it("scales bytes to GiB", () => {
    expect(formatUsageValue(10737418240, "BYTES")).toBe("10.00 GiB");
  });

  it("renders counts as plain numbers", () => {
    expect(formatUsageValue(42, "COUNT")).toBe("42");
  });
});

describe("metricDisplayLabel", () => {
  it("labels BYTES metrics as Files", () => {
    expect(metricDisplayLabel("platform.storage.bytes", "BYTES")).toBe("Files");
  });

  it("falls back to the last dotted segment of the key", () => {
    expect(metricDisplayLabel("catalog.venues", "COUNT")).toBe("venues");
  });
});
