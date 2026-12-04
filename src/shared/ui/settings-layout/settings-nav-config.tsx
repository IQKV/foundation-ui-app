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
import {
  IconUserCircle,
  IconShieldHalf,
  IconBuilding,
  IconUsers,
  IconCreditCard,
} from "@tabler/icons-react";

// ΓöÇΓöÇΓöÇ Types ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

export interface SettingsNavItem {
  /** Stable machine key ΓÇö used for data-testid and active-item matching. */
  id: string;
  label: React.ReactNode;
  /** Tabler icon component ΓÇö callers size it themselves. */
  icon: ComponentType<{ size?: number }>;
  /** Absolute route path, e.g. "/account/settings/general". */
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
}

// ΓöÇΓöÇΓöÇ Builder ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

/**
 * Returns all settings nav sections.
 *
 * Items that require specific roles or rollout modes are gated here so callers
 * never need conditional logic ΓÇö they render whatever this returns.
 */
export function buildSettingsNavSections(flags: SettingsNavFlags): SettingsNavSection[] {
  const { isMultiTenantMode, isTenantOwner } = flags;

  const accountItems: SettingsNavItem[] = [
    {
      id: "general",
      label: <Trans>Profile</Trans>,
      icon: IconUserCircle,
      to: "/account/settings/general",
    },
    {
      id: "security",
      label: <Trans>Security</Trans>,
      icon: IconShieldHalf,
      to: "/account/settings/security",
    },
    // Organizations: only meaningful when multiple tenants exist
    ...(isMultiTenantMode
      ? [
          {
            id: "organization",
            label: <Trans>Organizations</Trans>,
            icon: IconBuilding,
            to: "/account/settings/organization",
          } satisfies SettingsNavItem,
        ]
      : []),
  ];

  const workspaceItems: SettingsNavItem[] = [
    // Members / Staff: only the tenant owner can manage staff in multi-tenant
    ...(isMultiTenantMode && isTenantOwner
      ? [
          {
            id: "members",
            label: <Trans>Members</Trans>,
            icon: IconUsers,
            to: "/members",
          } satisfies SettingsNavItem,
        ]
      : []),
    {
      id: "billing",
      label: <Trans>Billing</Trans>,
      icon: IconCreditCard,
      to: "/billing",
    },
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
 * "/account/settings/general/edit" (hypothetical future sub-page) stays active.
 */
export function isSettingsItemActive(item: SettingsNavItem, pathname: string): boolean {
  return pathname === item.to || pathname.startsWith(item.to + "/");
}

/** Derives the data-testid slug from a settings item, e.g. "general", "billing". */
export function settingsNavSlug(item: SettingsNavItem): string {
  return `settings-nav-${item.id}`;
}
