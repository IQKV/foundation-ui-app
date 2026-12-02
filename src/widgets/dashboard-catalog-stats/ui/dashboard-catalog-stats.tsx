import { Card, Group, SimpleGrid, Skeleton, Text, ThemeIcon } from "@mantine/core";
import { IconBuildingStore } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { catalogApi } from "@/shared/api";

export interface DashboardCatalogStatsProps {
  tenantKey: string;
}

export function DashboardCatalogStats({ tenantKey }: DashboardCatalogStatsProps) {
  const { data: venueCount, isLoading } = useQuery({
    queryKey: ["tenant", tenantKey, "catalog", "venues", "count"],
    queryFn: () => catalogApi.getVenueCount(),
    enabled: !!tenantKey,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  return (
    <SimpleGrid cols={1} spacing="md">
      <Card p="lg">
        <Group justify="space-between" mb="md">
          <ThemeIcon size="lg" radius="md" variant="light" color="teal">
            <IconBuildingStore size={20} />
          </ThemeIcon>
        </Group>
        <Text size="xl" fw={700} mb={4}>
          {isLoading ? (
            <Skeleton height={28} width={48} radius="sm" />
          ) : (
            (venueCount?.toLocaleString() ?? "—")
          )}
        </Text>
        <Text size="sm" c="dimmed">
          <Trans>Venues</Trans>
        </Text>
      </Card>
    </SimpleGrid>
  );
}
