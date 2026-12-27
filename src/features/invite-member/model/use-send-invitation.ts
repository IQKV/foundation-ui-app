import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import type { SendInvitationFormValues } from "./types";

interface UseSendInvitationOptions {
  tenantKey: string;
  onSuccess: () => void;
}

/**
 * Encapsulates POST /v1/iam/tenants/{tenantKey}/invitations.
 * X-Tenant-ID is injected automatically by the auth interceptor.
 * Invalidates ["invitations", tenantKey] on success.
 */
export function useSendInvitation({ tenantKey, onSuccess }: UseSendInvitationOptions) {
  return useFormMutation({
    mutationFn: (values: SendInvitationFormValues) =>
      iamApi.sendInvitation(tenantKey, {
        email: values.email.trim(),
        authority: values.authority,
      }),
    invalidateKeys: [["invitations", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Invitation sent`,
      message: (invitation) => t`Invitation sent to ${invitation.email}.`,
    },
    errorNotification: {
      title: t`Failed to send invitation`,
      message: t`Could not send the invitation. Please try again.`,
    },
  });
}
