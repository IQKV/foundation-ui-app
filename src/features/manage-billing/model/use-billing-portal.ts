import { t } from "@lingui/core/macro";
import { billingApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

/**
 * `personal` selects the billing subject: true → the caller's user portal
 * (personal workspace), false → the active tenant's portal.
 */
export function useBillingPortal(tenantKey: string | null, personal: boolean) {
  return useFormMutation({
    mutationFn: () => {
      if (personal) {
        return billingApi.createUserPortalSession();
      }
      if (!tenantKey) throw new Error("No tenant key");
      return billingApi.createTenantPortalSession(tenantKey);
    },
    onSuccess: (res) => {
      window.location.href = res.url;
    },
    errorNotification: {
      title: t`Portal error`,
      message: t`Could not open the billing portal. Please try again.`,
    },
  });
}
