import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/ui/test-utils";
import { TestSelectors } from "@/shared/lib/test-selectors";
import { PlanEntitlement } from "./plan-entitlement";

describe("PlanEntitlement", () => {
  it("shows the Projects row by default", async () => {
    await renderWithProviders(
      <PlanEntitlement features={{ maxUsers: 5, maxProjects: 3, features: {} }} />,
    );

    expect(screen.getByTestId(TestSelectors.PLAN_FEATURE_MAX_PROJECTS)).toBeInTheDocument();
  });

  it("hides the Projects row when showProjects is false", async () => {
    await renderWithProviders(
      <PlanEntitlement
        features={{ maxUsers: 5, maxProjects: 3, features: {} }}
        showProjects={false}
      />,
    );

    expect(screen.getByTestId(TestSelectors.PLAN_FEATURE_MAX_USERS)).toBeInTheDocument();
    expect(screen.queryByTestId(TestSelectors.PLAN_FEATURE_MAX_PROJECTS)).not.toBeInTheDocument();
  });

  it("does not repeat the platform.members allowance as a separate meter row", async () => {
    await renderWithProviders(
      <PlanEntitlement
        features={{
          maxUsers: 5,
          maxProjects: 0,
          features: {},
          meters: {
            "platform.members": { unit: "COUNT", limit: 5, period: "TOTAL" },
            "catalog.venues": { unit: "COUNT", limit: 50, period: "TOTAL" },
          },
        }}
      />,
    );

    expect(screen.queryByText("members")).not.toBeInTheDocument();
    expect(screen.getByText("venues")).toBeInTheDocument();
  });

  it("renders a BYTES meter as a Files row", async () => {
    await renderWithProviders(
      <PlanEntitlement
        features={{
          maxUsers: 5,
          maxProjects: 0,
          features: {},
          meters: {
            "platform.storage.bytes": { unit: "BYTES", limit: 10737418240, period: "MONTH" },
          },
        }}
      />,
    );

    expect(screen.getByText("Files")).toBeInTheDocument();
    expect(screen.getByText("10.00 GiB")).toBeInTheDocument();
  });
});
