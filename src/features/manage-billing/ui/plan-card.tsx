import { Paper, Text, Title, Button, Stack, Group, Badge } from "@mantine/core";
import { Trans } from "@lingui/react/macro";
import type { Plan, PlanEntitlement as PlanEntitlementType } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { PlanEntitlement } from "./plan-entitlement";
import classes from "./plan-card.module.css";

interface PlanCardProps {
  plan: Plan;
  isCurrent?: boolean;
  onSelect?: (plan: Plan) => void;
  loading?: boolean;
}

export function PlanCard({ plan, isCurrent, onSelect, loading }: PlanCardProps) {
  const entitlement: PlanEntitlementType = plan.entitlement ?? {
    maxUsers: 1,
    maxProjects: 1,
    features: {},
  };

  return (
    <Paper
      withBorder
      p="xl"
      radius="md"
      className={classes.card}
      data-testid={TestSelectors.PLAN_CARD(plan.planCode)}
    >
      <Stack justify="space-between" className={classes.body}>
        <Stack gap="xs">
          <Group justify="space-between" align="flex-start">
            <Stack gap="xs">
              <Title order={3}>{plan.displayName}</Title>
              {plan.description && (
                <Text size="sm" c="dimmed">
                  {plan.description}
                </Text>
              )}
              {(() => {
                const trialDays = Number(plan.trialPeriodDays);
                return !isNaN(trialDays) && trialDays > 0 ? (
                  <Badge variant="light" color="teal">
                    <Trans>{trialDays} Days Free Trial</Trans>
                  </Badge>
                ) : null;
              })()}
            </Stack>
            {isCurrent && (
              <Badge
                variant="filled"
                color="blue"
                data-testid={TestSelectors.PLAN_CARD_CURRENT_BADGE(plan.planCode)}
              >
                <Trans>Current Plan</Trans>
              </Badge>
            )}
          </Group>

          <Group align="flex-end" gap={4}>
            <Text size="xl" fw={700}>
              ${(plan.priceMinor / 100).toFixed(2)}
            </Text>
            <Text size="sm" c="dimmed" mb={4}>
              {plan.pricingModel === "PER_SEAT" ? (
                <Trans>/ seat / {plan.billingPeriod.toLowerCase()}</Trans>
              ) : plan.pricingModel === "METERED" ? (
                <Trans>/ unit / {plan.billingPeriod.toLowerCase()}</Trans>
              ) : (
                <Trans>/ {plan.billingPeriod.toLowerCase()}</Trans>
              )}
            </Text>
          </Group>

          <PlanEntitlement features={entitlement} showTitle={false} showProjects={false} />
        </Stack>

        <Button
          fullWidth
          mt="xl"
          variant={isCurrent ? "light" : "filled"}
          disabled={isCurrent}
          onClick={() => onSelect?.(plan)}
          loading={loading}
          data-testid={TestSelectors.PLAN_CARD_BUTTON(plan.planCode)}
        >
          {isCurrent ? <Trans>Active</Trans> : <Trans>Select Plan</Trans>}
        </Button>
      </Stack>
    </Paper>
  );
}
