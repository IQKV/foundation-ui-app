import { t } from "@lingui/core/macro";
import { catalogApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import { toWriteRequest } from "./types";
import type { VenueFormValues } from "./types";

interface UseUpdateVenueOptions {
  venueId: string;
  onSuccess: () => void;
}

export function useUpdateVenue({ venueId, onSuccess }: UseUpdateVenueOptions) {
  return useFormMutation({
    mutationFn: (values: VenueFormValues) =>
      catalogApi.replaceVenue(venueId, toWriteRequest(values)),
    invalidateKeys: [
      ["tenant", "venues"],
      ["tenant", "venue", venueId],
    ],
    onSuccess,
    successNotification: {
      title: t`Venue updated`,
      message: t`The venue has been updated successfully.`,
    },
    errorNotification: {
      title: t`Update failed`,
      message: t`Could not update the venue. Please try again.`,
    },
  });
}
