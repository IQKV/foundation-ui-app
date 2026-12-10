import { Paper, Group, Stack, Text, Badge, Skeleton, Button } from "@mantine/core";
import { Calendar } from "lucide-react";
import { Trans } from "@lingui/react/macro";
import { dayjs } from "@/shared/lib/date-utils";
import { getSubscriptionStatusColor } from "@/shared/lib/color-utils";
import { useActiveSubscription } from "../model/use-subscription";
import { TestSelectors } from "@/shared/lib/test-selectors";
import type { Plan } from "@/shared/api";
import classes from "./current-subscription.module.css";

interface CurrentSubscriptionProps {
  tenantKey?: string;
  personal: boolean;
  /** Resolved display name from the plan catalog. Falls back to planId when absent. */
  planDisplayName?: string;
  /** Resolved plan from the catalog — used for price and billing period display. */
  activePlan?: Plan;
}

export function CurrentSubscription({ tenantKey, personal, planDisplayName, activePlan }: CurrentSubscriptionProps) {
  const {
    data: subscription,
    isLoading,
    isError,
  } = useActiveSubscription(tenantKey ?? null, personal);

  if (isLoading) {
    return (
      <Skeleton height={120} radius="md" data-testid={TestSelectors.CURRENT_SUBSCRIPTION_LOADING} />
    );
  }

  if (isError || !subscription) {
    return (
      <Paper withBorder p="md" radius="md" data-testid={TestSelectors.CURRENT_SUBSCRIPTION}>
        <Stack gap="xs">
          <Group justify="space-between" align="center">
            <Text size="sm" fw={600} c="dimmed">
              <Trans>Current plan</Trans>
            </Text>
            <Badge
              color="green"
              variant="dot"
              size="sm"
              data-testid={TestSelectors.CURRENT_SUBSCRIPTION_STATUS_BADGE}
            >
              <Trans>Active</Trans>
            </Badge>
          </Group>

          <Text size="sm" c="dimmed" data-testid={TestSelectors.CURRENT_SUBSCRIPTION_PLAN}>
            <Trans>Free</Trans>
          </Text>
          <Text size="xl" fw={700}>
            $0
            <Text span size="xs" fw={400} c="dimmed">
              {" "}
              <Trans>/ seat / month</Trans>
            </Text>
          </Text>

          <Group mt="xs" gap="xs">
            <Button size="xs" variant="filled" color="dark">
              <Trans>Change plan</Trans>
            </Button>
          </Group>
        </Stack>
      </Paper>
    );
  }

  const statusColor = getSubscriptionStatusColor(subscription.status);
  const periodLabel = activePlan?.billingPeriod?.toLowerCase() === "annual" ? "year" : "month";
  const priceDisplay =
    activePlan != null
      ? `$${(activePlan.priceMinor / 100).toFixed(0)}`
      : null;

  return (
    <Paper withBorder p="md" radius="md" data-testid={TestSelectors.CURRENT_SUBSCRIPTION}>
      <Stack gap="xs">
        <Group justify="space-between" align="center">
          <Text size="sm" fw={600} c="dimmed">
            <Trans>Current plan</Trans>
          </Text>
          <Badge
            color={statusColor}
            variant="dot"
            size="sm"
            data-testid={TestSelectors.CURRENT_SUBSCRIPTION_STATUS_BADGE}
          >
            {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
          </Badge>
        </Group>

        <Text size="sm" c="dimmed" data-testid={TestSelectors.CURRENT_SUBSCRIPTION_PLAN}>
          {planDisplayName ?? subscription.planId}
          {" · billed "}
          {periodLabel === "year" ? "annually" : "monthly"}
        </Text>

        {priceDisplay && (
          <Text size="xl" fw={700}>
            {priceDisplay}
            <Text span size="xs" fw={400} c="dimmed">
              {" / seat / "}{periodLabel}
            </Text>
          </Text>
        )}

        {(subscription.quantity != null || subscription.currentPeriodEnd) && (
          <Stack gap={2}>
            {subscription.quantity != null && (
              <Group gap="xs">
                <Text size="xs" c="dimmed" className={classes.inlineLabel}>
                  <Trans>Seats</Trans>
                </Text>
                <Text size="xs">
                  {subscription.quantity} of {subscription.quantity} used
                </Text>
              </Group>
            )}
            {subscription.currentPeriodEnd && (
              <Group gap="xs">
                <Text size="xs" c="dimmed" className={classes.inlineLabel}>
                  <Trans>Next invoice</Trans>
                </Text>
                <Group gap={4}>
                  <Calendar size={11} />
                  <Text
                    size="xs"
                    data-testid={TestSelectors.CURRENT_SUBSCRIPTION_NEXT_BILLING_DATE}
                  >
                    {priceDisplay ? `${priceDisplay} on ` : ""}
                    {dayjs(subscription.currentPeriodEnd).format("MMM D")}
                  </Text>
                </Group>
              </Group>
            )}
            {subscription.cancelAtPeriodEnd && (
              <Group gap="xs">
                <Text size="xs" c="red" className={classes.inlineLabel}>
                  <Trans>Cancels on</Trans>
                </Text>
                <Text
                  size="xs"
                  c="red"
                  data-testid={TestSelectors.CURRENT_SUBSCRIPTION_CANCEL_INFO}
                >
                  {dayjs(subscription.currentPeriodEnd).format("MMM D, YYYY")}
                </Text>
              </Group>
            )}
          </Stack>
        )}

        {subscription.isInTrial && (
          <Badge variant="light" color="teal" size="sm">
            {subscription.trialDaysLeft != null && subscription.trialDaysLeft > 0 ? (
              <Trans>{subscription.trialDaysLeft} days left in trial</Trans>
            ) : (
              <Trans>Trial active</Trans>
            )}
          </Badge>
        )}

        <Group mt="xs" gap="xs">
          <Button size="xs" variant="filled" color="dark">
            <Trans>Change plan</Trans>
          </Button>
          <Button size="xs" variant="default">
            <Trans>Add seats</Trans>
          </Button>
        </Group>
      </Stack>
    </Paper>
  );
}
