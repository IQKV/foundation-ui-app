import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/ui/test-utils";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { EntitlementsCard } from "./entitlements-card";
import { useEntitlements } from "../model/use-entitlements";
import { useEntitlementsContext } from "../model/entitlements-context";
import { useSession } from "@/processes/session/use-session";

vi.mock("../model/use-entitlements", () => ({ useEntitlements: vi.fn() }));
vi.mock("../model/entitlements-context", () => ({ useEntitlementsContext: vi.fn() }));
vi.mock("@/processes/session/use-session", () => ({ useSession: vi.fn() }));

const mockUseEntitlements = vi.mocked(useEntitlements);
const mockUseEntitlementsContext = vi.mocked(useEntitlementsContext);
const mockUseSession = vi.mocked(useSession);

const entitlement = { maxUsers: 3, maxProjects: 2, features: {} };

const mockData = (overrides: Record<string, unknown> = {}) => ({
  planCode: "pro-monthly",
  status: "active",
  currentPeriodEnd: "2026-05-01T00:00:00Z",
  planEntitlement: entitlement,
  ...overrides,
});

describe("EntitlementsCard", () => {
  beforeEach(() => {
    mockUseSession.mockReturnValue({ isPersonalWorkspace: false } as ReturnType<typeof useSession>);
    mockUseEntitlementsContext.mockReturnValue({
      hasFeature: vi.fn(),
      getQuota: vi.fn(),
    } as unknown as ReturnType<typeof useEntitlementsContext>);
  });

  it("reads the plan from the backend `planEntitlement` field", async () => {
    mockUseEntitlements.mockReturnValue({
      data: mockData(),
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);

    await renderWithProviders(<EntitlementsCard />);

    expect(screen.getByTestId(TestSelectors.ENTITLEMENTS_PLAN_CODE)).toHaveTextContent(
      "pro-monthly",
    );
    expect(screen.getByTestId(TestSelectors.PLAN_FEATURE_MAX_USERS)).toBeInTheDocument();
  });

  it("hides the renewal date when the period end is null", async () => {
    mockUseEntitlements.mockReturnValue({
      data: mockData({ currentPeriodEnd: null }),
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof useEntitlements>);

    await renderWithProviders(<EntitlementsCard />);

    expect(screen.getByTestId(TestSelectors.ENTITLEMENTS_PLAN_CODE)).toBeInTheDocument();
    expect(screen.queryByTestId(TestSelectors.ENTITLEMENTS_PERIOD_END)).not.toBeInTheDocument();
  });
});
