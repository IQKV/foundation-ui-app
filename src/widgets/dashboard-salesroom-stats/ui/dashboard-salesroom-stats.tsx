import { Card, Group, SimpleGrid, Skeleton, Text, ThemeIcon } from "@mantine/core";
import { IconLayoutKanban, IconClipboardCheck } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { salesroomApi } from "@/shared/api";

export interface DashboardSalesroomStatsProps {
  tenantKey: string;
}

export function DashboardSalesroomStats({ tenantKey }: DashboardSalesroomStatsProps) {
  const { data: total, isLoading: totalLoading } = useQuery({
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

  return (
    <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
      <Card p="lg">
        <Group justify="space-between" mb="md">
          <ThemeIcon size="lg" radius="md" variant="light" color="indigo">
            <IconLayoutKanban size={20} />
          </ThemeIcon>
        </Group>
        <Text size="xl" fw={700} mb={4}>
          {totalLoading ? (
            <Skeleton height={28} width={48} radius="sm" />
          ) : (
            (total?.total.toLocaleString() ?? "—")
          )}
        </Text>
        <Text size="sm" c="dimmed">
          <Trans>Boards</Trans>
        </Text>
      </Card>

      <Card p="lg">
        <Group justify="space-between" mb="md">
          <ThemeIcon size="lg" radius="md" variant="light" color="green">
            <IconClipboardCheck size={20} />
          </ThemeIcon>
        </Group>
        <Text size="xl" fw={700} mb={4}>
          {approvedLoading ? (
            <Skeleton height={28} width={48} radius="sm" />
          ) : (
            (approved?.total.toLocaleString() ?? "—")
          )}
        </Text>
        <Text size="sm" c="dimmed">
          <Trans>Approved boards</Trans>
        </Text>
      </Card>
    </SimpleGrid>
  );
}
