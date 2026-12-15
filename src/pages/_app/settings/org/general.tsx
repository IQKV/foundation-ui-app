import { createFileRoute } from "@tanstack/react-router";
import { Stack, Group, Box, Title, Text, Paper, Skeleton } from "@mantine/core";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { SettingsLayout, TenantOwnerOnly } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { OrganizationSettings, useTenant } from "@/features/manage-organization";
import { LogoUpload } from "@/features/tenant-logo";
import { PlanSummary } from "@/features/manage-billing";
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

// ─── Company logo card ────────────────────────────────────────────────────────

function OrganizationLogoCard({ tenantKey }: { tenantKey: string }) {
  const { data: tenant, isLoading } = useTenant(tenantKey);

  return (
    <Paper withBorder radius="lg" className={classes.logoCard}>
      <Box className={classes.logoBanner} aria-hidden="true" />
      <Box className={classes.logoBody}>
        <Box className={classes.logoSection}>
          {isLoading ? (
            <Skeleton height={88} width={88} radius="md" />
          ) : (
            <LogoUpload tenantKey={tenantKey} logoUrl={tenant?.logoUrl ?? null} />
          )}
        </Box>
        <Box className={classes.logoIdentity}>
          <Title order={3} size="h4" fw={700}>
            {tenant?.displayName || tenant?.name}
          </Title>
          <Text size="sm" c="dimmed" mt={2}>
            {tenantKey}
          </Text>
        </Box>
      </Box>
    </Paper>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function OrganizationGeneralPage() {
  const { t } = useLingui();
  const { tenantKey } = useSession();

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

        <PlanSummary tenantKey={tenantKey} />
      </Group>

      <Stack gap="md">
        <TenantOwnerOnly>
          {tenantKey && isMultiTenantMode && (
            <>
              <OrganizationLogoCard tenantKey={tenantKey} />
              <OrganizationSettings tenantKey={tenantKey} />
            </>
          )}
        </TenantOwnerOnly>
      </Stack>
    </SettingsLayout>
  );
}
