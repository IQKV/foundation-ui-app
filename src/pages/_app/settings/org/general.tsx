import { createFileRoute } from "@tanstack/react-router";
import { Stack, Group, Box, Title, Text } from "@mantine/core";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { SettingsLayout, TenantOwnerOnly } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { OrganizationSettings } from "@/features/manage-organization";
import {
  useActiveSubscription,
  usePlans,
  useEntitlementsContext,
} from "@/features/manage-billing";
import { PLATFORM_MEMBERS_METRIC } from "@/entities/usage";
import { isMultiTenantMode } from "@/app/config";
import { guardMultiTenantRoute } from "@/app/config";
import classes from "./general.module.css";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/_app/settings/org/general")({
  beforeLoad: () => {
    guardMultiTenantRoute();
  },
  component: OrganizationGeneralPage,
});

// ─── Page ─────────────────────────────────────────────────────────────────────

function OrganizationGeneralPage() {
  const { t } = useLingui();
  const { tenantKey } = useSession();

  // Tenant-scoped page: the billing subject is always the tenant, never personal.
  const { data: subscription } = useActiveSubscription(tenantKey, false);
  const { data: plans } = usePlans();
  const { entitlements, getQuota } = useEntitlementsContext();

  const activePlan = subscription
    ? (plans ?? []).find(
        (p) =>
          p.planCode === subscription.planCode ||
          (p.externalPriceId && p.externalPriceId === subscription.planId) ||
          p.planCode === subscription.planId,
      )
    : undefined;
  const planName = activePlan?.displayName ?? subscription?.planCode ?? t`Free`;

  const seatsUsed = entitlements.data?.consumed?.[PLATFORM_MEMBERS_METRIC] ?? 0;
  const seatLimit = getQuota("maxUsers");
  const seatsLabel = seatLimit === 0 ? `${seatsUsed}/∞` : `${seatsUsed}/${seatLimit}`;

  return (
    <SettingsLayout>
      <PageTitle segments={[t`Organization`]} />

      <Group justify="space-between" align="flex-end" className={classes.pageHeader}>
        <Box>
          <Title order={2} size="h3" fw={700}>
            <Trans>Organization</Trans>
          </Title>
          <Text c="dimmed" mt={4}>
            <Trans>Manage your organization's basic information.</Trans>
          </Text>
        </Box>

        <Stack gap={2} align="flex-end">
          <Text size="sm" fw={600}>
            <Trans>Plan: {planName}</Trans>
          </Text>
          <Text size="sm" c="dimmed">
            <Trans>Number of used seats on plan:</Trans>{" "}
            <Text span fw={600} c="var(--mantine-color-text)">
              {seatsLabel}
            </Text>
          </Text>
        </Stack>
      </Group>

      <Stack gap="md">
        <TenantOwnerOnly>
          {tenantKey && isMultiTenantMode && <OrganizationSettings tenantKey={tenantKey} />}
        </TenantOwnerOnly>
      </Stack>
    </SettingsLayout>
  );
}
