import {
  Divider,
  Group,
  Paper,
  Progress,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { ChartBar } from "lucide-react";
import { Trans } from "@lingui/react/macro";

import { PLATFORM_MEMBERS_METRIC, formatUsageValue, metricDisplayLabel } from "@/entities/usage";
import { useEntitlementsContext } from "../model/entitlements-context";

/**
 * Consumption-vs-allowance view for the current billing subject.
 *
 * Uses the `consumed` map and `planEntitlement.meters` from the entitlements response so
 * every metered metric with a declared limit gets a progress bar — no second API call needed.
 */
export function UsageSection() {
  const { entitlements, getQuota } = useEntitlementsContext();
  const { data, isLoading, isError } = entitlements;

  const consumed = data?.consumed ?? {};
  const meters = data?.planEntitlement?.meters ?? {};

  // platform.members is backed by the typed maxUsers quota, not necessarily in meters
  const memberLimit = getQuota("maxUsers");
  const membersUsed = consumed[PLATFORM_MEMBERS_METRIC];

  // All metrics that have an allowance declared in the plan's meters map.
  // platform.members is already shown by the dedicated Members bar above.
  const meteredEntries = Object.entries(meters).filter(([k]) => k !== PLATFORM_MEMBERS_METRIC);

  const unlimited = memberLimit === 0;
  const memberPct =
    !unlimited && memberLimit > 0 && membersUsed != null
      ? Math.min(100, (membersUsed / memberLimit) * 100)
      : 0;

  return (
    <Paper withBorder p="xl" radius="md" data-testid="usage-section">
      <Stack gap="lg">
        <Group align="flex-start" wrap="nowrap" gap="lg">
          <ThemeIcon size={48} radius="md" variant="light" color="teal">
            <ChartBar size={28} />
          </ThemeIcon>

          <Stack gap={4}>
            <Title order={3}>
              <Trans>Usage</Trans>
            </Title>
            <Text size="sm" c="dimmed">
              <Trans>Resource consumption for the current billing period.</Trans>
            </Text>
          </Stack>
        </Group>

        <Divider />

        {isLoading ? (
          <Skeleton height={48} radius="sm" />
        ) : isError || membersUsed == null ? (
          <Text size="sm" c="dimmed">
            <Trans>Usage data is not available yet.</Trans>
          </Text>
        ) : (
          <Stack gap="lg">
            {/* Members — backed by maxUsers quota */}
            <Stack gap="xs">
              <Group justify="space-between">
                <Text size="sm" fw={500}>
                  <Trans>Members</Trans>
                </Text>
                <Text size="sm" data-testid="usage-members-count">
                  {unlimited ? (
                    <Trans>{membersUsed.toLocaleString()} used</Trans>
                  ) : (
                    <Trans>
                      {membersUsed.toLocaleString()} of {memberLimit.toLocaleString()}
                    </Trans>
                  )}
                </Text>
              </Group>
              {!unlimited && (
                <Progress
                  value={memberPct}
                  size="md"
                  radius="xl"
                  color={memberPct >= 90 ? "red" : "teal"}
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
                <Stack key={metricKey} gap="xs">
                  <Group justify="space-between">
                    <Text size="sm" fw={500} style={{ textTransform: "capitalize" }}>
                      {label}
                    </Text>
                    <Text size="sm" data-testid={`usage-${label}-count`}>
                      {isUnlimited ? (
                        <Trans>{usedFormatted} used</Trans>
                      ) : (
                        <Trans>
                          {usedFormatted} of {limitFormatted}
                        </Trans>
                      )}
                    </Text>
                  </Group>
                  {!isUnlimited && (
                    <Progress
                      value={pct}
                      size="md"
                      radius="xl"
                      color={pct >= 90 ? "red" : "teal"}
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
