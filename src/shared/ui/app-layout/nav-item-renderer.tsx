/**
 * nav-item-renderer.tsx
 *
 * Shared NavLink rendering logic used by both layout variants:
 *   - Sidebar variant  → AppNav
 *   - Top-nav variant  → AppSubNavBar
 *
 * Keeps active-state styling and test-selector derivation in one place.
 */

import { NavLink } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import type { NavItem } from "./nav-config";
import { isNavItemActive, navSlug } from "./nav-config";
import classes from "./nav-item-renderer.module.css";

export interface NavItemRendererProps {
  item: NavItem;
  currentPath: string;
  /** Icon size passed to the Tabler icon component. Defaults to 16. */
  iconSize?: number;
}

/**
 * Renders a single Mantine NavLink wired to TanStack Router.
 *
 * Styling uses CSS variables so both the dark sidebar and the light sub-nav bar
 * can apply the same component with their own variable values.
 */
export function NavItemRenderer({ item, currentPath, iconSize = 16 }: NavItemRendererProps) {
  const isActive = isNavItemActive(item, currentPath);
  const slug = navSlug(item.to);
  const IconComponent = item.icon;

  return (
    <NavLink
      key={item.to}
      label={item.label}
      leftSection={<IconComponent size={iconSize} />}
      active={isActive}
      component={Link}
      to={item.to}
      data-testid={`nav-item-${slug}`}
      classNames={{
        root: `${classes.root} ${isActive ? classes.rootActive : ""}`,
        label: `${classes.label} ${isActive ? classes.labelActive : ""}`,
        section: `${classes.section} ${isActive ? classes.sectionActive : ""}`,
      }}
    />
  );
}
