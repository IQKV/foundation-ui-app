import { createFileRoute } from "@tanstack/react-router";
import {
  Stack,
  Text,
  Paper,
  Group,
  ThemeIcon,
  Title,
  Divider,
  Alert,
} from "@mantine/core";
import { IconCreditCard, IconInfoCircle, IconPackage } from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { SettingsLayout } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { paymentGatewayType } from "@/app/config";
import {
  BillingPortalButton,
  CurrentSubscription,
  PlanList,
  BillingInfo,
  RefundList,
  WebhookLogList,
  UsageSection,
  useActiveSubscription,
  useCreateCheckoutSession,
  useBillingSettings,
  isBillingSettingsNotFound,
} from "@/features/manage-billing";
import type { Plan } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./index.module.css";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/_app/billing/")({
  component: BillingPage,
});

// ─── Page ─────────────────────────────────────────────────────────────────────

function BillingPage() {
  const { t } = useLingui();
  const { tenantKey, isTenantOwner, isPersonalWorkspace } = useSession();
  // Personal workspaces bill the user subject; tenants bill the tenant subject.
  const personal = isPersonalWorkspace;
  const canManageBilling = isPersonalWorkspace || isTenantOwner;

  const { data: subscription } = useActiveSubscription(tenantKey, personal);
  const { mutate: createCheckout, isPending: isCreatingCheckout } = useCreateCheckoutSession(
    tenantKey,
    personal,
  );

  const {
    data: billingSettings,
    error: billingSettingsError,
    isLoading: isBillingSettingsLoading,
  } = useBillingSettings(tenantKey, personal);

  const handleSelectPlan = (plan: Plan) => {
    if (!canManageBilling) return;

    createCheckout({
      planCode: plan.planCode,
      successUrl: `${window.location.origin}/_app/billing/success`,
      cancelUrl: `${window.location.origin}/_app/billing/failure`,
    });
  };

  return (
    <SettingsLayout>
      <PageTitle segments={[t`Billing`]} />

      <Stack gap="xl" data-testid={TestSelectors.PAGE("billing")}>
        <CurrentSubscription tenantKey={tenantKey ?? undefined} personal={personal} />

        {/* Resource consumption vs plan allowance — tenant subjects only */}
        {!personal && <UsageSection />}

        {canManageBilling && (
          <>
            <Divider
              label={
                <Group gap="xs">
                  <IconPackage size={16} />
                  <Text fw={500}>
                    <Trans>Available Plans</Trans>
                  </Text>
                </Group>
              }
              labelPosition="left"
            />

            <PlanList
              currentPlanId={subscription?.planId}
              onSelect={handleSelectPlan}
              selectingPlanId={isCreatingCheckout ? "all" : undefined} // Simplification
              personal={personal}
            />

            <BillingInfo tenantKey={tenantKey ?? undefined} personal={personal} />

            <RefundList tenantKey={tenantKey ?? undefined} personal={personal} />

            <WebhookLogList />

            {isBillingSettingsLoading && (
              <Paper withBorder p="xl" radius="md">
                <Text c="dimmed">
                  <Trans>Loading billing information…</Trans>
                </Text>
              </Paper>
            )}

            {!isBillingSettingsLoading && billingSettings && (
              <Paper withBorder p="xl" radius="md">
                <Group align="flex-start" wrap="nowrap" gap="lg">
                  <ThemeIcon size={48} radius="md" variant="light" color="blue">
                    <IconCreditCard size={28} />
                  </ThemeIcon>

                  <Stack gap="xs" className={classes.flexOne}>
                    <Title order={3}>
                      <Trans>Billing Portal</Trans>
                    </Title>
                    <Text size="sm" c="dimmed">
                      {paymentGatewayType === "LEMON_SQUEEZY" ? (
                        <Trans>
                          Manage your billing information, view order history, and update your
                          payment methods directly via our secure billing portal.
                        </Trans>
                      ) : (
                        <Trans>
                          Manage your billing information, view invoice history, and update your
                          payment methods directly via our secure billing portal.
                        </Trans>
                      )}
                    </Text>

                    <Group mt="md">
                      <BillingPortalButton
                        tenantKey={tenantKey ?? undefined}
                        personal={personal}
                        size="md"
                      />
                    </Group>
                  </Stack>
                </Group>
              </Paper>
            )}

            {!isBillingSettingsLoading &&
              (isBillingSettingsNotFound(billingSettingsError) || !billingSettings) && (
                <Alert icon={<IconInfoCircle size={16} />} color="blue" variant="light">
                  <Stack gap="sm">
                    <Text fw={500}>
                      <Trans>Billing Portal Unavailable</Trans>
                    </Text>
                    <Text size="sm">
                      <Trans>
                        To access the billing portal, please complete your billing settings setup.
                      </Trans>
                    </Text>
                  </Stack>
                </Alert>
              )}

            <Paper withBorder p="md" radius="md" bg="var(--mantine-color-blue-light)">
              <Group gap="sm" wrap="nowrap" align="flex-start">
                <IconInfoCircle size={18} color="var(--mantine-color-blue-filled)" />
                <Text size="xs" c="blue">
                  <Trans>
                    Your payment information is securely processed by our payment provider. We do
                    not store your payment details on our servers.
                  </Trans>
                </Text>
              </Group>
            </Paper>
          </>
        )}
      </Stack>
    </SettingsLayout>
  );
}
