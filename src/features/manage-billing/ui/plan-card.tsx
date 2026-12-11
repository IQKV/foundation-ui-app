import { Paper, Text, Button, Stack, Group, Badge } from "@mantine/core";
import { Check, Sparkles } from "lucide-react";
import { Trans } from "@lingui/react/macro";
import type { Plan, PlanEntitlement as PlanEntitlementType } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { formatUsageValue, metricDisplayLabel, PLATFORM_MEMBERS_METRIC } from "@/entities/usage";
import classes from "./plan-card.module.css";

interface PlanCardProps {
  plan: Plan;
  isCurrent?: boolean;
  onSelect?: (plan: Plan) => void;
  loading?: boolean;
}

function FeatureLine({ label }: { label: React.ReactNode }) {
  return (
    <Group gap={6} wrap="nowrap" align="flex-start">
      <Check
        size={12}
        color="var(--mantine-color-green-6)"
        style={{ marginTop: 2, flexShrink: 0 }}
      />
      <Text size="xs" c="dimmed">
        {label}
      </Text>
    </Group>
  );
}

export function PlanCard({ plan, isCurrent, onSelect, loading }: PlanCardProps) {
  const entitlement: PlanEntitlementType = plan.entitlement ?? {
    maxUsers: 1,
    maxProjects: 1,
    features: {},
  };

  const price = (plan.priceMinor / 100).toFixed(0);
  const periodSuffix =
    plan.pricingModel === "PER_SEAT"
      ? "/ seat / mo"
      : plan.pricingModel === "METERED"
        ? "/ unit / mo"
        : "/ mo";

  // Build feature bullet list
  const bullets: React.ReactNode[] = [];

  // Boolean feature flags
  for (const [, feature] of Object.entries(entitlement.features ?? {})) {
    if (feature.value?.toLowerCase() === "true") {
      bullets.push(feature.title);
    }
  }

  // Metered allowances (excluding platform.members which is shown via maxUsers)
  for (const [metricKey, meter] of Object.entries(entitlement.meters ?? {})) {
    if (metricKey === PLATFORM_MEMBERS_METRIC) continue;
    const label = metricDisplayLabel(metricKey, meter.unit);
    const formatted =
      meter.limit === 0 ? "Unlimited" : formatUsageValue(meter.limit, meter.unit as any);
    bullets.push(`${label} (${formatted})`);
  }

  const isDowngrade = false; // No ordering info available client-side; default to Upgrade

  return (
    <Paper
      withBorder
      p="md"
      radius="md"
      className={classes.card}
      data-testid={TestSelectors.PLAN_CARD(plan.planCode)}
    >
      <Stack justify="space-between" className={classes.body}>
        <Stack gap="xs">
          {/* Header row */}
          <Group justify="space-between" align="flex-start">
            <Stack gap={2}>
              <Text size="sm" fw={600}>
                {plan.displayName}
              </Text>
              {plan.description && (
                <Text size="xs" c="dimmed">
                  {plan.description}
                </Text>
              )}
              {(() => {
                const trialDays = Number(plan.trialPeriodDays);
                return !isNaN(trialDays) && trialDays > 0 ? (
                  <Badge variant="light" color="teal" size="xs">
                    <Trans>{trialDays} days free trial</Trans>
                  </Badge>
                ) : null;
              })()}
            </Stack>
            {isCurrent && (
              <Badge
                variant="outline"
                color="gray"
                size="xs"
                data-testid={TestSelectors.PLAN_CARD_CURRENT_BADGE(plan.planCode)}
              >
                <Trans>Current plan</Trans>
              </Badge>
            )}
          </Group>

          {/* Price */}
          <Group align="baseline" gap={3}>
            <Text size="lg" fw={700}>
              ${price}
            </Text>
            <Text size="xs" c="dimmed">
              {periodSuffix}
            </Text>
          </Group>

          {/* Feature bullets */}
          <Stack gap={4} mt={4}>
            {bullets.map((b, i) => (
              <FeatureLine key={i} label={b} />
            ))}
          </Stack>
        </Stack>

        {/* CTA button */}
        {isCurrent ? (
          <Button
            fullWidth
            mt="sm"
            variant="light"
            color="gray"
            disabled
            data-testid={TestSelectors.PLAN_CARD_BUTTON(plan.planCode)}
          >
            <Trans>Your plan</Trans>
          </Button>
        ) : isDowngrade ? (
          <Button
            fullWidth
            mt="sm"
            variant="subtle"
            color="gray"
            onClick={() => onSelect?.(plan)}
            loading={loading}
            data-testid={TestSelectors.PLAN_CARD_BUTTON(plan.planCode)}
          >
            <Trans>Downgrade</Trans>
          </Button>
        ) : (
          <Button
            fullWidth
            mt="sm"
            variant="filled"
            color="dark"
            leftSection={<Sparkles size={13} />}
            onClick={() => onSelect?.(plan)}
            loading={loading}
            data-testid={TestSelectors.PLAN_CARD_BUTTON(plan.planCode)}
          >
            <Trans>Upgrade</Trans>
          </Button>
        )}
      </Stack>
    </Paper>
  );
}
