import { t } from "@lingui/core/macro";
import { iamApi, type UpdateMemberAuthoritiesRequest } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseUpdateMemberAuthoritiesOptions {
  userId: string;
  tenantKey: string;
  displayName: string;
  onSuccess: () => void;
}

export function useUpdateMemberAuthorities({
  userId,
  tenantKey,
  displayName,
  onSuccess,
}: UseUpdateMemberAuthoritiesOptions) {
  return useFormMutation({
    mutationFn: (data: UpdateMemberAuthoritiesRequest) =>
      iamApi.updateMemberAuthorities(tenantKey, userId, data),
    invalidateKeys: [["members", tenantKey]],
    onSuccess,
    successNotification: {
      title: t`Role updated`,
      message: t`${displayName}'s role has been updated successfully.`,
    },
    errorNotification: {
      title: t`Update failed`,
      message: t`Could not update the member's role. Please try again.`,
    },
  });
}
