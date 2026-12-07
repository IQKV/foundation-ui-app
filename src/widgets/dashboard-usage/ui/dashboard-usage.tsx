import { Box, Card, Group, Progress, Skeleton, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconUsers } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";

import { PLATFORM_MEMBERS_METRIC, findUsageEntry } from "@/entities/usage";
import { useQuota, useUsage } from "@/features/manage-billing";

/**
 * Tenant-scope dashboard widget: members used against the plan's seat (`maxUsers`) quota.
 *
 * Consumption comes from the usage API; the allowance from the active subscription's
 * entitlements. A tough quota of `0` means unlimited, so the meter is hidden.
 */
export function DashboardUsage() {
  const { data: usage, isLoading, isError } = useUsage();
  const memberLimit = useQuota("maxUsers");

  const used = findUsageEntry(usage, PLATFORM_MEMBERS_METRIC)?.value;
  const unlimited = memberLimit === 0;
  const pct =
    !unlimited && memberLimit > 0 && used != null ? Math.min(100, (used / memberLimit) * 100) : 0;

  return (
    <Card p="lg" radius="lg" data-testid="dashboard-usage">
      <Group gap="sm" mb="md">
        <ThemeIcon size="lg" radius="md" variant="light" color="indigo">
          <IconUsers size={18} />
        </ThemeIcon>
        <Box>
          <Text fw={600} size="sm">
            <Trans>Seats</Trans>
          </Text>
          <Text size="xs" c="dimmed">
            <Trans>Members in your workspace</Trans>
          </Text>
        </Box>
      </Group>

      {isLoading ? (
        <Skeleton height={40} radius="sm" />
      ) : isError || used == null ? (
        <Text size="sm" c="dimmed">
          <Trans>Usage data is not available yet.</Trans>
        </Text>
      ) : (
        <Stack gap="xs">
          {!unlimited && (
            <Progress
              value={pct}
              size="md"
              radius="xl"
              color={pct >= 90 ? "red" : pct >= 75 ? "orange" : "indigo"}
            />
          )}
          <Group justify="space-between">
            <Text size="sm" fw={600} data-testid="dashboard-usage-count">
              {used.toLocaleString()}
            </Text>
            <Text size="xs" c="dimmed">
              {unlimited ? (
                <Trans>Unlimited</Trans>
              ) : (
                <Trans>{memberLimit.toLocaleString()} included</Trans>
              )}
            </Text>
          </Group>
        </Stack>
      )}
    </Card>
  );
}
