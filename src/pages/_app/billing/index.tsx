import { createFileRoute } from "@tanstack/react-router";
import { Stack, Text, Paper, Group, ThemeIcon, Title, Divider, Alert, Box } from "@mantine/core";
import { CreditCard, Info, Package, RefreshCw } from "lucide-react";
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
  usePlans,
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

  const { data: plans } = usePlans();

  // Match active subscription against the catalog.
  // Backend now resolves planCode server-side; fall back to client-side catalog lookup
  // only for older cached responses that predate the planCode field.
  const activePlan = subscription
    ? (plans ?? []).find(
        (p) =>
          p.planCode === subscription.planCode ||
          (p.externalPriceId && p.externalPriceId === subscription.planId) ||
          p.planCode === subscription.planId,
      )
    : undefined;
  const currentPlanCode = activePlan?.planCode ?? subscription?.planCode ?? subscription?.planId;
  const currentPlanDisplayName = activePlan?.displayName;

  const handleSelectPlan = (plan: Plan) => {
    if (!canManageBilling) return;

    createCheckout({
      planCode: plan.planCode,
      successUrl: `${window.location.origin}/billing/success`,
      cancelUrl: `${window.location.origin}/billing/failure`,
    });
  };

  return (
    <SettingsLayout>
      <PageTitle segments={[t`Billing`]} />

      <Group justify="space-between" align="flex-end" className={classes.pageHeader}>
        <Box>
          <Title order={2} size="h3" fw={700}>
            <Trans>Billing</Trans>
          </Title>
          <Text c="dimmed" mt={4}>
            <Trans>Manage your subscription, plans, and billing details.</Trans>
          </Text>
        </Box>
      </Group>

      <Stack gap="xl" data-testid={TestSelectors.PAGE("billing")}>
        <CurrentSubscription tenantKey={tenantKey ?? undefined} personal={personal} planDisplayName={currentPlanDisplayName} />

        {/* Resource consumption vs plan allowance — tenant subjects only */}
        {!personal && <UsageSection />}

        {canManageBilling && (
          <>
            <Divider
              label={
                <Group gap="xs">
                  <Package size={16} />
                  <Text fw={500}>
                    <Trans>Available Plans</Trans>
                  </Text>
                </Group>
              }
              labelPosition="left"
            />

            <PlanList
              currentPlanId={currentPlanCode}
              onSelect={handleSelectPlan}
              selectingPlanId={isCreatingCheckout ? "all" : undefined} // Simplification
              personal={personal}
            />

            {subscription && subscription.status !== "canceled" && (
              <Alert icon={<RefreshCw size={16} />} color="blue" variant="light">
                <Stack gap={4}>
                  <Text fw={500} size="sm">
                    <Trans>Changing your plan</Trans>
                  </Text>
                  <Text size="sm">
                    {paymentGatewayType === "STRIPE" ? (
                      <Trans>
                        Selecting a new plan will redirect you to Stripe Checkout. Any unused time
                        on your current plan is prorated and credited automatically. Your new plan
                        takes effect immediately.
                      </Trans>
                    ) : (
                      <Trans>
                        Selecting a new plan will redirect you to the checkout page. Your new plan
                        takes effect immediately after payment.
                      </Trans>
                    )}
                  </Text>
                </Stack>
              </Alert>
            )}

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
                    <CreditCard size={28} />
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
                <Alert icon={<Info size={16} />} color="blue" variant="light">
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
                <Info size={18} color="var(--mantine-color-blue-filled)" />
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
