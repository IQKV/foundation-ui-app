import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseChangePasswordOptions {
  onSuccess: () => void;
}

/**
 * Encapsulates the POST /v1/iam/users/me/password mutation.
 * Requires the current password for re-authentication.
 * On success, all existing sessions are invalidated server-side.
 */
export function useChangePassword({ onSuccess }: UseChangePasswordOptions) {
  return useFormMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) =>
      iamApi.changePassword(data),
    onSuccess,
    successNotification: {
      title: t`Password changed`,
      message: t`Your password has been updated. All other sessions have been invalidated.`,
    },
    errorNotification: {
      title: t`Password change failed`,
      message: (error) => {
        const status = (error as { response?: { status?: number } })?.response?.status;
        return status === 401
          ? t`Current password is incorrect. Please try again.`
          : t`Could not change your password. Please try again.`;
      },
    },
  });
}
