import type { SubjectUsage, UsageEntry, UsageMetricUnit } from "../types";

/** Metric key backing a plan's `maxUsers` quota (see billing catalog `iqkv.usage.metrics`). */
export const PLATFORM_MEMBERS_METRIC = "platform.members";

/** Metric key counting a tenant's venues; backs the per-plan venue allowance. */
export const CATALOG_VENUES_METRIC = "catalog.venues";

/** Metric key counting a tenant's stored assets (files). */
export const CATALOG_OBJECTS_METRIC = "catalog.objects";

/** Metric key for stored bytes; the per-plan allowance lives in the entitlement's `meters`. */
export const CATALOG_STORAGE_BYTES_METRIC = "catalog.storage.bytes";

/**
 * Human-readable label for a metric row.
 *
 * Storage metrics report `BYTES` and are surfaced as "Files"; every other metric falls back
 * to the last dotted segment of its key (e.g. "platform.members" → "members").
 */
export function metricDisplayLabel(metric: string, unit: string | null): string {
  if (unit === "BYTES") {
    return "Files";
  }
  return metric.split(".").pop() ?? metric;
}

/** Returns the recorded entry for a metric, if the subject has consumed it. */
export function findUsageEntry(
  usage: SubjectUsage | undefined,
  metric: string,
): UsageEntry | undefined {
  return usage?.metrics.find((entry) => entry.metric === metric);
}

/**
 * Renders a metric value for display.
 *
 * shortcut: only BYTES is scaled (to GiB); COUNT/DURATION_MS/CURRENCY_MINOR/RATIO render as
 * raw numbers until a metric needs otherwise.
 */
export function formatUsageValue(value: number, unit: UsageMetricUnit | null): string {
  if (unit === "BYTES") {
    return `${(value / 1024 ** 3).toFixed(2)} GiB`;
  }
  return value.toLocaleString();
}

const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

/** Renders a byte count into a human-readable string, scaling through KB/MB/GB/TB (base 1024). */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1);
  const value = bytes / 1024 ** exponent;
  const fractionDigits = exponent === 0 ? 0 : value < 10 ? 2 : value < 100 ? 1 : 0;
  return `${value.toFixed(fractionDigits)} ${BYTE_UNITS[exponent]}`;
}
