import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/ui/test-utils";
import {
  useActiveSubscription,
  useEntitlements,
  useQuota,
  useUsage,
} from "@/features/manage-billing";
import { DashboardSubscriptionCard } from "./dashboard-my-day-panels";

vi.mock("@/features/manage-billing", () => ({
  useActiveSubscription: vi.fn(),
  useUsage: vi.fn(),
  useQuota: vi.fn(),
  useEntitlements: vi.fn(),
}));

vi.mock("@/features/venue-semantic-search", () => ({
  VenueSemanticSearchWidget: () => null,
}));

vi.mock("@/shared/api", () => ({
  catalogApi: { semanticSearch: vi.fn(), listVenues: vi.fn() },
}));

const GiB = 1024 ** 3;

const mockUseActiveSubscription = vi.mocked(useActiveSubscription);
const mockUseUsage = vi.mocked(useUsage);
const mockUseQuota = vi.mocked(useQuota);
const mockUseEntitlements = vi.mocked(useEntitlements);

type CardProps = Parameters<typeof DashboardSubscriptionCard>[0];

function renderCard(props: Partial<CardProps> = {}) {
  return renderWithProviders(
    <DashboardSubscriptionCard tenantKey="acme" personal={false} canManage showUsage {...props} />,
  );
}

describe("DashboardSubscriptionCard", () => {
  beforeEach(() => {
    mockUseActiveSubscription.mockReturnValue({
      data: {
        planId: "pro",
        status: "active",
        isInTrial: false,
        trialDaysLeft: null,
        currentPeriodEnd: "2026-02-01T00:00:00Z",
        cancelAtPeriodEnd: false,
      },
      isLoading: false,
      isError: false,
      error: null,
    } as unknown as ReturnType<typeof useActiveSubscription>);
    mockUseUsage.mockReturnValue({
      data: {
        subjectType: "TENANT",
        subjectKey: "acme",
        metrics: [
          {
            metric: "platform.members",
            unit: "COUNT",
            value: 4,
            updatedAt: "2026-01-01T00:00:00",
          },
          {
            metric: "catalog.storage.bytes",
            unit: "BYTES",
            value: 2 * GiB,
            updatedAt: "2026-01-01T00:00:00",
          },
        ],
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useUsage>);
    mockUseQuota.mockReturnValue(10);
    mockUseEntitlements.mockReturnValue({
      data: {
        planCode: "pro",
        status: "active",
        currentPeriodEnd: null,
        planEntitlement: {
          maxUsers: 10,
          maxProjects: 5,
          features: {},
          meters: { "catalog.storage.bytes": { unit: "BYTES", limit: 10 * GiB, period: null } },
        },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);
  });

  it("merges the plan, seat meter and storage gauge into one card", async () => {
    await renderCard();

    expect(screen.getByText("pro")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-usage-count")).toHaveTextContent("4 of 10");
    expect(screen.getByTestId("dashboard-seats-progress")).toBeInTheDocument();
    expect(screen.getByTestId("dashboard-storage-gauge")).toHaveTextContent(
      "2.00 GiB of 10.00 GiB",
    );
    expect(screen.getByText("Manage subscription")).toBeInTheDocument();
  });

  it("hides the storage gauge when the plan declares no storage allowance", async () => {
    mockUseEntitlements.mockReturnValue({
      data: {
        planCode: "free",
        status: "active",
        currentPeriodEnd: null,
        planEntitlement: { maxUsers: 10, maxProjects: 1, features: {} },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);

    await renderCard();

    expect(screen.queryByTestId("dashboard-storage-gauge")).not.toBeInTheDocument();
  });

  it("hides the manage button for members who cannot manage the subscription", async () => {
    await renderCard({ canManage: false });

    expect(screen.getByText("pro")).toBeInTheDocument();
    expect(screen.queryByText("Manage subscription")).not.toBeInTheDocument();
  });

  it("hides the seat progress bar when the plan is unlimited", async () => {
    mockUseQuota.mockReturnValue(0);

    await renderCard();

    expect(screen.getByTestId("dashboard-usage-count")).toHaveTextContent("4 used");
    expect(screen.queryByTestId("dashboard-seats-progress")).not.toBeInTheDocument();
  });

  it("omits the usage section for personal workspaces", async () => {
    await renderCard({ personal: true, showUsage: false });

    expect(screen.queryByTestId("dashboard-usage-count")).not.toBeInTheDocument();
    expect(screen.queryByTestId("dashboard-storage-gauge")).not.toBeInTheDocument();
  });
});
