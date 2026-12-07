import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/ui/test-utils";
import { useQuota, useUsage } from "@/features/manage-billing";
import { DashboardUsage } from "./dashboard-usage";

vi.mock("@/features/manage-billing", () => ({
  useUsage: vi.fn(),
  useQuota: vi.fn(),
}));

const mockUseUsage = vi.mocked(useUsage);
const mockUseQuota = vi.mocked(useQuota);

describe("DashboardUsage", () => {
  beforeEach(() => {
    mockUseUsage.mockReturnValue({
      data: {
        subjectType: "TENANT",
        subjectKey: "acme",
        metrics: [
          { metric: "platform.members", unit: "COUNT", value: 4, updatedAt: "2026-01-01T00:00:00" },
        ],
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useUsage>);
    mockUseQuota.mockReturnValue(10);
  });

  it("renders members against the seat quota", async () => {
    await renderWithProviders(<DashboardUsage />);

    expect(screen.getByTestId("dashboard-usage-count")).toHaveTextContent("4");
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("hides the meter when the plan is unlimited", async () => {
    mockUseQuota.mockReturnValue(0);

    await renderWithProviders(<DashboardUsage />);

    expect(screen.getByTestId("dashboard-usage-count")).toHaveTextContent("4");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });
});
