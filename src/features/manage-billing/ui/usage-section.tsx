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
import { IconChartBar } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";

import { PLATFORM_MEMBERS_METRIC, findUsageEntry, formatUsageValue } from "@/entities/usage";
import { useUsage } from "../model/use-usage";
import { useQuota } from "../model/entitlements-context";

/** Last dotted segment of a metric key, e.g. "platform.storage.bytes" → "bytes". */
function metricLabel(metric: string): string {
  return metric.split(".").pop() ?? metric;
}

/**
 * Consumption-vs-allowance view for the current billing subject.
 *
 * Members are measured against the plan's `maxUsers` quota; every other metered metric is
 * listed as a raw total (its per-plan allowance is not exposed to the UI yet).
 */
export function UsageSection() {
  const { data: usage, isLoading, isError } = useUsage();
  const memberLimit = useQuota("maxUsers");

  const used = findUsageEntry(usage, PLATFORM_MEMBERS_METRIC)?.value;
  const others = (usage?.metrics ?? []).filter((entry) => entry.metric !== PLATFORM_MEMBERS_METRIC);

  const unlimited = memberLimit === 0;
  const pct =
    !unlimited && memberLimit > 0 && used != null ? Math.min(100, (used / memberLimit) * 100) : 0;

  return (
    <Paper withBorder p="xl" radius="md" data-testid="usage-section">
      <Stack gap="lg">
        <Group align="flex-start" wrap="nowrap" gap="lg">
          <ThemeIcon size={48} radius="md" variant="light" color="teal">
            <IconChartBar size={28} />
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
        ) : isError || used == null ? (
          <Text size="sm" c="dimmed">
            <Trans>Usage data is not available yet.</Trans>
          </Text>
        ) : (
          <Stack gap="xs">
            <Group justify="space-between">
              <Text size="sm" fw={500}>
                <Trans>Members</Trans>
              </Text>
              <Text size="sm" data-testid="usage-members-count">
                {unlimited ? (
                  <Trans>{used.toLocaleString()} used</Trans>
                ) : (
                  <Trans>
                    {used.toLocaleString()} of {memberLimit.toLocaleString()}
                  </Trans>
                )}
              </Text>
            </Group>
            {!unlimited && (
              <Progress value={pct} size="md" radius="xl" color={pct >= 90 ? "red" : "teal"} />
            )}
          </Stack>
        )}

        {others.length > 0 && (
          <>
            <Divider />
            <Stack gap="sm">
              {others.map((entry) => (
                <Group key={entry.metric} justify="space-between">
                  <Text size="sm">{metricLabel(entry.metric)}</Text>
                  <Text size="sm" c="dimmed">
                    {formatUsageValue(entry.value, entry.unit)}
                  </Text>
                </Group>
              ))}
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}
