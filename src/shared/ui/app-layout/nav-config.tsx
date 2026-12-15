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
import { LayoutDashboard, Users, CircleUserRound, FileText, Store } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  label: React.ReactNode;
  /** Icon component — callers size it themselves. */
  icon: ComponentType<{ size?: number }>;
  to: string;
  /**
   * Additional path prefixes that mark this item as active.
   * Use when the item is a logical "home" for a sub-layout whose routes
   * don't share the item's own `to` prefix (e.g. Settings covers /members
   * and /billing in addition to /settings/account).
   */
  activePathPrefixes?: string[];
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
    { label: <Trans>Dashboard</Trans>, icon: LayoutDashboard, to: "/" },
    // Venues: read-only tenant venue catalog — visible to all tenant members.
    { label: <Trans>Venues</Trans>, icon: Store, to: "/venues" },
  ];

  const accountItems: NavItem[] = [
    {
      label: <Trans>Settings</Trans>,
      icon: CircleUserRound,
      to: "/settings/account/general",
      // Active on any settings-layout page, not just the general tab.
      activePathPrefixes: [
        "/settings/account",
        "/settings/org/general",
        "/settings/org/members",
        "/billing",
      ],
    },
    // CMS Pages: visible only to users with TENANT_OWNER or ADMIN authority
    ...(canManagePages
      ? [{ label: <Trans>CMS Pages</Trans>, icon: FileText, to: "/cms-pages" }]
      : []),
    // Team: personal squad — visible only in personal workspace
    ...(isMultiTenantMode && isPersonalWorkspace
      ? [{ label: <Trans>Team</Trans>, icon: Users, to: "/settings/team" }]
      : []),
  ];

  const sections: NavSection[] = [
    {
      id: "workspace",
      label: <Trans>Workspace</Trans>,
      prefixes: ["/", "/venues"],
      items: workspaceItems,
    },
    {
      id: "account",
      label: <Trans>Operate</Trans>,
      prefixes: [
        "/settings/account",
        "/cms-pages",
        "/settings/team",
        "/settings/org/general",
        "/settings/org/members",
      ],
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
  if (item.activePathPrefixes?.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    return true;
  }
  return pathname === item.to || pathname.startsWith(item.to + "/");
}

/** Derives a stable slug from a route path, e.g. "/billing" → "billing". */
export function navSlug(to: string): string {
  return to.replace(/^\//, "").replace(/\//g, "-").replace(/^$/, "dashboard");
}
