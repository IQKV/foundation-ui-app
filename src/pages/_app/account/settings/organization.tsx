import { createElement, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Container,
  Group,
  TextInput,
  Paper,
  ActionIcon,
  Tooltip,
  Text,
  Stack,
  Button,
  ThemeIcon,
  Title,
  Badge,
  Box,
  Skeleton,
  Alert,
  CloseButton,
} from "@mantine/core";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import {
  IconBuilding,
  IconArrowRight,
  IconRefresh,
  IconSearch,
  IconX,
  IconAlertCircle,
  IconPlus,
} from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { iamApi, authApi, type UserMembership } from "@/shared/api";
import { setTokens } from "@/processes/session";
import { PageHeader } from "@/shared/ui";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { guardMultiTenantRoute } from "@/app/config";
import classes from "./organization.module.css";

function membershipStatusColor(status: string): string {
  if (status === "ACTIVE") return "green";
  if (status === "SUSPENDED") return "orange";
  return "gray";
}

export const Route = createFileRoute("/_app/account/settings/organization")({
  beforeLoad: () => {
    guardMultiTenantRoute();
  },
  component: OrganizationsPage,
});

function OrganizationsPage() {
  const { t } = useLingui();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [switchingTenantKey, setSwitchingTenantKey] = useState<string | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["my-memberships"],
    queryFn: () => iamApi.listMyMemberships(),
  });

  const exchangeMutation = useMutation({
    mutationFn: ({ tenantKey }: { tenantKey: string; isPersonal: boolean }) =>
      authApi.exchangeTenant(tenantKey),
    onSuccess: async (res, { isPersonal }) => {
      setTokens(res.accessToken, res.refreshToken, res.tenantKey, isPersonal);
      queryClient.removeQueries();
      void navigate({ to: "/members" });
    },
    onError: () => {
      notifications.show({
        title: t`Switch failed`,
        message: t`Could not switch organization.`,
        color: "red",
        icon: createElement(IconX, { size: 16 }),
      });
    },
    onSettled: () => {
      setSwitchingTenantKey(null);
    },
  });

  // isPersonal = true marks the user's personal workspace (backend: Tenant.isInternal).
  // It is hidden from end users — show only real organization memberships.
  // If no real orgs exist at all, fall through to the empty-state CTA.
  const allMemberships = data ?? [];
  const orgMemberships = allMemberships.filter((m) => !m.isPersonal);
  const hasOnlyPersonalWorkspace =
    !isLoading && allMemberships.length > 0 && orgMemberships.length === 0;

  const records = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orgMemberships;
    return orgMemberships.filter((m) => {
      return (
        m.tenantName.toLowerCase().includes(q) ||
        m.tenantKey.toLowerCase().includes(q) ||
        (m.authorities || []).some((a) => a.toLowerCase().includes(q))
      );
    });
  }, [orgMemberships, search]);

  return (
    <Container size="xl" py={0} data-testid={TestSelectors.ORGANIZATION_SETTINGS_PAGE}>
      <PageTitle segments={[t`Organizations`]} />
      <PageHeader
        title={<Trans>Organizations</Trans>}
        breadcrumbs={[
          { label: <Trans>Home</Trans>, to: "/" },
          { label: <Trans>Account Settings</Trans> },
          { label: <Trans>Organizations</Trans> },
        ]}
      />

      {/* Empty state: user only has a personal workspace — prompt to create an org */}
      {hasOnlyPersonalWorkspace ? (
        <Paper withBorder radius="md" p="xl">
          <Stack align="center" gap="md" py="xl">
            <ThemeIcon size={56} radius="xl" variant="light" color="blue">
              <IconBuilding size={28} />
            </ThemeIcon>
            <Stack align="center" gap={4}>
              <Title order={4}>
                <Trans>No organizations yet</Trans>
              </Title>
              <Text size="sm" c="dimmed" ta="center" maw={380}>
                <Trans>
                  You're currently using your personal workspace. Create an organization to
                  collaborate with others, manage members, and share resources.
                </Trans>
              </Text>
            </Stack>
            <Button
              leftSection={<IconPlus size={16} />}
              onClick={() => void navigate({ to: "/create-organization" })}
              data-testid={TestSelectors.ORGANIZATION_SETTINGS_PAGE_CREATE_ORG_BUTTON}
            >
              <Trans>Create Organization</Trans>
            </Button>
          </Stack>
        </Paper>
      ) : (
        <Paper
          withBorder
          radius="md"
          className={classes.panel}
          data-testid={TestSelectors.ORGANIZATION_SETTINGS_PAGE_TABLE}
        >
          <Group
            justify="space-between"
            align="center"
            px="md"
            py="sm"
            className={classes.panelHeader}
          >
            <Group gap="xs">
              <Text fw={600} size="sm">
                <Trans>Organizations</Trans>
              </Text>
              {!isLoading && (
                <Badge variant="light" color="gray" size="sm" radius="sm">
                  {orgMemberships.length}
                </Badge>
              )}
            </Group>
            <Group gap="xs" className={classes.panelControls}>
              <TextInput
                placeholder={t`Search organizations…`}
                leftSection={<IconSearch size={14} />}
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                size="xs"
                className={classes.searchInput}
                rightSection={
                  search ? <CloseButton size="xs" onClick={() => setSearch("")} /> : null
                }
                data-testid={TestSelectors.ORGANIZATION_SETTINGS_PAGE_SEARCH_INPUT}
              />

              <Tooltip label={t`Refresh`} withArrow>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  size="sm"
                  onClick={() => void refetch()}
                  loading={isFetching}
                  data-testid={TestSelectors.ORGANIZATION_SETTINGS_PAGE_REFRESH_BUTTON}
                >
                  <IconRefresh size={15} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Group>

          {isError && records.length > 0 && (
            <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" m="md">
              <Trans>Could not load organizations.</Trans>{" "}
              <Text
                component="span"
                size="sm"
                c="red"
                className={classes.retryLink}
                onClick={() => void refetch()}
              >
                <Trans>Retry</Trans>
              </Text>
            </Alert>
          )}

          {isLoading ? (
            <Stack gap={0}>
              {Array.from({ length: 5 }).map((_, i) => (
                <Box key={i} px="md" py="sm" className={classes.row}>
                  <Group gap="sm">
                    <Skeleton circle height={32} width={32} />
                    <Stack gap={4} className={classes.flexOne}>
                      <Skeleton height={12} width="30%" radius="sm" />
                      <Skeleton height={10} width="20%" radius="sm" />
                    </Stack>
                    <Skeleton height={20} width={60} radius="xl" />
                  </Group>
                </Box>
              ))}
            </Stack>
          ) : isError && records.length === 0 ? (
            <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" m="md">
              <Trans>Could not load organizations.</Trans>{" "}
              <Text
                component="span"
                size="sm"
                c="red"
                className={classes.retryLink}
                onClick={() => void refetch()}
              >
                <Trans>Retry</Trans>
              </Text>
            </Alert>
          ) : records.length === 0 ? (
            <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
              {search.trim() ? <Trans>No matches.</Trans> : <Trans>No organizations found.</Trans>}
            </Text>
          ) : (
            <Stack gap={0} role="list" aria-label={t`Organizations`}>
              {records.map((m: UserMembership) => {
                const isOwner = (m.authorities || []).includes("TENANT_OWNER");

                return (
                  <Box key={m.tenantKey} px="md" py="sm" className={classes.row} role="listitem">
                    <Group justify="space-between" className={classes.organizationRow}>
                      <Group gap="sm" wrap="nowrap" className={classes.organizationIdentity}>
                        <Box className={classes.organizationIcon}>
                          <IconBuilding size={16} />
                        </Box>
                        <Stack gap={1} className={classes.organizationText}>
                          <Text size="sm" fw={500} className={classes.lineTight}>
                            {m.tenantName}
                          </Text>
                          <Text size="xs" c="dimmed" className={classes.lineTight}>
                            {m.tenantKey}
                          </Text>
                        </Stack>
                      </Group>
                      <Group gap="xs" wrap="wrap" className={classes.organizationMetadata}>
                        <Badge
                          variant="light"
                          color={membershipStatusColor(m.status)}
                          size="xs"
                          radius="sm"
                        >
                          {m.status}
                        </Badge>
                        {(m.authorities || []).map((authority) => (
                          <Badge
                            key={authority}
                            variant="light"
                            color="violet"
                            size="xs"
                            radius="sm"
                          >
                            {authority}
                          </Badge>
                        ))}
                        {isOwner && (
                          <Tooltip label={t`Switch to organization`} withArrow>
                            <ActionIcon
                              variant="subtle"
                              color="gray"
                              size="sm"
                              onClick={() => {
                                setSwitchingTenantKey(m.tenantKey);
                                exchangeMutation.mutate({
                                  tenantKey: m.tenantKey,
                                  isPersonal: m.isPersonal,
                                });
                              }}
                              loading={
                                exchangeMutation.isPending && switchingTenantKey === m.tenantKey
                              }
                              aria-label={t`Switch to organization`}
                            >
                              <IconArrowRight size={16} />
                            </ActionIcon>
                          </Tooltip>
                        )}
                      </Group>
                    </Group>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Paper>
      )}
    </Container>
  );
}
