import { Card, Divider, Group, Skeleton, Stack, Text, ThemeIcon } from "@mantine/core";
import { IconBuildingStore, IconClipboardCheck, IconLayoutKanban } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";

import { CATALOG_VENUES_METRIC, findUsageEntry } from "@/entities/usage";
import { useEntitlements, useUsage } from "@/features/manage-billing";
import { salesroomApi } from "@/shared/api";

export interface DashboardWorkspacePulseProps {
  tenantKey: string;
}

/**
 * Compact, tenant-scope dashboard widget summarising shared Catalog and Salesroom activity
 * as a single card with one row per metric.
 */
export function DashboardWorkspacePulse({ tenantKey }: DashboardWorkspacePulseProps) {
  // Venue count comes from the metered usage total; the allowance from the active plan.
  const { data: usage, isLoading: usageLoading } = useUsage();
  const { data: entitlements, isLoading: entitlementsLoading } = useEntitlements();

  const { data: boards, isLoading: boardsLoading } = useQuery({
    queryKey: ["tenant", tenantKey, "salesroom", "boards", "count"],
    queryFn: () => salesroomApi.getBoardCount(),
    enabled: !!tenantKey,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const { data: approved, isLoading: approvedLoading } = useQuery({
    queryKey: ["tenant", tenantKey, "salesroom", "boards", "count", "APPROVED"],
    queryFn: () => salesroomApi.getBoardCount("APPROVED"),
    enabled: !!tenantKey,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const venueUsed = findUsageEntry(usage, CATALOG_VENUES_METRIC)?.value;
  const venueLimit = entitlements?.planEntitlement.meters?.[CATALOG_VENUES_METRIC]?.limit;
  const venueValue =
    venueUsed == null
      ? undefined
      : venueLimit != null && venueLimit > 0
        ? `${venueUsed.toLocaleString()} / ${venueLimit.toLocaleString()}`
        : venueUsed.toLocaleString();

  const rows = [
    {
      key: "venues",
      icon: <IconBuildingStore size={16} />,
      color: "teal",
      label: <Trans>Venues</Trans>,
      value: venueValue,
      loading: usageLoading || entitlementsLoading,
    },
    {
      key: "boards",
      icon: <IconLayoutKanban size={16} />,
      color: "indigo",
      label: <Trans>Boards</Trans>,
      value: boards?.total,
      loading: boardsLoading,
    },
    {
      key: "approved",
      icon: <IconClipboardCheck size={16} />,
      color: "green",
      label: <Trans>Approved boards</Trans>,
      value: approved?.total,
      loading: approvedLoading,
    },
  ];

  return (
    <Card withBorder radius="lg" p="lg">
      <Stack gap={4}>
        <Text fw={600}>
          <Trans>Workspace pulse</Trans>
        </Text>
        <Text size="sm" c="dimmed">
          <Trans>Shared Catalog and Salesroom activity across this workspace.</Trans>
        </Text>
      </Stack>
      <Divider my="sm" />
      <Stack gap="xs">
        {rows.map((row) => (
          <Group key={row.key} justify="space-between" wrap="nowrap">
            <Group gap="xs" wrap="nowrap">
              <ThemeIcon size="sm" variant="light" color={row.color} radius="sm">
                {row.icon}
              </ThemeIcon>
              <Text size="sm" c="dimmed">
                {row.label}
              </Text>
            </Group>
            {row.loading ? (
              <Skeleton height={18} width={28} radius="sm" />
            ) : (
              <Text size="sm" fw={700}>
                {row.value ?? "—"}
              </Text>
            )}
          </Group>
        ))}
      </Stack>
    </Card>
  );
}
