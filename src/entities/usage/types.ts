// Usage-metering DTOs — mirror of the billing service `usage` API (com.iqkv.foundation.billingservice.usage).

export type UsageSubjectType = "TENANT" | "USER";

export type UsageMetricUnit = "BYTES" | "COUNT" | "DURATION_MS" | "CURRENCY_MINOR" | "RATIO";

/**
 * One metric's recorded running total for a subject.
 * `unit` is null once the metric has been removed from the catalog.
 */
export interface UsageEntry {
  metric: string;
  unit: UsageMetricUnit | null;
  value: number;
  updatedAt: string;
}

/** All recorded running totals for the current subject. */
export interface SubjectUsage {
  subjectType: UsageSubjectType;
  subjectKey: string;
  metrics: UsageEntry[];
}
