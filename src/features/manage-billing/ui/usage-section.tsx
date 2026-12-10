import {
  Anchor,
  Group,
  Paper,
  Progress,
  Skeleton,
  Stack,
  Text,
} from "@mantine/core";
import { Trans } from "@lingui/react/macro";

import { PLATFORM_MEMBERS_METRIC, formatUsageValue, metricDisplayLabel } from "@/entities/usage";
import { useEntitlementsContext } from "../model/entitlements-context";

export function UsageSection() {
  const { entitlements, getQuota } = useEntitlementsContext();
  const { data, isLoading, isError } = entitlements;

  const consumed = data?.consumed ?? {};
  const meters = data?.planEntitlement?.meters ?? {};

  const memberLimit = getQuota("maxUsers");
  const membersUsed = consumed[PLATFORM_MEMBERS_METRIC];

  const meteredEntries = Object.entries(meters).filter(([k]) => k !== PLATFORM_MEMBERS_METRIC);

  const unlimited = memberLimit === 0;
  const memberPct =
    !unlimited && memberLimit > 0 && membersUsed != null
      ? Math.min(100, (membersUsed / memberLimit) * 100)
      : 0;

  // Derive reset date from currentPeriodEnd if available
  const resetDate = data?.currentPeriodEnd
    ? new Date(data.currentPeriodEnd).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : null;

  return (
    <Paper withBorder p="md" radius="md" data-testid="usage-section">
      <Stack gap="sm">
        {/* Header */}
        <Group justify="space-between" align="flex-start">
          <Stack gap={2}>
            <Text size="sm" fw={600}>
              <Trans>Usage this period</Trans>
            </Text>
            {resetDate && (
              <Text size="xs" c="dimmed">
                <Trans>Resets on {resetDate}</Trans>
              </Text>
            )}
          </Stack>
          <Anchor size="xs" c="dimmed">
            <Trans>Token usage →</Trans>
          </Anchor>
        </Group>

        {isLoading ? (
          <Skeleton height={48} radius="sm" />
        ) : isError || membersUsed == null ? (
          <Text size="xs" c="dimmed">
            <Trans>Usage data is not available yet.</Trans>
          </Text>
        ) : (
          <Stack gap="md">
            {/* Members / seats row */}
            <Stack gap={4}>
              <Group justify="space-between">
                <Text size="xs" fw={500}>
                  <Trans>Members</Trans>
                </Text>
                <Text size="xs" c="dimmed" data-testid="usage-members-count">
                  {unlimited
                    ? `${membersUsed.toLocaleString()} used`
                    : `${membersUsed.toLocaleString()} / ${memberLimit.toLocaleString()}`}
                </Text>
              </Group>
              {!unlimited && (
                <Progress
                  value={memberPct}
                  size="xs"
                  radius="xl"
                  color={memberPct >= 90 ? "red" : "dark"}
                />
              )}
            </Stack>

            {/* Per-plan metered allowances */}
            {meteredEntries.map(([metricKey, meter]) => {
              const used = consumed[metricKey] ?? 0;
              const isUnlimited = meter.limit === 0;
              const pct = !isUnlimited ? Math.min(100, (used / meter.limit) * 100) : 0;
              const label = metricDisplayLabel(metricKey, meter.unit);
              const usedFormatted = formatUsageValue(used, meter.unit as any);
              const limitFormatted = formatUsageValue(meter.limit, meter.unit as any);
              return (
                <Stack key={metricKey} gap={4}>
                  <Group justify="space-between">
                    <Text size="xs" fw={500} style={{ textTransform: "capitalize" }}>
                      {label}
                    </Text>
                    <Text size="xs" c="dimmed" data-testid={`usage-${label}-count`}>
                      {isUnlimited
                        ? `${usedFormatted} used`
                        : `${usedFormatted} / ${limitFormatted}`}
                    </Text>
                  </Group>
                  {!isUnlimited && (
                    <Progress
                      value={pct}
                      size="xs"
                      radius="xl"
                      color={pct >= 90 ? "red" : pct >= 70 ? "orange" : "dark"}
                    />
                  )}
                </Stack>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
