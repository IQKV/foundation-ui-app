import {
  Paper,
  Stack,
  Title,
  TextInput,
  SimpleGrid,
  Group,
  Button,
  Skeleton,
  Alert,
  Text,
  Badge,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { CircleAlert, Save, Building, RefreshCw } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useEffect } from "react";
import { useTenant, useUpdateTenant, useUpdateTenantProfile, useRetryProvisioning } from "../model/use-tenant";
import { TestSelectors } from "@/shared/lib/test-selectors";

interface OrganizationSettingsProps {
  tenantKey: string;
}

export function OrganizationSettings({ tenantKey }: OrganizationSettingsProps) {
  const { t } = useLingui();
  const { data: tenant, isLoading, isError } = useTenant(tenantKey);
  const { mutate: updateTenant, isPending: isUpdating } = useUpdateTenant(tenantKey);
  const { mutate: updateProfile, isPending: isUpdatingProfile } = useUpdateTenantProfile(tenantKey);
  const retryProvisioning = useRetryProvisioning(tenantKey);

  const nameForm = useForm({
    initialValues: { name: "" },
    validate: {
      name: (value) => (value.length < 2 ? t`Name is too short` : null),
    },
  });

  const profileForm = useForm({
    initialValues: {
      displayName: "",
      streetAddress: "",
      city: "",
      state: "",
      zipCode: "",
      country: "",
      businessRegistrationNumber: "",
      website: "",
      email: "",
      timezone: "",
      currency: "",
    },
  });

  useEffect(() => {
    if (tenant) {
      nameForm.setValues({ name: tenant.name });
      profileForm.setValues({
        displayName: tenant.displayName ?? "",
        streetAddress: tenant.streetAddress ?? "",
        city: tenant.city ?? "",
        state: tenant.state ?? "",
        zipCode: tenant.zipCode ?? "",
        country: tenant.country ?? "",
        businessRegistrationNumber: tenant.businessRegistrationNumber ?? "",
        website: tenant.website ?? "",
        email: tenant.email ?? "",
        timezone: tenant.timezone ?? "UTC",
        currency: tenant.currency ?? "USD",
      });
    }
  }, [tenant]);

  if (isLoading) {
    return (
      <Skeleton
        height={200}
        radius="md"
        data-testid={TestSelectors.ORGANIZATION_SETTINGS_LOADING}
      />
    );
  }

  if (isError) {
    return (
      <Alert
        icon={<CircleAlert size={16} />}
        title={<Trans>Error</Trans>}
        color="red"
        data-testid={TestSelectors.ORGANIZATION_SETTINGS_ERROR}
      >
        <Trans>Failed to load organization settings.</Trans>
      </Alert>
    );
  }

  const isProvisioningFailed = (tenant?.status as string) === "PROVISIONING_FAILED";

  return (
    <Stack gap="md" data-testid={TestSelectors.ORGANIZATION_SETTINGS}>
      {/* ── Entity identity ─────────────────────────────────────────────── */}
      <Paper withBorder p="xl" radius="md">
        <Stack gap="md">
          <Group justify="space-between">
            <Group gap="xs">
              <Building size={24} />
              <Title order={3}>
                <Trans>Organization Settings</Trans>
              </Title>
            </Group>
            <Group gap="xs">
              {isProvisioningFailed && (
                <Button
                  variant="light"
                  color="orange"
                  size="xs"
                  leftSection={<RefreshCw size={14} />}
                  onClick={() => retryProvisioning.mutate()}
                  loading={retryProvisioning.isPending}
                  data-testid={TestSelectors.ORGANIZATION_SETTINGS_RETRY_PROVISIONING_BUTTON}
                >
                  <Trans>Retry Provisioning</Trans>
                </Button>
              )}
              <Badge
                variant="light"
                color={isProvisioningFailed ? "red" : "blue"}
                size="lg"
                data-testid={TestSelectors.ORGANIZATION_SETTINGS_STATUS_BADGE}
              >
                {tenant?.status}
              </Badge>
            </Group>
          </Group>

          <form
            onSubmit={nameForm.onSubmit((values) => updateTenant(values))}
            data-testid={TestSelectors.ORGANIZATION_SETTINGS_FORM}
          >
            <Stack gap="sm">
              <TextInput
                label={t`Organization Name`}
                placeholder={t`ACME Corp`}
                data-testid={TestSelectors.ORGANIZATION_SETTINGS_NAME_INPUT}
                {...nameForm.getInputProps("name")}
              />
              <TextInput
                label={t`Organization Key`}
                value={tenantKey}
                disabled
                description={t`The unique identifier for your organization. This cannot be changed.`}
                data-testid={TestSelectors.ORGANIZATION_SETTINGS_KEY_INPUT}
              />
              <Group justify="flex-end" mt="md">
                <Button
                  type="submit"
                  loading={isUpdating}
                  leftSection={<Save size={16} />}
                  data-testid={TestSelectors.ORGANIZATION_SETTINGS_SAVE_BUTTON}
                >
                  <Trans>Save Changes</Trans>
                </Button>
              </Group>
            </Stack>
          </form>
        </Stack>
      </Paper>

      {/* ── Company information ─────────────────────────────────────────── */}
      <Paper withBorder p="xl" radius="md">
        <Stack gap="md">
          <Title order={4}>
            <Trans>Company information</Trans>
          </Title>
          <Text size="sm" c="dimmed">
            <Trans>Used in emails, contracts, and certificates.</Trans>
          </Text>

          <form onSubmit={profileForm.onSubmit((values) => updateProfile(values))}>
            <Stack gap="sm">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <TextInput
                  label={t`Company name`}
                  description={t`Used externally. Falls back to the entity name when empty.`}
                  placeholder={t`ACME Corp`}
                  {...profileForm.getInputProps("displayName")}
                />
                <TextInput
                  label={t`Street address`}
                  {...profileForm.getInputProps("streetAddress")}
                />
                <TextInput
                  label={t`City`}
                  {...profileForm.getInputProps("city")}
                />
                <TextInput
                  label={t`State`}
                  {...profileForm.getInputProps("state")}
                />
                <TextInput
                  label={t`Zip code`}
                  {...profileForm.getInputProps("zipCode")}
                />
                <TextInput
                  label={t`Country`}
                  {...profileForm.getInputProps("country")}
                />
                <TextInput
                  label={t`Business Registration Number`}
                  {...profileForm.getInputProps("businessRegistrationNumber")}
                />
                <TextInput
                  label={t`Website`}
                  {...profileForm.getInputProps("website")}
                />
              </SimpleGrid>
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <TextInput
                  label={t`Email`}
                  type="email"
                  {...profileForm.getInputProps("email")}
                />
              </SimpleGrid>
              <Group justify="flex-end" mt="md">
                <Button type="submit" loading={isUpdatingProfile} leftSection={<Save size={16} />}>
                  <Trans>Save</Trans>
                </Button>
              </Group>
            </Stack>
          </form>
        </Stack>
      </Paper>

      {/* ── Regional settings ───────────────────────────────────────────── */}
      <Paper withBorder p="xl" radius="md">
        <Stack gap="md">
          <Title order={4}>
            <Trans>Regional settings</Trans>
          </Title>

          <form onSubmit={profileForm.onSubmit((values) => updateProfile(values))}>
            <Stack gap="sm">
              <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
                <TextInput
                  label={t`Timezone`}
                  placeholder="UTC"
                  {...profileForm.getInputProps("timezone")}
                />
                <TextInput
                  label={t`Currency`}
                  placeholder="USD"
                  {...profileForm.getInputProps("currency")}
                />
              </SimpleGrid>
              <Group justify="flex-end" mt="md">
                <Button type="submit" loading={isUpdatingProfile} leftSection={<Save size={16} />}>
                  <Trans>Save</Trans>
                </Button>
              </Group>
            </Stack>
          </form>
        </Stack>
      </Paper>
    </Stack>
  );
}
