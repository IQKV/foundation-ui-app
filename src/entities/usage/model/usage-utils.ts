import type { SubjectUsage, UsageEntry, UsageMetricUnit } from "../types";

/** Metric key backing a plan's `maxUsers` quota (see billing catalog `iqkv.usage.metrics`). */
export const PLATFORM_MEMBERS_METRIC = "platform.members";

/** Metric key counting a tenant's venues; backs the per-plan venue allowance. */
export const CATALOG_VENUES_METRIC = "catalog.venues";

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
