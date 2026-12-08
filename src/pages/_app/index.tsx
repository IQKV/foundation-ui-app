import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Anchor,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from "@mantine/core";
import { Building, CalendarDays, Plus, Sparkles, UserCheck, UserX } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useQuery } from "@tanstack/react-query";

import { PageTitle } from "@/shared/lib/page-title";
import { PageHeader } from "@/shared/ui";
import { iamApi } from "@/shared/api";
import { useSession } from "@/processes/session";
import { AskAiButton, useAiContextActions } from "@/features/ask-ai";
import type { ChatEndpoints } from "@/features/ask-ai";
import { FeatureGate, useEntitlementsContext } from "@/features/manage-billing";
import { BILLING_FEATURES, isMultiTenantMode } from "@/app/config";
import {
  DashboardSubscriptionCard,
  DashboardStatCard,
  DashboardSignupChart,
  DashboardWorkspacePulse,
  PersonalWorkspaceCard,
  RecentCatalogCard,
  VenueIntelligencePanel,
} from "@/widgets";
import { widgetExtension } from "@/app/addons";
import classes from "./index.module.css";

export const Route = createFileRoute("/_app/")({
  component: DashboardPage,
});

// ─── Page ─────────────────────────────────────────────────────────────────────

function DashboardPage() {
  const { t } = useLingui();
  const { tenantKey, payload, isPersonalWorkspace, isTenantOwner } = useSession();
  const { hasFeature } = useEntitlementsContext();
  const firstName = payload?.first_name ?? "";
  const addonWidgets = widgetExtension.getWidgets("dashboard");
  const catalogChatEndpoints = useMemo<ChatEndpoints>(
    () => ({
      send: "/v1/catalog/chat",
      sessions: "/v1/catalog/chat/sessions",
      messages: "/v1/catalog/chat/sessions/:sessionId/messages",
      delete: "/v1/catalog/chat/sessions/:sessionId",
    }),
    [],
  );
  const catalogAiActions = useMemo(
    () => [
      {
        label: t`Summarize my catalog`,
        subtitle: t`See coverage and research gaps`,
        message: t`Summarize my venue catalog, highlighting profile coverage and research gaps.`,
      },
      {
        label: t`Find venues to shortlist`,
        subtitle: t`Start with your event requirements`,
        message: t`Help me shortlist venues for my event. Ask me about location, capacity, and must-have amenities.`,
      },
      {
        label: t`What should I research next?`,
        subtitle: t`Find useful next steps`,
        message: t`Review my venue catalog and suggest which venue profiles or source documents I should research next.`,
      },
    ],
    [t],
  );
  useAiContextActions(catalogAiActions, { endpoints: catalogChatEndpoints });

  // Fetch tenant details — all members should be able to see this.
  const { data: tenant, isLoading: tenantLoading } = useQuery({
    queryKey: ["tenant", tenantKey],
    queryFn: () => iamApi.getTenant(tenantKey!),
    enabled: !!tenantKey,
    retry: false,
  });

  // Fetch aggregate stats snapshot (counts only, no series) — TENANT_OWNER only, requires advanced_analytics.
  // Uses the same query key root as DashboardSignupChart so TanStack Query deduplicates
  // requests when both run with the same granularity.
  const { data: statsSnapshot, isLoading: statsLoading } = useQuery({
    queryKey: ["tenant", tenantKey, "stats", "snapshot"],
    queryFn: () =>
      iamApi.getTenantUserStats(tenantKey!, {
        // One-day window on today: we only need the counts, not the series.
        // The chart widget issues its own query with the proper date range.
        from: new Date().toISOString().slice(0, 10),
        granularity: "day",
      }),
    enabled:
      !!tenantKey &&
      isTenantOwner &&
      !isPersonalWorkspace &&
      isMultiTenantMode &&
      hasFeature(BILLING_FEATURES.ADVANCED_ANALYTICS),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const canManageSubscription = isPersonalWorkspace || isTenantOwner;
  const today = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(new Date());

  return (
    <Container size="xl" py={0} className={classes.page}>
      <PageTitle segments={[t`My Day`]} />

      <PageHeader
        title={<Trans>My Day</Trans>}
        breadcrumbs={[{ label: <Trans>Home</Trans> }, { label: <Trans>Dashboard</Trans> }]}
      />

      <Stack gap="md">
        <Paper withBorder radius="lg" p="xl" className={classes.hero}>
          <Group justify="space-between" align="center" gap="xl" wrap="wrap">
            <Stack gap="xs">
              <Group gap="xs">
                <ThemeIcon size="sm" variant="light" color="blue" radius="sm">
                  <CalendarDays size={14} />
                </ThemeIcon>
                <Text size="sm" fw={500} c="dimmed">
                  {today}
                </Text>
              </Group>
              <Title order={1} size="h2" fw={700}>
                {firstName ? (
                  <Trans>Welcome back, {firstName}.</Trans>
                ) : (
                  <Trans>Welcome back.</Trans>
                )}
              </Title>
              <Text c="dimmed" size="sm">
                {tenantLoading ? (
                  <Skeleton height={16} width={180} radius="sm" />
                ) : (
                  (tenant?.name ?? <Trans>Here’s what’s happening in your workspace.</Trans>)
                )}
              </Text>
              {isMultiTenantMode && !isPersonalWorkspace && (
                <Anchor component={Link} to="/account/settings/organization" size="sm" fw={500}>
                  <Group gap={6} wrap="nowrap" component="span">
                    <Building size={16} />
                    <Trans>Manage organization</Trans>
                  </Group>
                </Anchor>
              )}
            </Stack>

            <Group gap="sm">
              <Button
                component={Link}
                to="/venues/add"
                leftSection={<Plus size={16} />}
                radius="sm"
              >
                <Trans>Add or import a venue</Trans>
              </Button>
              <Button
                component={Link}
                to="/venues"
                variant="light"
                leftSection={<Sparkles size={16} />}
                radius="sm"
              >
                <Trans>Explore venues with AI</Trans>
              </Button>
              <AskAiButton />
            </Group>
          </Group>
        </Paper>

        {tenantKey && (
          <div className={classes.contentGrid}>
            <Stack gap="md" className={classes.mainColumn}>
              <VenueIntelligencePanel tenantKey={tenantKey} />
            </Stack>

            <Stack gap="md" className={classes.sideColumn}>
              <DashboardWorkspacePulse tenantKey={tenantKey} />
            </Stack>
          </div>
        )}

        <div className={classes.contentGrid}>
          <Stack gap="md" className={classes.mainColumn}>
            {tenantKey && <RecentCatalogCard tenantKey={tenantKey} />}
          </Stack>

          <Stack gap="md" className={classes.sideColumn}>
            {/* Subscription + seat/file usage vs plan allowance — visible to all tenant members */}
            {(tenantKey || isPersonalWorkspace) && (
              <DashboardSubscriptionCard
                tenantKey={tenantKey}
                personal={isPersonalWorkspace}
                canManage={canManageSubscription}
                showUsage={isMultiTenantMode && !isPersonalWorkspace}
              />
            )}

            {isMultiTenantMode && isPersonalWorkspace && <PersonalWorkspaceCard />}
          </Stack>
        </div>

        {isMultiTenantMode && isTenantOwner && tenantKey && (
          <FeatureGate feature={BILLING_FEATURES.ADVANCED_ANALYTICS}>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <DashboardStatCard
                icon={<UserCheck size={20} />}
                color="green"
                value={
                  statsLoading ? (
                    <Skeleton height={28} width={48} radius="sm" />
                  ) : (
                    (statsSnapshot?.activeMembers.toLocaleString() ?? "—")
                  )
                }
                label={<Trans>Active members</Trans>}
              />
              <DashboardStatCard
                icon={<UserX size={20} />}
                color="orange"
                value={
                  statsLoading ? (
                    <Skeleton height={28} width={48} radius="sm" />
                  ) : statsSnapshot != null ? (
                    (statsSnapshot.lockedMembers + statsSnapshot.suspendedMembers).toLocaleString()
                  ) : (
                    "—"
                  )
                }
                label={<Trans>Locked / Suspended</Trans>}
              />
            </SimpleGrid>
          </FeatureGate>
        )}

        {isMultiTenantMode && isTenantOwner && tenantKey && (
          <FeatureGate feature={BILLING_FEATURES.ADVANCED_ANALYTICS} showUpgradePrompt>
            <DashboardSignupChart
              tenantKey={tenantKey}
              activeMembers={statsSnapshot?.activeMembers}
              lockedMembers={statsSnapshot?.lockedMembers}
              suspendedMembers={statsSnapshot?.suspendedMembers}
              statsLoading={statsLoading}
            />
          </FeatureGate>
        )}

        {addonWidgets.length > 0 && (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {addonWidgets.map((widget) => {
              const WidgetComponent = widget.component;
              return <WidgetComponent key={widget.id} />;
            })}
          </SimpleGrid>
        )}
      </Stack>
    </Container>
  );
}
