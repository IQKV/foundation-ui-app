import { t } from "@lingui/core/macro";
import { catalogApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import { toWriteRequest } from "./types";
import type { VenueFormValues } from "./types";

interface UseCreateVenueOptions {
  onSuccess: () => void;
}

export function useCreateVenue({ onSuccess }: UseCreateVenueOptions) {
  return useFormMutation({
    mutationFn: (values: VenueFormValues) => catalogApi.createVenue(toWriteRequest(values)),
    invalidateKeys: [
      ["tenant", "venues"],
      ["billing", "usage", "me"],
    ],
    onSuccess,
    successNotification: {
      title: t`Venue created`,
      message: t`The venue has been created successfully.`,
    },
    errorNotification: {
      title: t`Creation failed`,
      message: t`Could not create the venue. Please try again.`,
    },
  });
}
