import { t } from "@lingui/core/macro";
import { cmsApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import type { PageFormValues } from "./types";

interface UseUpdatePageOptions {
  pageId: string;
  onSuccess: () => void;
}

export function useUpdatePage({ pageId, onSuccess }: UseUpdatePageOptions) {
  return useFormMutation({
    mutationFn: (values: PageFormValues) =>
      cmsApi.updatePage(pageId, {
        slug: values.slug.trim(),
        parentId: values.parentId ?? null,
        template: values.template ?? null,
        status: values.status,
        translations: values.translations.map((tr) => ({
          locale: tr.locale,
          title: tr.title?.trim() ?? "",
          content: tr.content?.trim() ?? "",
          seoTitle: tr.seoTitle?.trim() || null,
          seoDescription: tr.seoDescription?.trim() || null,
          seoOpenGraphTitle: tr.seoOpenGraphTitle?.trim() || null,
          seoOpenGraphDescription: tr.seoOpenGraphDescription?.trim() || null,
          seoCanonicalUrl: tr.seoCanonicalUrl?.trim() || null,
        })),
      }),
    invalidateKeys: [
      ["tenant", "cms-pages"],
      ["tenant", "cms-page", pageId],
    ],
    onSuccess,
    successNotification: {
      title: t`Page saved`,
      message: t`The CMS page has been updated successfully.`,
    },
    errorNotification: {
      title: t`Save failed`,
      message: t`Could not save the page. Please try again.`,
    },
  });
}
