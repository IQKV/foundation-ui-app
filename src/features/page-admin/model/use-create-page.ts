import { t } from "@lingui/core/macro";
import { cmsApi } from "@/shared/api";
import { useFormMutation } from "@/shared/lib/use-form-mutation";
import type { PageFormValues } from "./types";

interface UseCreatePageOptions {
  onSuccess: () => void;
}

export function useCreatePage({ onSuccess }: UseCreatePageOptions) {
  return useFormMutation({
    mutationFn: (values: PageFormValues) =>
      cmsApi.createPage({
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
    invalidateKeys: [["tenant", "cms-pages"]],
    onSuccess,
    successNotification: {
      title: t`Page created`,
      message: t`The CMS page has been created successfully.`,
    },
    errorNotification: {
      title: t`Creation failed`,
      message: t`Could not create the page. Please try again.`,
    },
  });
}
