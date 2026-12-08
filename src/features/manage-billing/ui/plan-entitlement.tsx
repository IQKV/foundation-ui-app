import { Stack, Group, Text, ThemeIcon, Badge } from "@mantine/core";
import { Check, X, Users, Folder, Headset, ChartBar } from "lucide-react";
import { Trans } from "@lingui/react/macro";
import type { PlanEntitlement as PlanEntitlementType } from "@/shared/api";
import { BILLING_FEATURES } from "@/app/config";
import { TestSelectors } from "@/shared/lib/test-selectors";

interface PlanEntitlementProps {
  features: PlanEntitlementType;
  showTitle?: boolean;
}

interface FeatureItemProps {
  icon: React.ReactNode;
  label: React.ReactNode;
  value: boolean | number;
  isUnlimited?: boolean;
  testId?: string;
}

function FeatureItem({ icon, label, value, isUnlimited, testId }: FeatureItemProps) {
  const renderValue = () => {
    if (typeof value === "boolean") {
      return (
        <ThemeIcon
          size="sm"
          radius="xl"
          color={value ? "green" : "gray"}
          variant={value ? "filled" : "outline"}
        >
          {value ? <Check size={12} /> : <X size={12} />}
        </ThemeIcon>
      );
    }

    if (isUnlimited) {
      return (
        <Badge color="blue" variant="light" size="sm">
          <Trans>Unlimited</Trans>
        </Badge>
      );
    }

    return (
      <Badge color="gray" variant="outline" size="sm">
        {value.toLocaleString()}
      </Badge>
    );
  };

  return (
    <Group justify="space-between" align="center" data-testid={testId}>
      <Group gap="xs">
        <ThemeIcon size="sm" radius="xl" variant="light" color="blue">
          {icon}
        </ThemeIcon>
        <Text size="sm">{label}</Text>
      </Group>
      {renderValue()}
    </Group>
  );
}

export function PlanEntitlement({ features, showTitle = true }: PlanEntitlementProps) {
  const prioritySupportEntry = features.features[BILLING_FEATURES.PRIORITY_SUPPORT];
  const hasPrioritySupport =
    prioritySupportEntry !== undefined && prioritySupportEntry.value.toLowerCase() === "true";

  const advancedAnalyticsEntry = features.features[BILLING_FEATURES.ADVANCED_ANALYTICS];
  const hasAdvancedAnalytics =
    advancedAnalyticsEntry !== undefined && advancedAnalyticsEntry.value.toLowerCase() === "true";

  return (
    <Stack gap="md" data-testid={TestSelectors.PLAN_FEATURES}>
      {showTitle && (
        <Text fw={500} size="sm" c="dimmed">
          <Trans>Plan Features</Trans>
        </Text>
      )}

      <Stack gap="sm">
        <FeatureItem
          icon={<Headset size={14} />}
          label={<Trans>Priority Support</Trans>}
          value={hasPrioritySupport}
          testId={TestSelectors.PLAN_FEATURE_PRIORITY_SUPPORT}
        />

        <FeatureItem
          icon={<ChartBar size={14} />}
          label={<Trans>Advanced Analytics</Trans>}
          value={hasAdvancedAnalytics}
          testId={TestSelectors.PLAN_FEATURE_ADVANCED_ANALYTICS}
        />

        <FeatureItem
          icon={<Users size={14} />}
          label={<Trans>Team Members</Trans>}
          value={features.maxUsers}
          isUnlimited={features.maxUsers === 0}
          testId={TestSelectors.PLAN_FEATURE_MAX_USERS}
        />

        <FeatureItem
          icon={<Folder size={14} />}
          label={<Trans>Projects</Trans>}
          value={features.maxProjects}
          isUnlimited={features.maxProjects === 0}
          testId={TestSelectors.PLAN_FEATURE_MAX_PROJECTS}
        />
      </Stack>
    </Stack>
  );
}
