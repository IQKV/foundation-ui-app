import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/ui/test-utils";
import { useEntitlements, useUsage } from "@/features/manage-billing";
import { salesroomApi } from "@/shared/api";
import { DashboardWorkspacePulse } from "./dashboard-workspace-pulse";

vi.mock("@/features/manage-billing", () => ({
  useUsage: vi.fn(),
  useEntitlements: vi.fn(),
}));

vi.mock("@/shared/api", () => ({
  salesroomApi: { getBoardCount: vi.fn() },
}));

const mockUseUsage = vi.mocked(useUsage);
const mockUseEntitlements = vi.mocked(useEntitlements);
const mockGetBoardCount = vi.mocked(salesroomApi.getBoardCount);

describe("DashboardWorkspacePulse", () => {
  beforeEach(() => {
    mockUseUsage.mockReturnValue({
      data: {
        subjectType: "TENANT",
        subjectKey: "acme",
        metrics: [
          { metric: "catalog.venues", unit: "COUNT", value: 5, updatedAt: "2026-01-01T00:00:00" },
        ],
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useUsage>);
    mockUseEntitlements.mockReturnValue({
      data: {
        planCode: "pro",
        status: "active",
        currentPeriodEnd: null,
        planEntitlement: {
          maxUsers: 5,
          maxProjects: 10,
          features: {},
          meters: { "catalog.venues": { unit: "COUNT", limit: 50, period: "TOTAL" } },
        },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);
    mockGetBoardCount.mockResolvedValue({ status: null, total: 7 });
  });

  it("shows venues used against the plan allowance", async () => {
    await renderWithProviders(<DashboardWorkspacePulse tenantKey="acme" />);

    expect(await screen.findByText("5 / 50")).toBeInTheDocument();
  });

  it("shows only the venue count when the plan exposes no allowance", async () => {
    mockUseEntitlements.mockReturnValue({
      data: {
        planCode: "free",
        status: "active",
        currentPeriodEnd: null,
        planEntitlement: { maxUsers: 1, maxProjects: 1, features: {} },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);

    await renderWithProviders(<DashboardWorkspacePulse tenantKey="acme" />);

    expect(await screen.findByText("5")).toBeInTheDocument();
  });
});
