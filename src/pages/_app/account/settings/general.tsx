import { createFileRoute } from "@tanstack/react-router";
import {
  Container,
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
} from "@mantine/core";
import { IconBuilding, IconCheck, IconAlertCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useForm } from "@mantine/form";
import { useEffect } from "react";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { iamApi, localesApi } from "@/shared/api";
import { PageHeader } from "@/shared/ui";
import { useEditProfile, type EditProfileFormValues } from "@/features/edit-profile";
import { AvatarUpload } from "@/features/avatar";
import { useSession } from "@/processes/session";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { isMultiTenantMode } from "@/app/config";
import classes from "./general.module.css";

export const Route = createFileRoute("/_app/account/settings/general")({
  component: GeneralSettingsPage,
});

function GeneralSettingsPage() {
  const { t } = useLingui();
  const { isAuthenticated } = useSession();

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

  // Fetch memberships only in multi-tenant mode — used to filter out the
  // personal workspace from the organizations list.
  const { data: memberships, isLoading: membershipsLoading } = useQuery({
    queryKey: ["me", "memberships"],
    queryFn: () => iamApi.listMyMemberships(),
    enabled: isAuthenticated && isMultiTenantMode,
    staleTime: 5 * 60_000,
  });

  // Org names to display — excludes personal workspace in multi-tenant mode.
  const orgNames: string[] = (() => {
    if (isMultiTenantMode && memberships) {
      return memberships.filter((m) => !m.isPersonal).map((m) => m.tenantName);
    }
    // Single-tenant: card is hidden entirely, but fall back to profile list
    // as a safety net in case the card ever renders (e.g. during SSR/testing).
    return profile?.organizations ?? [];
  })();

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
      <Container size="md">
        <PageHeader title={t`General Settings`} />
        <Alert
          icon={<IconAlertCircle size={16} />}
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
      </Container>
    );
  }

  // Loading state for the organizations list — profile in single-tenant,
  // memberships in multi-tenant.
  const orgsLoading = isMultiTenantMode ? membershipsLoading : profileLoading;

  return (
    <Container size="md" data-testid={TestSelectors.ACCOUNT_GENERAL_SETTINGS_PAGE}>
      <PageTitle segments={[t`General Settings`]} />
      <Group justify="space-between" align="flex-end" className={classes.pageHeader}>
        <Box>
          <Title order={1} size="h2" fw={700}>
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
              <Stack gap="lg">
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
                    leftSection={<IconCheck size={16} />}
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
            <Group px="md" py="sm" className={classes.panelHeader}>
              <IconBuilding size={15} color="var(--mantine-color-gray-6)" />
              <Text fw={600} size="sm">
                <Trans>Organizations</Trans>
              </Text>
              {!orgsLoading && (
                <Badge variant="light" color="gray" size="sm" radius="sm" ml="auto">
                  {orgNames.length}
                </Badge>
              )}
            </Group>

            {orgsLoading ? (
              <Stack gap={0}>
                {Array.from({ length: 2 }).map((_, i) => (
                  <Box key={i} px="md" py="sm" className={classes.row}>
                    <Group gap="sm">
                      <Skeleton circle height={32} width={32} />
                      <Skeleton height={12} width="40%" radius="sm" />
                    </Group>
                  </Box>
                ))}
              </Stack>
            ) : orgNames.length === 0 ? (
              <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
                <Trans>You are not a member of any organization.</Trans>
              </Text>
            ) : (
              <Stack gap={0}>
                {orgNames.map((orgName) => (
                  <Box
                    key={orgName}
                    px="md"
                    py="sm"
                    className={classes.row}
                    data-testid={TestSelectors.ACCOUNT_GENERAL_ACCOUNT_SETTINGS_ORGANIZATION_ITEM(
                      orgName,
                    )}
                  >
                    <Group gap="sm">
                      <Box className={classes.orgIcon}>
                        <IconBuilding size={16} color="var(--mantine-color-blue-6)" />
                      </Box>
                      <Text size="sm" fw={500}>
                        {orgName}
                      </Text>
                    </Group>
                  </Box>
                ))}
              </Stack>
            )}
          </Paper>
        )}
      </Stack>
    </Container>
  );
}
