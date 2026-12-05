import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowRight,
  IconBuilding,
  IconBuildingStore,
  IconCreditCard,
  IconFolder,
  IconPencil,
  IconSparkles,
  IconUserCircle,
  IconUsers,
} from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";

import { catalogApi } from "@/shared/api";
import { dayjs } from "@/shared/lib/date-utils";
import { getSubscriptionStatusColor } from "@/shared/lib/color-utils";
import { useActiveSubscription } from "@/features/manage-billing";
import { VenueSemanticSearchWidget } from "@/features/venue-semantic-search";
import classes from "./dashboard-my-day-panels.module.css";

export function VenueIntelligencePanel({ tenantKey }: { tenantKey: string }) {
  const [submittedQuery, setSubmittedQuery] = useState("");
  const { data, isFetching, isError } = useQuery({
    queryKey: ["tenant", tenantKey, "catalog", "semantic-search", submittedQuery],
    queryFn: () => catalogApi.semanticSearch({ q: submittedQuery, limit: 4 }),
    enabled: submittedQuery.trim().length > 0,
    staleTime: 2 * 60 * 1000,
    retry: false,
  });

  return (
    <Card withBorder radius="lg" p="lg" className={classes.intelligenceCard}>
      <Group justify="space-between" align="flex-start" mb="md" gap="md">
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size="lg" variant="light" color="violet" radius="md">
            <IconSparkles size={20} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700}>
              <Trans>Venue intelligence</Trans>
            </Text>
            <Text size="sm" c="dimmed">
              <Trans>Search your catalog by event needs, atmosphere, or must-have details.</Trans>
            </Text>
          </Stack>
        </Group>
        <Button
          component={Link}
          to="/venues/add"
          variant="subtle"
          size="xs"
          rightSection={<IconArrowRight size={14} />}
        >
          <Trans>Import venue details</Trans>
        </Button>
      </Group>

      <VenueSemanticSearchWidget
        onSearch={setSubmittedQuery}
        onClear={() => setSubmittedQuery("")}
        isSearching={isFetching}
      />

      {submittedQuery && (
        <Box mt="md" aria-live="polite">
          {isError ? (
            <Text size="sm" c="dimmed">
              <Trans>AI venue search is unavailable right now. Try again in a moment.</Trans>
            </Text>
          ) : isFetching && !data ? (
            <Stack gap="sm">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} height={54} radius="sm" />
              ))}
            </Stack>
          ) : data?.items.length ? (
            <Stack gap="xs">
              <Text size="xs" fw={600} c="dimmed" tt="uppercase">
                <Trans>Best matches</Trans>
              </Text>
              {data.items.map((venue) => (
                <Group
                  key={venue.id}
                  justify="space-between"
                  wrap="nowrap"
                  className={classes.venueResult}
                >
                  <Stack gap={2} className={classes.venueInfo}>
                    <Link
                      to="/venues/$venueId"
                      params={{ venueId: venue.id }}
                      className={classes.venueNameLink}
                    >
                      {venue.name}
                    </Link>
                    <Text size="xs" c="dimmed" lineClamp={1}>
                      {venue.city || venue.address || <Trans>Location not set</Trans>}
                      {" · "}
                      <Trans>{Math.round(venue.similarity * 100)}% match</Trans>
                    </Text>
                  </Stack>
                  <VenueActionLinks venueId={venue.id} />
                </Group>
              ))}
            </Stack>
          ) : (
            <Text size="sm" c="dimmed">
              <Trans>No venues matched those requirements. Try changing your search.</Trans>
            </Text>
          )}
        </Box>
      )}
    </Card>
  );
}

function VenueActionLinks({ venueId }: { venueId: string }) {
  const { t } = useLingui();

  return (
    <Group gap={4} wrap="nowrap" className={classes.resultActions}>
      <Tooltip label={t`Research venue`} withArrow>
        <Link
          to="/venues/$venueId/research"
          params={{ venueId }}
          className={classes.iconLink}
          aria-label={t`Research venue`}
        >
          <IconPencil size={16} />
        </Link>
      </Tooltip>
      <Tooltip label={t`Open files`} withArrow>
        <Link
          to="/venues/$venueId/files"
          params={{ venueId }}
          className={classes.iconLink}
          aria-label={t`Open files`}
        >
          <IconFolder size={16} />
        </Link>
      </Tooltip>
    </Group>
  );
}

export function RecentCatalogCard({ tenantKey }: { tenantKey: string }) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["tenant", tenantKey, "catalog", "recent"],
    queryFn: () => catalogApi.listVenues({ limit: 4, offset: 0 }),
    enabled: !!tenantKey,
    staleTime: 60 * 1000,
    retry: false,
  });

  return (
    <Card withBorder radius="lg" p={0}>
      <Card.Section px="xl" py="lg">
        <Group justify="space-between" align="flex-start" gap="md">
          <Stack gap={4}>
            <Text fw={600}>
              <Trans>Recently added</Trans>
            </Text>
            <Text size="sm" c="dimmed" opacity={0.75}>
              <Trans>Pick up where you left off in your venue catalog.</Trans>
            </Text>
          </Stack>
          <Button
            component={Link}
            to="/venues"
            variant="subtle"
            size="xs"
            rightSection={<IconArrowRight size={14} />}
          >
            <Trans>View all</Trans>
          </Button>
        </Group>
      </Card.Section>
      <Divider />

      {isLoading ? (
        <Stack gap={0} p="sm">
          {[0, 1, 2].map((item) => (
            <Group key={item} p="sm" wrap="nowrap">
              <Skeleton circle height={36} />
              <Stack gap={6} className={classes.skeletonText}>
                <Skeleton height={14} width="45%" />
                <Skeleton height={12} width="28%" />
              </Stack>
            </Group>
          ))}
        </Stack>
      ) : isError ? (
        <Text size="sm" c="dimmed" p="lg">
          <Trans>Recent venues are unavailable right now.</Trans>
        </Text>
      ) : data?.items.length ? (
        <Stack gap={0}>
          {data.items.map((venue) => (
            <Box key={venue.id} className={classes.venueRow}>
              <Group gap="sm" wrap="nowrap" className={classes.venueInfo}>
                <ThemeIcon size={36} variant="light" color="teal" radius="md">
                  <IconBuildingStore size={18} />
                </ThemeIcon>
                <Stack gap={2} className={classes.venueInfo}>
                  <Link
                    to="/venues/$venueId"
                    params={{ venueId: venue.id }}
                    className={classes.venueNameLink}
                  >
                    {venue.name}
                  </Link>
                  <Text size="xs" c="dimmed" truncate>
                    {venue.city || venue.address || <Trans>Location not set</Trans>}
                  </Text>
                </Stack>
              </Group>
              <Group gap={4} wrap="nowrap" className={classes.venueActions}>
                <Text size="xs" c="dimmed" className={classes.venueDate}>
                  {dayjs(venue.createdAt).format("MMM D")}
                </Text>
                <VenueActionLinks venueId={venue.id} />
              </Group>
            </Box>
          ))}
        </Stack>
      ) : (
        <Stack align="center" gap="xs" p="xl">
          <ThemeIcon size={42} variant="light" color="teal" radius="md">
            <IconBuildingStore size={21} />
          </ThemeIcon>
          <Text fw={600} size="sm">
            <Trans>Your catalog is ready to grow</Trans>
          </Text>
          <Text size="sm" c="dimmed" ta="center">
            <Trans>
              Add a venue to start collecting details, files, and research in one place.
            </Trans>
          </Text>
          <Button component={Link} to="/venues/add" size="xs" mt="xs">
            <Trans>Add your first venue</Trans>
          </Button>
        </Stack>
      )}
    </Card>
  );
}

export function WorkspaceCard({
  tenantName,
  tenantLoading,
  membersLoading,
  memberCount,
  canManageMembers,
}: {
  tenantName?: string;
  tenantLoading: boolean;
  membersLoading: boolean;
  memberCount?: number;
  canManageMembers: boolean;
}) {
  return (
    <Card withBorder radius="lg" p={0}>
      <Card.Section px="xl" py="lg">
        <Group justify="space-between" align="center">
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size="lg" variant="light" color="blue" radius="md">
              <IconBuilding size={19} />
            </ThemeIcon>
            <Stack gap={4}>
              <Text fw={600}>
                <Trans>Tenant workspace</Trans>
              </Text>
              {tenantLoading ? (
                <Skeleton height={14} width={120} />
              ) : (
                <Text size="sm" c="dimmed" opacity={0.75} lineClamp={1}>
                  {tenantName}
                </Text>
              )}
            </Stack>
          </Group>
          {canManageMembers && (
            <Button
              component={Link}
              to="/members"
              variant="subtle"
              size="xs"
              rightSection={<IconArrowRight size={14} />}
            >
              <Trans>Manage</Trans>
            </Button>
          )}
        </Group>
      </Card.Section>

      <Divider />

      <Box px="xl" py="lg">
        <Group justify="space-between" align="center">
          <Group gap="xs">
            <ThemeIcon size="sm" variant="light" color="blue" radius="sm">
              <IconUsers size={14} />
            </ThemeIcon>
            <Text size="sm" c="dimmed" opacity={0.75}>
              <Trans>Workspace members</Trans>
            </Text>
          </Group>
          {membersLoading ? (
            <Skeleton height={20} width={36} />
          ) : (
            <Text fw={700}>{memberCount?.toLocaleString() ?? "—"}</Text>
          )}
        </Group>
      </Box>
    </Card>
  );
}

export function DashboardSubscriptionCard({
  tenantKey,
  personal,
}: {
  tenantKey: string | null;
  personal: boolean;
}) {
  const {
    data: subscription,
    isLoading,
    isError,
    error,
  } = useActiveSubscription(tenantKey, personal);
  const hasNoSubscription = isAxiosError(error) && error.response?.status === 404;

  return (
    <Card withBorder radius="lg" p={0}>
      <Card.Section px="xl" py="lg">
        <Group justify="space-between" align="center">
          <Group gap="sm">
            <ThemeIcon size="lg" variant="light" color="violet" radius="md">
              <IconCreditCard size={19} />
            </ThemeIcon>
            <Text fw={600}>
              <Trans>Active subscription</Trans>
            </Text>
          </Group>
          {!isLoading && subscription && (
            <Badge
              color={getSubscriptionStatusColor(subscription.status)}
              variant="light"
              radius="sm"
            >
              {subscription.status}
            </Badge>
          )}
        </Group>
      </Card.Section>

      <Divider />

      <Box px="xl" py="lg">
        {isLoading ? (
          <Stack gap="sm">
            <Skeleton height={24} width="52%" />
            <Skeleton height={14} width="72%" />
          </Stack>
        ) : isError && !hasNoSubscription ? (
          <Text size="sm" c="dimmed" opacity={0.75}>
            <Trans>Subscription details could not be loaded.</Trans>
          </Text>
        ) : subscription ? (
          <Stack gap="xs">
            <Text size="lg" fw={700}>
              {subscription.planId}
            </Text>
            {subscription.isInTrial ? (
              <Text size="sm" c="dimmed" opacity={0.75}>
                {subscription.trialDaysLeft && subscription.trialDaysLeft > 0 ? (
                  <Trans>{subscription.trialDaysLeft} trial days remaining</Trans>
                ) : (
                  <Trans>Trial period is active</Trans>
                )}
              </Text>
            ) : (
              <Text size="sm" c="dimmed" opacity={0.75}>
                {subscription.cancelAtPeriodEnd ? (
                  <Trans>
                    Access ends {dayjs(subscription.currentPeriodEnd).format("MMM D, YYYY")}
                  </Trans>
                ) : (
                  <Trans>Renews {dayjs(subscription.currentPeriodEnd).format("MMM D, YYYY")}</Trans>
                )}
              </Text>
            )}
          </Stack>
        ) : (
          <Stack gap="xs">
            <Text size="md" fw={600}>
              <Trans>No active subscription</Trans>
            </Text>
            <Text size="sm" c="dimmed" opacity={0.75}>
              <Trans>Explore plans to unlock more workspace capacity and features.</Trans>
            </Text>
          </Stack>
        )}

        <Button component={Link} to="/billing" variant="light" size="sm" fullWidth mt="lg">
          {subscription ? <Trans>Manage subscription</Trans> : <Trans>View plans</Trans>}
        </Button>
      </Box>
    </Card>
  );
}

export function PersonalWorkspaceCard() {
  return (
    <Card withBorder radius="lg" p={0}>
      <Card.Section px="xl" py="lg">
        <Group gap="sm">
          <ThemeIcon size="lg" variant="light" color="teal" radius="md">
            <IconUserCircle size={19} />
          </ThemeIcon>
          <Text fw={600}>
            <Trans>Make this workspace yours</Trans>
          </Text>
        </Group>
      </Card.Section>

      <Divider />

      <Box px="xl" py="lg">
        <Stack gap="xs">
          <Button
            component={Link}
            to="/team"
            variant="light"
            color="gray"
            justify="space-between"
            rightSection={<IconArrowRight size={15} />}
          >
            <Trans>Manage your team</Trans>
          </Button>
          <Button
            component={Link}
            to="/account/settings/general"
            variant="light"
            color="gray"
            justify="space-between"
            rightSection={<IconArrowRight size={15} />}
          >
            <Trans>Update your profile</Trans>
          </Button>
        </Stack>
      </Box>
    </Card>
  );
}
