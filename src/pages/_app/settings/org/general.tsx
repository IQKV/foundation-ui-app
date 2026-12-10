import { createFileRoute } from "@tanstack/react-router";
import { Stack, Group, Box, Title, Text } from "@mantine/core";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { SettingsLayout, TenantOwnerOnly } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { OrganizationSettings } from "@/features/manage-organization";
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
          {tenantKey && isMultiTenantMode && <OrganizationSettings tenantKey={tenantKey} />}
        </TenantOwnerOnly>
      </Stack>
    </SettingsLayout>
  );
}
