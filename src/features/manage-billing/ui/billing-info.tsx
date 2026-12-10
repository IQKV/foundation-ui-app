import {
  Paper,
  Stack,
  TextInput,
  Group,
  Button,
  Skeleton,
  Alert,
  Text,
  Divider,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { CircleAlert, Save } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useEffect, type ReactNode } from "react";
import {
  useBillingSettings,
  useCreateBillingSettings,
  useUpdateBillingSettings,
  isBillingSettingsNotFound,
} from "../model/use-billing-settings";
import { TestSelectors } from "@/shared/lib/test-selectors";

interface BillingInfoProps {
  tenantKey?: string;
  personal: boolean;
  /** Optional content rendered at the bottom of the same card (e.g. the billing portal). */
  footer?: ReactNode;
}

export function BillingInfo({ tenantKey, personal, footer }: BillingInfoProps) {
  const { t } = useLingui();
  const {
    data: settings,
    isLoading,
    isError,
    error,
  } = useBillingSettings(tenantKey ?? null, personal);
  const { mutate: createSettings, isPending: isCreating } = useCreateBillingSettings(
    tenantKey ?? null,
    personal,
  );
  const { mutate: updateSettings, isPending: isUpdating } = useUpdateBillingSettings(
    tenantKey ?? null,
    personal,
  );

  const isNotFound = isError && isBillingSettingsNotFound(error);

  const footerBlock = footer ? (
    <>
      <Divider />
      {footer}
    </>
  ) : null;

  const form = useForm({
    initialValues: {
      billingEmail: "",
      companyName: "",
      currency: "USD",
    },
    validate: {
      billingEmail: (value) => (/^\S+@\S+$/.test(value) ? null : t`Invalid email`),
    },
  });

  useEffect(() => {
    if (settings) {
      form.setValues({
        billingEmail: settings.billingEmail || "",
        companyName: settings.companyName || "",
        currency: settings.currency || "USD",
      });
    }
  }, [settings]);

  if (isLoading) {
    return <Skeleton height={200} radius="md" data-testid={TestSelectors.BILLING_INFO_LOADING} />;
  }

  // 404 — settings have not been created yet; let the tenant owner set them up.
  if (isNotFound) {
    return (
      <Paper withBorder p="md" radius="md" data-testid={TestSelectors.BILLING_INFO_SETUP}>
        <Stack gap="sm">
          <Text size="sm" fw={600} c="dimmed">
            <Trans>Billing information</Trans>
          </Text>
          <Text size="xs" c="dimmed">
            <Trans>No billing information configured yet. Fill in the details below to get started.</Trans>
          </Text>
          <form
            onSubmit={form.onSubmit((values) =>
              createSettings({
                billingEmail: values.billingEmail,
                companyName: values.companyName || undefined,
                currency: values.currency,
              }),
            )}
            data-testid={TestSelectors.BILLING_INFO_SETUP_FORM}
          >
            <Stack gap="xs">
              <TextInput
                size="sm"
                label={t`Billing email`}
                placeholder={t`email@company.com`}
                required
                data-testid={TestSelectors.BILLING_INFO_EMAIL_INPUT}
                {...form.getInputProps("billingEmail")}
              />
              <TextInput
                size="sm"
                label={t`Company name`}
                placeholder={t`ACME Corp`}
                data-testid={TestSelectors.BILLING_INFO_COMPANY_INPUT}
                {...form.getInputProps("companyName")}
              />
              <TextInput
                size="sm"
                label={t`Currency`}
                placeholder="USD"
                disabled
                data-testid={TestSelectors.BILLING_INFO_CURRENCY_INPUT}
                {...form.getInputProps("currency")}
              />
              <Group mt="xs">
                <Button
                  type="submit"
                  size="xs"
                  loading={isCreating}
                  leftSection={<Save size={13} />}
                  data-testid={TestSelectors.BILLING_INFO_SAVE_BUTTON}
                >
                  <Trans>Save</Trans>
                </Button>
              </Group>
            </Stack>
          </form>
          {footerBlock}
        </Stack>
      </Paper>
    );
  }

  // Any other error (network failure, 5xx, etc.)
  if (isError) {
    return (
      <Alert
        icon={<CircleAlert size={16} />}
        title={<Trans>Error</Trans>}
        color="red"
        data-testid={TestSelectors.BILLING_INFO_ERROR}
      >
        <Trans>Failed to load billing settings.</Trans>
      </Alert>
    );
  }

  return (
    <Paper withBorder p="md" radius="md" data-testid={TestSelectors.BILLING_INFO}>
      <Stack gap="sm">
        <Text size="sm" fw={600} c="dimmed">
          <Trans>Billing information</Trans>
        </Text>
        <form
          onSubmit={form.onSubmit((values) => updateSettings(values))}
          data-testid={TestSelectors.BILLING_INFO_FORM}
        >
          <Stack gap="xs">
            <TextInput
              size="sm"
              label={t`Billing email`}
              placeholder={t`email@company.com`}
              data-testid={TestSelectors.BILLING_INFO_EMAIL_INPUT}
              {...form.getInputProps("billingEmail")}
            />
            <TextInput
              size="sm"
              label={t`Company name`}
              placeholder={t`ACME Corp`}
              data-testid={TestSelectors.BILLING_INFO_COMPANY_INPUT}
              {...form.getInputProps("companyName")}
            />
            <TextInput
              size="sm"
              label={t`Currency`}
              placeholder="USD"
              disabled
              data-testid={TestSelectors.BILLING_INFO_CURRENCY_INPUT}
              {...form.getInputProps("currency")}
            />
            <Group mt="xs">
              <Button
                type="submit"
                size="xs"
                loading={isUpdating}
                leftSection={<Save size={13} />}
                data-testid={TestSelectors.BILLING_INFO_SAVE_BUTTON}
              >
                <Trans>Save changes</Trans>
              </Button>
            </Group>
          </Stack>
        </form>

        {footerBlock}
      </Stack>
    </Paper>
  );
}
