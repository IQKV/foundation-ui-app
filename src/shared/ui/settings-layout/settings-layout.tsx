/**
 * SettingsLayout
 *
 * Sub-layout for settings-related pages. Renders inside AppLayout's content
 * column ΓÇö it does NOT replace AppLayout, it replaces the page's own container.
 *
 * Structure:
 *
 *   ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
 *   Γöé  Settings heading (title + subtitle)                Γöé
 *   Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
 *   Γöé  settings nav   Γöé  {children}                       Γöé
 *   Γöé  (220 px)       Γöé                                   Γöé
 *   ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ
 *
 * Wrapping a new page in settings:
 *   1. Import SettingsLayout from "@/shared/ui"
 *   2. Replace the page's outer <Container> with <SettingsLayout>
 *   3. Add the route to settings-nav-config.tsx if it needs a nav entry
 */

import { Box, Text, Title, Stack, NavLink } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useRouterState } from "@tanstack/react-router";
import { Trans } from "@lingui/react/macro";
import { useSession } from "@/processes/session";
import { isMultiTenantMode } from "@/app/config";
import {
  buildSettingsNavSections,
  isSettingsItemActive,
  settingsNavSlug,
  type SettingsNavItem,
} from "./settings-nav-config";
import classes from "./settings-layout.module.css";

interface SettingsLayoutProps {
  children: React.ReactNode;
}

// ΓöÇΓöÇΓöÇ Nav item ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

function SettingsNavItemRenderer({ item, currentPath }: { item: SettingsNavItem; currentPath: string }) {
  const isActive = isSettingsItemActive(item, currentPath);
  const IconComponent = item.icon;

  return (
    <NavLink
      label={item.label}
      leftSection={<IconComponent size={16} />}
      active={isActive}
      component={Link}
      to={item.to}
      data-testid={settingsNavSlug(item)}
      classNames={{
        root: `${classes.navItemRoot} ${isActive ? classes.navItemRootActive : ""}`,
        label: `${classes.navItemLabel} ${isActive ? classes.navItemLabelActive : ""}`,
        section: `${classes.navItemSection} ${isActive ? classes.navItemSectionActive : ""}`,
      }}
    />
  );
}

// ΓöÇΓöÇΓöÇ Layout ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇ

export function SettingsLayout({ children }: SettingsLayoutProps) {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { isTenantOwner } = useSession();

  const sections = buildSettingsNavSections({ isMultiTenantMode, isTenantOwner });

  return (
    <Box>
      {/* Page-level heading */}
      <Box className={classes.heading}>
        <Title order={1} size="h2" fw={700}>
          <Trans>Settings</Trans>
        </Title>
        <Text c="dimmed" size="sm" mt={2}>
          <Trans>Manage your profile and workspace.</Trans>
        </Text>
      </Box>

      {/* Two-column body */}
      <div className={classes.body}>
        {/* Left nav */}
        <Box component="nav" aria-label="Settings navigation" className={classes.nav}>
          {sections.map((section) => (
            <Stack key={section.id} gap={0}>
              <Text className={classes.sectionLabel}>{section.label}</Text>
              {section.items.map((item) => (
                <SettingsNavItemRenderer key={item.id} item={item} currentPath={currentPath} />
              ))}
            </Stack>
          ))}
        </Box>

        {/* Right content */}
        <Box className={classes.content}>{children}</Box>
      </div>
    </Box>
  );
}
