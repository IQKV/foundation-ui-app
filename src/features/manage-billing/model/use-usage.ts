import { useQuery } from "@tanstack/react-query";
import { billingApi } from "@/shared/api";

/**
 * Hook to fetch the current subject's recorded usage totals across every metered metric.
 *
 * Subject resolves to tenant (multi-tenant) or user (single-tenant) server-side.
 * Totals update as the platform reconciles ingest events, so a short stale window is fine.
 */
export function useUsage() {
  return useQuery({
    queryKey: ["billing", "usage", "me"],
    queryFn: () => billingApi.getMyUsage(),
    staleTime: 1000 * 60 * 5,
  });
}
