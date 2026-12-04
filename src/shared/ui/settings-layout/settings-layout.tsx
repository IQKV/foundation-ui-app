/**
 * SettingsLayout
 *
 * Sub-layout for settings-related pages. Renders inside AppLayout's content
 * column ╬ô├ç├╢ it does NOT replace AppLayout, it replaces the page's own container.
 *
 * Structure:
 *
 *   ╬ô├╢├«╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢┬╝╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ë
 *   ╬ô├╢├⌐  Settings       ╬ô├╢├⌐                                   ╬ô├╢├⌐
 *   ╬ô├╢├⌐  heading        ╬ô├╢├⌐  {children}                       ╬ô├╢├⌐
 *   ╬ô├╢├⌐  ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç  ╬ô├╢├⌐  (shell-bg content area)          ╬ô├╢├⌐
 *   ╬ô├╢├⌐  nav sections   ╬ô├╢├⌐                                   ╬ô├╢├⌐
 *   ╬ô├╢├╢╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢Γöñ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├┐
 *
 * Wrapping a new page in settings:
 *   1. Import SettingsLayout from "@/shared/ui"
 *   2. Replace the page's outer <Container> with <SettingsLayout>
 *   3. Add the route to settings-nav-config.tsx if it needs a nav entry
 */

import { Box, Text, Title, Stack, NavLink } from "@mantine/core";
import { Link, useRouterState } from "@tanstack/react-router";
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

// ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç Nav item ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç

function SettingsNavItemRenderer({
  item,
  currentPath,
}: {
  item: SettingsNavItem;
  currentPath: string;
}) {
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
        root: classes.navItemRoot,
        label: `${classes.navItemLabel} ${isActive ? classes.navItemLabelActive : ""}`,
        section: `${classes.navItemSection} ${isActive ? classes.navItemSectionActive : ""}`,
      }}
    />
  );
}

// ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç Layout ╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç╬ô├╢├ç

export function SettingsLayout({ children }: SettingsLayoutProps) {
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { isTenantOwner } = useSession();

  const sections = buildSettingsNavSections({ isMultiTenantMode, isTenantOwner });

  return (
    <div className={classes.root}>
      {/* Left nav ╬ô├ç├╢ heading + sections */}
      <Box component="nav" aria-label="Settings navigation" className={classes.nav}>
        <Box className={classes.heading}>
          <Title order={1} size="h2" fw={700}>
            <Trans>Settings</Trans>
          </Title>
          <Text c="dimmed" size="sm" mt={4} style={{ whiteSpace: "nowrap" }}>
            <Trans>Manage your profile and workspace.</Trans>
          </Text>
        </Box>

        {sections.map((section) => (
          <Stack key={section.id} gap={0}>
            <Text
              size="xs"
              fw={600}
              tt="uppercase"
              lts="0.1em"
              c="dimmed"
              opacity={0.55}
              px={16}
              pt={24}
              pb={6}
              style={{ fontSize: "0.57rem" }}
            >
              {section.label}
            </Text>
            {section.items.map((item) => (
              <SettingsNavItemRenderer key={item.id} item={item} currentPath={currentPath} />
            ))}
          </Stack>
        ))}
      </Box>

      {/* Right content */}
      <Box className={classes.content}>{children}</Box>
    </div>
  );
}
