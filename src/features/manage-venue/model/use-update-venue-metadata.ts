import { t } from "@lingui/core/macro";
import { catalogApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import { setFieldValue } from "./metadata-utils";
import type { MetadataDocument } from "./metadata-utils";
import type { MetadataFieldDefinition } from "./metadata-spec";

export interface VenueMetadataChange {
  field: MetadataFieldDefinition;
  value: unknown;
}

export interface SaveVenueMetadataPayload {
  base: MetadataDocument;
  changes: VenueMetadataChange[];
}

interface UseUpdateVenueMetadataOptions {
  venueId: string;
  sectionLabel: string;
  onSuccess: () => void;
}

/**
 * Saves a single metadata section by merging its changed fields into the
 * current document and PATCHing the full metadata string.
 *
 * shortcut: last write wins — concurrent section edits can clobber each other.
 * Acceptable for single-editor tenant console.
 */
export function useUpdateVenueMetadata({
  venueId,
  sectionLabel,
  onSuccess,
}: UseUpdateVenueMetadataOptions) {
  return useFormMutation({
    mutationFn: ({ base, changes }: SaveVenueMetadataPayload) => {
      const next = changes.reduce(
        (acc, change) => setFieldValue(acc, change.field, change.value),
        base,
      );
      return catalogApi.patchVenueMetadata(venueId, { metadata: JSON.stringify(next) });
    },
    invalidateKeys: [
      ["tenant", "venues"],
      ["tenant", "venue", venueId],
    ],
    onSuccess,
    successNotification: {
      title: t`Metadata updated`,
      message: t`${sectionLabel} saved.`,
    },
    errorNotification: {
      title: t`Update failed`,
      message: t`Could not save the metadata. Please try again.`,
    },
  });
}
