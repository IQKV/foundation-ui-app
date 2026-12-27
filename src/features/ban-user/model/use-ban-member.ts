import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseBanMemberOptions {
  userId: string;
  tenantKey: string;
  displayName: string;
  onSuccess: () => void;
}

export function useBanMember({ userId, tenantKey, displayName, onSuccess }: UseBanMemberOptions) {
  return useFormMutation({
    mutationFn: (data: { reason?: string; expiresAt?: Date | null }) =>
      iamApi.banMember(tenantKey, userId, {
        reason: data.reason,
        expiresAt: data.expiresAt ? data.expiresAt.toISOString() : undefined,
      }),
    invalidateKeys: [["members", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Member banned`,
      message: t`${displayName} has been banned from this tenant. All their sessions have been invalidated.`,
    },
    errorNotification: {
      title: t`Ban failed`,
      message: t`Could not ban the member. Please try again.`,
    },
  });
}
