import { createFileRoute } from "@tanstack/react-router";
import { Stack } from "@mantine/core";
import { useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { SettingsLayout, TenantOwnerOnly } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { OrganizationSettings } from "@/features/manage-organization";
import { isMultiTenantMode } from "@/app/config";
import { guardMultiTenantRoute } from "@/app/config";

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

      <Stack gap="md">
        <TenantOwnerOnly>
          {tenantKey && isMultiTenantMode && <OrganizationSettings tenantKey={tenantKey} />}
        </TenantOwnerOnly>
      </Stack>
    </SettingsLayout>
  );
}
