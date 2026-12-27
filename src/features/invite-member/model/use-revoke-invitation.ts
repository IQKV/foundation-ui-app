import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseRevokeInvitationOptions {
  tenantKey: string;
  invitationId: string;
  email: string;
  onSuccess: () => void;
}

/**
 * Encapsulates DELETE /v1/iam/tenants/{tenantKey}/invitations/{invitationId}.
 * X-Tenant-ID is injected automatically by the auth interceptor.
 * Invalidates ["invitations", tenantKey] on success.
 */
export function useRevokeInvitation({
  tenantKey,
  invitationId,
  email,
  onSuccess,
}: UseRevokeInvitationOptions) {
  return useFormMutation({
    mutationFn: () => iamApi.revokeInvitation(tenantKey, invitationId),
    invalidateKeys: [["invitations", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Invitation revoked`,
      message: t`Invitation for ${email} has been revoked.`,
    },
    errorNotification: {
      title: t`Revoke failed`,
      message: t`Could not revoke the invitation. Please try again.`,
    },
  });
}
