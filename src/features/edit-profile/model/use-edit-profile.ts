import { t } from "@lingui/core/macro";
import { iamApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import { dynamicActivateLocale } from "@/shared/locales";
import type { EditProfileFormValues } from "./types";

interface UseEditProfileOptions {
  onSuccess: () => void;
}

/**
 * Encapsulates the PATCH /v1/iam/users/me mutation.
 * X-Tenant-ID is injected automatically by the auth interceptor.
 * Invalidates the ["me"] query on success so the profile page re-fetches.
 *
 * When the user changes their locale, the Lingui catalog is activated
 * immediately after the server confirms the update, so the UI language
 * switches in the same interaction without a page reload.
 */
export function useEditProfile({ onSuccess }: UseEditProfileOptions) {
  return useFormMutation({
    mutationFn: (values: EditProfileFormValues) =>
      iamApi.updateMe({
        firstName: values.firstName,
        lastName: values.lastName,
        locale: values.locale ?? undefined,
      }),
    invalidateKeys: [["me"]],
    onSuccess: async (_, variables) => {
      // Activate the new locale in Lingui if it changed
      if (variables.locale) {
        await dynamicActivateLocale(variables.locale);
        document.cookie = `locale=${variables.locale};path=/;max-age=31536000;SameSite=Lax`;
      }
      onSuccess();
    },
    successNotification: {
      title: t`Profile updated`,
      message: t`Your profile has been saved.`,
    },
    errorNotification: {
      title: t`Update failed`,
      message: t`Could not update your profile. Please try again.`,
    },
  });
}
