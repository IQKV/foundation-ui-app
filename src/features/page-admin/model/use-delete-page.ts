import { t } from "@lingui/core/macro";
import { cmsApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";

interface UseDeletePageOptions {
  onSuccess: () => void;
}

export function useDeletePage({ onSuccess }: UseDeletePageOptions) {
  return useFormMutation({
    mutationFn: (pageId: string) => cmsApi.deletePage(pageId),
    invalidateKeys: [["tenant", "cms-pages"]],
    onSuccess,
    successNotification: {
      title: t`Page deleted`,
      message: t`The CMS page has been deleted.`,
    },
    errorNotification: {
      title: t`Delete failed`,
      message: t`Could not delete the page. Please try again.`,
    },
  });
}
