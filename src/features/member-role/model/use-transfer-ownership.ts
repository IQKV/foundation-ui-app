import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseTransferOwnershipOptions {
  userId: string;
  tenantKey: string;
  displayName: string;
  onSuccess: () => void;
}

export function useTransferOwnership({
  userId,
  tenantKey,
  displayName,
  onSuccess,
}: UseTransferOwnershipOptions) {
  return useFormMutation({
    mutationFn: () => iamApi.transferOwnership(tenantKey, userId),
    invalidateKeys: [["members", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Ownership transferred`,
      message: t`Ownership has been transferred to ${displayName}. You are now a member.`,
    },
    errorNotification: {
      title: t`Transfer failed`,
      message: t`Could not transfer ownership. Please try again.`,
    },
  });
}
