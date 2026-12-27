import { t } from "@lingui/core/macro";
import { catalogApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseBulkDeleteVenuesOptions {
  onSuccess: () => void;
}

export function useBulkDeleteVenues({ onSuccess }: UseBulkDeleteVenuesOptions) {
  return useFormMutation({
    mutationFn: (ids: string[]) => catalogApi.bulkDeleteVenues(ids),
    invalidateKeys: [["tenant", "venues"]],
    onSuccess,
    successNotification: {
      title: t`Venues deleted`,
      message: (_data, ids) =>
        ids.length === 1
          ? t`The venue has been deleted.`
          : t`${ids.length} venues have been deleted.`,
    },
    errorNotification: {
      title: t`Delete failed`,
      message: t`Could not delete the selected venues. Please try again.`,
    },
  });
}
