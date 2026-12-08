import { Stack, Group, Text, ThemeIcon, Badge } from "@mantine/core";
import { Check, X, Users, Folder } from "lucide-react";
import { Trans } from "@lingui/react/macro";
import type { PlanEntitlement as PlanEntitlementType } from "@/shared/api";
import { PLATFORM_MEMBERS_METRIC, formatUsageValue } from "@/entities/usage";
import { TestSelectors } from "@/shared/lib/test-selectors";

interface PlanEntitlementProps {
  features: PlanEntitlementType;
  showTitle?: boolean;
  /** Hide the Projects row; the available-plan cards drop the unused maxProjects quota. */
  showProjects?: boolean;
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

export function PlanEntitlement({
  features,
  showTitle = true,
  showProjects = true,
}: PlanEntitlementProps) {
  return (
    <Stack gap="md" data-testid={TestSelectors.PLAN_FEATURES}>
      {showTitle && (
        <Text fw={500} size="sm" c="dimmed">
          <Trans>Plan Features</Trans>
        </Text>
      )}

      <Stack gap="sm">
        <FeatureItem
          icon={<Users size={14} />}
          label={<Trans>Team Members</Trans>}
          value={features.maxUsers}
          isUnlimited={features.maxUsers === 0}
          testId={TestSelectors.PLAN_FEATURE_MAX_USERS}
        />

        {showProjects && (
          <FeatureItem
            icon={<Folder size={14} />}
            label={<Trans>Projects</Trans>}
            value={features.maxProjects}
            isUnlimited={features.maxProjects === 0}
            testId={TestSelectors.PLAN_FEATURE_MAX_PROJECTS}
          />
        )}

        {Object.entries(features.features ?? {}).map(([code, feature]) => (
          <FeatureItem
            key={code}
            icon={<Check size={14} />}
            label={feature.title}
            value={feature.value?.toLowerCase() === "true"}
            testId={
              code === "priority_support"
                ? TestSelectors.PLAN_FEATURE_PRIORITY_SUPPORT
                : code === "advanced_analytics"
                  ? TestSelectors.PLAN_FEATURE_ADVANCED_ANALYTICS
                  : undefined
            }
          />
        ))}

        {/* platform.members is already shown as the Team Members row above */}
        {Object.entries(features.meters ?? {})
          .filter(([metricKey]) => metricKey !== PLATFORM_MEMBERS_METRIC)
          .map(([metricKey, meter]) => {
            const label = metricKey.split(".").pop() ?? metricKey;
            const formatted =
              meter.limit === 0 ? null : formatUsageValue(meter.limit, meter.unit as any);
            return (
              <Group key={metricKey} justify="space-between" align="center">
                <Group gap="xs">
                  <ThemeIcon size="sm" radius="xl" variant="light" color="blue">
                    <Check size={14} />
                  </ThemeIcon>
                  <Text size="sm" style={{ textTransform: "capitalize" }}>
                    {label}
                  </Text>
                </Group>
                {formatted == null ? (
                  <Badge color="blue" variant="light" size="sm">
                    <Trans>Unlimited</Trans>
                  </Badge>
                ) : (
                  <Badge color="gray" variant="outline" size="sm">
                    {formatted}
                  </Badge>
                )}
              </Group>
            );
          })}
      </Stack>
    </Stack>
  );
}
