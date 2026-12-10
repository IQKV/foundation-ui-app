import { createElement, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Stack,
  Paper,
  Text,
  Group,
  TextInput,
  Select,
  Button,
  Divider,
  Box,
  Badge,
  Loader,
  Skeleton,
  Alert,
  SimpleGrid,
  Title,
  ActionIcon,
  Tooltip,
  CloseButton,
} from "@mantine/core";
import { Building, Check, CircleAlert, ArrowRight, RefreshCw, Search, X } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { useForm } from "@mantine/form";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { iamApi, localesApi, authApi, type UserMembership } from "@/shared/api";
import { SettingsLayout } from "@/shared/ui";
import { useEditProfile, type EditProfileFormValues } from "@/features/edit-profile";
import { AvatarUpload } from "@/features/avatar";
import { useSession, setTokens } from "@/processes/session";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { isMultiTenantMode } from "@/app/config";
import classes from "./general.module.css";

function membershipStatusColor(status: string): string {
  if (status === "ACTIVE") return "green";
  if (status === "SUSPENDED") return "orange";
  return "gray";
}

export const Route = createFileRoute("/_app/account/settings/general")({
  component: GeneralSettingsPage,
});

function GeneralSettingsPage() {
  const { t } = useLingui();
  const { isAuthenticated } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [switchingTenantKey, setSwitchingTenantKey] = useState<string | null>(null);

  const {
    data: profile,
    isLoading: profileLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["me"],
    queryFn: () => iamApi.getMe(),
    enabled: isAuthenticated,
  });

  const { data: locales, isLoading: localesLoading } = useQuery({
    queryKey: ["locales"],
    queryFn: () => localesApi.list(),
    staleTime: Infinity,
  });

  // Fetch memberships only in multi-tenant mode — used to render the
  // organizations table (excluding the personal workspace).
  const {
    data: memberships,
    isLoading: membershipsLoading,
    isError: membershipsError,
    isFetching: membershipsFetching,
    refetch: refetchMemberships,
  } = useQuery({
    queryKey: ["me", "memberships"],
    queryFn: () => iamApi.listMyMemberships(),
    enabled: isAuthenticated && isMultiTenantMode,
    staleTime: 5 * 60_000,
  });

  // isPersonal = true marks the user's personal workspace (backend: Tenant.isInternal).
  // It is hidden from end users — show only real organization memberships.
  const orgMemberships = (memberships ?? []).filter((m) => !m.isPersonal);

  const records = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orgMemberships;
    return orgMemberships.filter(
      (m) =>
        m.tenantName.toLowerCase().includes(q) ||
        m.tenantKey.toLowerCase().includes(q) ||
        (m.authorities || []).some((a) => a.toLowerCase().includes(q)),
    );
  }, [orgMemberships, search]);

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
        icon: createElement(X, { size: 16 }),
      });
    },
    onSettled: () => {
      setSwitchingTenantKey(null);
    },
  });

  const localeOptions =
    locales?.map((l) => ({
      value: l.code,
      label: l.nativeName ? `${l.name} — ${l.nativeName}` : l.name,
    })) ?? [];

  const form = useForm<EditProfileFormValues>({
    initialValues: {
      firstName: "",
      lastName: "",
      locale: null,
    },
    validate: {
      firstName: (v) => (v.trim().length < 1 ? t`First name is required` : null),
      lastName: (v) => (v.trim().length < 1 ? t`Last name is required` : null),
    },
  });

  useEffect(() => {
    if (profile) {
      const values = {
        firstName: profile.firstName,
        lastName: profile.lastName,
        locale: profile.locale ?? null,
      };
      form.setInitialValues(values);
      form.setValues(values);
      form.resetDirty(values);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const mutation = useEditProfile({
    onSuccess: () => {
      form.resetDirty();
    },
  });

  const handleSubmit = form.onSubmit((values) => {
    mutation.mutate(values);
  });

  if (isError) {
    return (
      <SettingsLayout>
        <Alert
          icon={<CircleAlert size={16} />}
          title={t`Failed to load profile`}
          color="red"
          variant="light"
        >
          <Trans>Could not fetch your account details.</Trans>{" "}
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
      </SettingsLayout>
    );
  }

  return (
    <SettingsLayout>
      <PageTitle segments={[t`General Settings`]} />
      <Group
        justify="space-between"
        align="flex-end"
        className={classes.pageHeader}
        data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_PAGE}
      >
        <Box>
          <Title order={2} size="h3" fw={700}>
            <Trans>My profile</Trans>
          </Title>
          <Text c="dimmed" mt={4}>
            <Trans>Keep your account details up to date.</Trans>
          </Text>
        </Box>
      </Group>

      <Stack gap="xl">
        <Paper
          withBorder
          radius="lg"
          className={classes.profileCard}
          data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_PROFILE_SECTION}
        >
          <Box className={classes.profileBanner} aria-hidden="true" />

          <Box className={classes.profileBody}>
            <Box
              className={classes.avatarSection}
              data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_AVATAR_SECTION}
            >
              {profile && <AvatarUpload profile={profile} />}
            </Box>

            <form onSubmit={handleSubmit}>
              <Stack gap="md">
                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput
                    label={t`First name`}
                    placeholder={t`First name`}
                    disabled={profileLoading}
                    data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_FIRST_NAME_INPUT}
                    {...form.getInputProps("firstName")}
                  />
                  <TextInput
                    label={t`Last name`}
                    placeholder={t`Last name`}
                    disabled={profileLoading}
                    data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_LAST_NAME_INPUT}
                    {...form.getInputProps("lastName")}
                  />
                </SimpleGrid>

                <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
                  <TextInput
                    label={t`Email`}
                    value={profile?.email ?? ""}
                    readOnly
                    classNames={{ input: classes.readonlyInput }}
                    rightSection={
                      <Text size="xs" c="dimmed" pr={4}>
                        <Trans>read-only</Trans>
                      </Text>
                    }
                    rightSectionWidth={72}
                    data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_EMAIL_INPUT}
                  />
                  <Select
                    label={t`Language`}
                    placeholder={localesLoading ? t`Loading…` : t`Select language`}
                    data={localeOptions}
                    rightSection={localesLoading ? <Loader size="xs" /> : undefined}
                    disabled={localesLoading || profileLoading}
                    clearable
                    searchable
                    data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_LOCALE_SELECT}
                    {...form.getInputProps("locale")}
                  />
                </SimpleGrid>

                <Divider />

                <Group justify="flex-end" gap="sm">
                  <Button
                    variant="default"
                    onClick={() => form.reset()}
                    disabled={profileLoading || mutation.isPending || !form.isDirty()}
                  >
                    <Trans>Cancel</Trans>
                  </Button>
                  <Button
                    type="submit"
                    leftSection={<Check size={16} />}
                    loading={mutation.isPending}
                    disabled={profileLoading || !form.isDirty()}
                    data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_SAVE_BUTTON}
                  >
                    <Trans>Save profile</Trans>
                  </Button>
                </Group>
              </Stack>
            </form>
          </Box>
        </Paper>

        {/* Organizations Card — hidden in single-tenant mode */}
        {isMultiTenantMode && (
          <Paper
            withBorder
            radius="md"
            className={classes.panel}
            data-testid={TestSelectors.ACCOUNT_GENERAL_ACCOUNT_SETTINGS_ORGANIZATIONS_SECTION}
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
                {!membershipsLoading && (
                  <Badge variant="light" color="gray" size="sm" radius="sm">
                    {orgMemberships.length}
                  </Badge>
                )}
              </Group>
              <Group gap="xs" className={classes.panelControls}>
                <TextInput
                  placeholder={t`Search organizations…`}
                  leftSection={<Search size={14} />}
                  value={search}
                  onChange={(e) => setSearch(e.currentTarget.value)}
                  size="xs"
                  className={classes.searchInput}
                  rightSection={
                    search ? <CloseButton size="xs" onClick={() => setSearch("")} /> : null
                  }
                />
                <Tooltip label={t`Refresh`} withArrow>
                  <ActionIcon
                    variant="subtle"
                    color="gray"
                    size="sm"
                    onClick={() => void refetchMemberships()}
                    loading={membershipsFetching}
                  >
                    <RefreshCw size={15} />
                  </ActionIcon>
                </Tooltip>
              </Group>
            </Group>

            {membershipsError && records.length > 0 && (
              <Alert icon={<CircleAlert size={16} />} color="red" variant="light" m="md">
                <Trans>Could not load organizations.</Trans>{" "}
                <Text
                  component="span"
                  size="sm"
                  c="red"
                  className={classes.retryLink}
                  onClick={() => void refetchMemberships()}
                >
                  <Trans>Retry</Trans>
                </Text>
              </Alert>
            )}

            {membershipsLoading ? (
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
            ) : membershipsError && records.length === 0 ? (
              <Alert icon={<CircleAlert size={16} />} color="red" variant="light" m="md">
                <Trans>Could not load organizations.</Trans>{" "}
                <Text
                  component="span"
                  size="sm"
                  c="red"
                  className={classes.retryLink}
                  onClick={() => void refetchMemberships()}
                >
                  <Trans>Retry</Trans>
                </Text>
              </Alert>
            ) : records.length === 0 ? (
              <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
                {search.trim() ? (
                  <Trans>No matches.</Trans>
                ) : (
                  <Trans>You are not a member of any organization.</Trans>
                )}
              </Text>
            ) : (
              <Stack gap={0} role="list" aria-label={t`Organizations`}>
                {records.map((m: UserMembership) => {
                  const isOwner = (m.authorities || []).includes("TENANT_OWNER");

                  return (
                    <Box
                      key={m.tenantKey}
                      px="md"
                      py="sm"
                      className={classes.row}
                      role="listitem"
                      data-testid={TestSelectors.ACCOUNT_GENERAL_ACCOUNT_SETTINGS_ORGANIZATION_ITEM(
                        m.tenantName,
                      )}
                    >
                      <Group justify="space-between" className={classes.organizationRow}>
                        <Group gap="sm" wrap="nowrap" className={classes.organizationIdentity}>
                          <Box className={classes.organizationIcon}>
                            <Building size={16} />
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
                                <ArrowRight size={16} />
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
      </Stack>
    </SettingsLayout>
  );
}
