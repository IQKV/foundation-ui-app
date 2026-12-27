import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseUnbanMemberOptions {
  userId: string;
  tenantKey: string;
  displayName: string;
  onSuccess: () => void;
}

export function useUnbanMember({
  userId,
  tenantKey,
  displayName,
  onSuccess,
}: UseUnbanMemberOptions) {
  return useFormMutation({
    mutationFn: () => iamApi.unbanMember(tenantKey, userId),
    invalidateKeys: [["members", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Member unbanned`,
      message: t`${displayName} has been unbanned and can now access this tenant again.`,
    },
    errorNotification: {
      title: t`Unban failed`,
      message: t`Could not unban the member. Please try again.`,
    },
  });
}
