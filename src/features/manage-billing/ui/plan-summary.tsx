import { Group, Stack, Text, ThemeIcon } from "@mantine/core";
import { Package } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";

import { PLATFORM_MEMBERS_METRIC } from "@/entities/usage";
import { useActiveSubscription } from "../model/use-subscription";
import { usePlans } from "../model/use-plans";
import { useEntitlementsContext } from "../model/entitlements-context";

interface PlanSummaryProps {
  tenantKey: string | null;
}

/**
 * Persona-style summary of the tenant's active plan and seat usage, for settings headers.
 */
export function PlanSummary({ tenantKey }: PlanSummaryProps) {
  const { t } = useLingui();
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
    <Group gap="sm" wrap="nowrap">
      <ThemeIcon size={40} radius="md" variant="light" color="blue">
        <Package size={20} />
      </ThemeIcon>

      <Stack gap={2}>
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
  );
}
