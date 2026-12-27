import { t } from "@lingui/core/macro";
import { catalogApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseDeleteVenueOptions {
  onSuccess: () => void;
}

export function useDeleteVenue({ onSuccess }: UseDeleteVenueOptions) {
  return useFormMutation({
    mutationFn: (id: string) => catalogApi.deleteVenue(id),
    invalidateKeys: [
      ["tenant", "venues"],
      ["billing", "usage", "me"],
    ],
    onSuccess,
    successNotification: {
      title: t`Venue deleted`,
      message: t`The venue has been deleted.`,
    },
    errorNotification: {
      title: t`Delete failed`,
      message: t`Could not delete the venue. Please try again.`,
    },
  });
}
