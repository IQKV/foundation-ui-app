/**
 * nav-config.ts
 *
 * Single source of truth for app navigation sections and items.
 * Consumed by both the sidebar variant (AppNav) and the top-nav variant
 * (AppTopNavBar / AppSubNavBar) so adding a route only needs one edit here.
 *
 * Navigation is split into three sections:
 *   - "workspace" — main app items, visibility gated by session flags
 *   - "account"   — settings and operations sub-items
 *   - "misc"      — addon-contributed links, rendered only when any are present
 *
 * The `id` field is a stable machine key used for active-section detection
 * and data-testid generation.
 */

import type { ComponentType } from "react";
import { Trans } from "@lingui/react/macro";
import {
  IconDashboard,
  IconUsers,
  IconCreditCard,
  IconUserCircle,
  IconFileText,
  IconBuildingStore,
} from "@tabler/icons-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  label: React.ReactNode;
  /** Tabler icon component — callers size it themselves. */
  icon: ComponentType<{ size?: number }>;
  to: string;
}

export interface NavSection {
  /** Stable machine key — used for active-section matching and test selectors. */
  id: string;
  label: React.ReactNode;
  /** Route prefixes that mark this section as "active". */
  prefixes: string[];
  items: NavItem[];
}

// ─── Session flags ────────────────────────────────────────────────────────────

export interface NavSessionFlags {
  isMultiTenantMode: boolean;
  isPersonalWorkspace: boolean;
  isTenantOwner: boolean;
  canManagePages: boolean;
}

// ─── Section builder ──────────────────────────────────────────────────────────

/**
 * Returns the full navigation section tree.
 *
 * Accepts session flags for conditional items, and addon items so this module
 * stays free of React hooks and side-effects — callers own the hook calls.
 *
 * @param flags       Session-derived feature flags that gate conditional items
 * @param addonItems  Addon-contributed NavItems, rendered in the Misc section
 */
export function buildNavSections(flags: NavSessionFlags, addonItems: NavItem[] = []): NavSection[] {
  const { isMultiTenantMode, isPersonalWorkspace, isTenantOwner, canManagePages } = flags;

  const workspaceItems: NavItem[] = [
    { label: <Trans>Dashboard</Trans>, icon: IconDashboard, to: "/" },
    // Venues: read-only tenant venue catalog — visible to all tenant members.
    { label: <Trans>Venues</Trans>, icon: IconBuildingStore, to: "/venues" },
    { label: <Trans>Billing</Trans>, icon: IconCreditCard, to: "/billing" },
  ];

  const accountItems: NavItem[] = [
    { label: <Trans>Settings</Trans>, icon: IconUserCircle, to: "/account/settings/general" },
    // CMS Pages: visible only to users with TENANT_OWNER or ADMIN authority
    ...(canManagePages
      ? [{ label: <Trans>CMS Pages</Trans>, icon: IconFileText, to: "/cms-pages" }]
      : []),
    // Team: personal squad — visible only in personal workspace
    ...(isMultiTenantMode && isPersonalWorkspace
      ? [{ label: <Trans>Team</Trans>, icon: IconUsers, to: "/team" }]
      : []),
    // Staff: org members — visible only when multi-tenant AND tenant owner, not personal workspace
    ...(isMultiTenantMode && isTenantOwner && !isPersonalWorkspace
      ? [{ label: <Trans>Staff</Trans>, icon: IconUsers, to: "/members" }]
      : []),
  ];

  const sections: NavSection[] = [
    {
      id: "workspace",
      label: <Trans>Workspace</Trans>,
      prefixes: ["/", "/venues", "/billing"],
      items: workspaceItems,
    },
    {
      id: "account",
      label: <Trans>Operate</Trans>,
      prefixes: ["/account/settings", "/cms-pages", "/team", "/members"],
      items: accountItems,
    },
  ];

  // Addon links (e.g. AI Chat) render as their own section, only when present.
  if (addonItems.length > 0) {
    sections.push({
      id: "misc",
      label: <Trans>Misc</Trans>,
      prefixes: ["/addons"],
      items: addonItems,
    });
  }

  return sections;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns the ID of the section whose prefixes match the current pathname, or undefined. */
export function getActiveSection(sections: NavSection[], pathname: string): string | undefined {
  const section = sections.find((section) =>
    section.prefixes.some((prefix) =>
      // root "/" must be an exact match; all others are prefix matches
      prefix === "/" ? pathname === "/" : pathname.startsWith(prefix),
    ),
  );
  return section?.id;
}

/** Returns true when a nav item's route is the active one. */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (item.to === "/") return pathname === "/";
  return pathname === item.to || pathname.startsWith(item.to + "/");
}

/** Derives a stable slug from a route path, e.g. "/billing" → "billing". */
export function navSlug(to: string): string {
  return to.replace(/^\//, "").replace(/\//g, "-").replace(/^$/, "dashboard");
}
