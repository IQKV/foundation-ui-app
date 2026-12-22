/**
 * settings-nav-config.tsx
 *
 * Single source of truth for the Settings sub-layout navigation.
 *
 * Shape mirrors nav-config.ts so active-state detection, section rendering,
 * and future extension (sub-sections, badges) all follow the same pattern.
 *
 * Session flags gate items ΓÇö callers own the hook calls and pass flags in,
 * keeping this module free of React hooks and side-effects.
 */

import type { ComponentType } from "react";
import { Trans } from "@lingui/react/macro";
import { CircleUserRound, ShieldHalf, Users, CreditCard, Building2 } from "lucide-react";

// ΓöÇΓöÇΓöÇ Types ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

export interface SettingsNavItem {
  /** Stable machine key ΓÇö used for data-testid and active-item matching. */
  id: string;
  label: React.ReactNode;
  /** Icon component ΓÇö callers size it themselves. */
  icon: ComponentType<{ size?: number }>;
  /** Absolute route path, e.g. "/settings/account/general". */
  to: string;
}

export interface SettingsNavSection {
  /** Stable machine key ΓÇö used for section-heading test selectors. */
  id: string;
  label: React.ReactNode;
  items: SettingsNavItem[];
}

export interface SettingsNavFlags {
  isMultiTenantMode: boolean;
  isTenantOwner: boolean;
  isPersonalWorkspace: boolean;
}

// ΓöÇΓöÇΓöÇ Builder ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

/**
 * Returns all settings nav sections.
 *
 * Items that require specific roles or rollout modes are gated here so callers
 * never need conditional logic ΓÇö they render whatever this returns.
 */
export function buildSettingsNavSections(flags: SettingsNavFlags): SettingsNavSection[] {
  const { isMultiTenantMode, isTenantOwner, isPersonalWorkspace } = flags;
  const canManageBilling = isPersonalWorkspace || isTenantOwner;

  const accountItems: SettingsNavItem[] = [
    {
      id: "general",
      label: <Trans>Profile</Trans>,
      icon: CircleUserRound,
      to: "/settings/account/general",
    },
    {
      id: "security",
      label: <Trans>Security</Trans>,
      icon: ShieldHalf,
      to: "/settings/account/security",
    },
  ];

  const workspaceItems: SettingsNavItem[] = [
    // Organization / Members: only the tenant owner can manage org in multi-tenant
    ...(isMultiTenantMode && isTenantOwner
      ? [
          {
            id: "organization",
            label: <Trans>Organization</Trans>,
            icon: Building2,
            to: "/settings/org/general",
          } satisfies SettingsNavItem,
          {
            id: "members",
            label: <Trans>Members</Trans>,
            icon: Users,
            to: "/settings/org/members",
          } satisfies SettingsNavItem,
        ]
      : []),
    ...(canManageBilling
      ? [
          {
            id: "billing",
            label: <Trans>Billing</Trans>,
            icon: CreditCard,
            to: "/billing",
          } satisfies SettingsNavItem,
        ]
      : []),
  ];

  const sections: SettingsNavSection[] = [
    {
      id: "account",
      label: <Trans>Account</Trans>,
      items: accountItems,
    },
  ];

  // Workspace section only appears when it has at least one visible item
  if (workspaceItems.length > 0) {
    sections.push({
      id: "workspace",
      label: <Trans>Workspace</Trans>,
      items: workspaceItems,
    });
  }

  return sections;
}

// ΓöÇΓöÇΓöÇ Active-state helpers ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

/**
 * Returns true when a settings nav item's route matches the current pathname.
 *
 * Uses exact match for root-level paths and prefix match for nested ones so
 * "/settings/account/general/edit" (hypothetical future sub-page) stays active.
 */
export function isSettingsItemActive(item: SettingsNavItem, pathname: string): boolean {
  return pathname === item.to || pathname.startsWith(item.to + "/");
}

/** Derives the data-testid slug from a settings item, e.g. "general", "billing". */
export function settingsNavSlug(item: SettingsNavItem): string {
  return `settings-nav-${item.id}`;
}
