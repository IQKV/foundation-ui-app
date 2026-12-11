import {
  Paper,
  SimpleGrid,
  Skeleton,
  Text,
  Alert,
  SegmentedControl,
  Stack,
  Group,
} from "@mantine/core";
import { CircleAlert } from "lucide-react";
import { Trans } from "@lingui/react/macro";
import { useState } from "react";
import { usePlans } from "../model/use-plans";
import { PlanCard } from "./plan-card";
import type { Plan } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./plan-list.module.css";

interface PlanListProps {
  currentPlanId?: string;
  onSelect?: (plan: Plan) => void;
  selectingPlanId?: string;
  personal: boolean;
}

export function PlanList({ currentPlanId, onSelect, selectingPlanId, personal }: PlanListProps) {
  const { data: plans, isLoading, isError } = usePlans();
  const [billingPeriod, setBillingPeriod] = useState<"MONTHLY" | "ANNUAL">("MONTHLY");

  const subjectPlans = (plans ?? []).filter(
    (plan) => plan.scope === (personal ? "USER" : "TENANT"),
  );

  if (isError) {
    return (
      <Alert
        icon={<CircleAlert size={16} />}
        title={<Trans>Error</Trans>}
        color="red"
        data-testid={TestSelectors.PLAN_LIST_ERROR}
      >
        <Trans>Failed to load plans. Please try again later.</Trans>
      </Alert>
    );
  }

  const filteredPlans = subjectPlans.filter((plan) => plan.billingPeriod === billingPeriod);
  const displayPlans = filteredPlans.length > 0 ? filteredPlans : subjectPlans;

  return (
    <Paper withBorder p="md" radius="md">
      <Stack gap="md">
        {/* Header */}
        <Group justify="space-between" align="flex-end">
          <Stack gap={2}>
            <Text size="sm" fw={600}>
              <Trans>Compare plans</Trans>
            </Text>
            <Text size="xs" c="dimmed">
              <Trans>Prices per seat, billed monthly. Save 15% with annual billing.</Trans>
            </Text>
          </Stack>
          <SegmentedControl
            size="xs"
            value={billingPeriod}
            onChange={(value) => setBillingPeriod(value as "MONTHLY" | "ANNUAL")}
            data={[
              { label: <Trans>Monthly</Trans>, value: "MONTHLY" },
              { label: <Trans>Yearly</Trans>, value: "ANNUAL" },
            ]}
          />
        </Group>

        {isLoading ? (
          <SimpleGrid
            cols={{ base: 1, sm: 2, lg: 3 }}
            spacing="md"
            data-testid={TestSelectors.PLAN_LIST_LOADING}
            className={classes.grid}
          >
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} height={280} radius="md" />
            ))}
          </SimpleGrid>
        ) : subjectPlans.length === 0 ? (
          <Text c="dimmed" ta="center" py="xl" data-testid={TestSelectors.PLAN_LIST_EMPTY}>
            <Trans>No plans available at the moment.</Trans>
          </Text>
        ) : (
          <SimpleGrid
            cols={{ base: 1, sm: 2, lg: 3 }}
            spacing="md"
            data-testid={TestSelectors.PLAN_LIST}
            className={classes.grid}
          >
            {displayPlans.map((plan) => (
              <PlanCard
                key={plan.id}
                plan={plan}
                isCurrent={plan.planCode === currentPlanId}
                onSelect={onSelect}
                loading={selectingPlanId === plan.planCode}
              />
            ))}
          </SimpleGrid>
        )}
      </Stack>
    </Paper>
  );
}
