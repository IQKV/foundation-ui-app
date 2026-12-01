/**
 * app-top-nav-bar.tsx
 *
 * Level-1 horizontal bar (52px) for top-nav variant.
 *
 * Shows:
 *  - Logo/brand mark (left)
 *  - Section tabs (center) — click navigates to first item in that section
 *  - Utility strip (right) — tenant switcher, New Org button, locale, theme, notifications, user menu
 *  - Mobile drawer with full nav
 */

import { Group, Button, Box, Drawer, UnstyledButton, Burger } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Trans } from "@lingui/react/macro";
import { ColorSchemeToggle } from "@/shared/ui/color-scheme-toggle/color-scheme-toggle";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher/locale-switcher";
import { NotificationBell } from "@/features/notification-bell";
import { TenantSwitcher } from "@/features/tenant-switcher";
import { AskAiButton } from "@/features/ask-ai";
import { useSession } from "@/processes/session";
import { isMultiTenantMode } from "@/app/config";
import { navigationExtension } from "@/app/addons";
import { AppHeaderUserMenu } from "./app-header";
import { NavBrandMark } from "./nav-brand-mark";
import { buildNavSections, getActiveSection } from "./nav-config";
import { NavItemRenderer } from "./nav-item-renderer";
import { useState } from "react";
import classes from "./app-top-nav-bar.module.css";

interface SectionTabProps {
  label: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

function SectionTab({ label, isActive, onClick }: SectionTabProps) {
  return (
    <UnstyledButton
      onClick={onClick}
      className={`${classes.tab} ${isActive ? classes.tabActive : ""}`}
      data-testid={`section-tab-${String(label).toLowerCase().replace(/\s+/g, "-")}`}
    >
      {label}
    </UnstyledButton>
  );
}

export function AppTopNavBar() {
  const navigate = useNavigate();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;
  const { isTenantOwner, payload } = useSession();
  const authorities = payload?.authorities ?? [];
  const canManagePages = authorities.includes("TENANT_OWNER") || authorities.includes("ADMIN");
  const [drawerOpened, setDrawerOpened] = useState(false);

  const addonItems = navigationExtension.getNavItems("workspace");

  const sections = buildNavSections(
    {
      isMultiTenantMode,
      isTenantOwner,
      canManagePages,
    },
    addonItems,
  );

  const activeSectionId = getActiveSection(sections, currentPath);

  const handleSectionClick = (sectionId: string) => {
    const section = sections.find((s) => s.id === sectionId);
    if (section && section.items.length > 0) {
      void navigate({ to: section.items[0].to });
    }
  };

  return (
    <>
      <Box className={classes.root} data-testid="app-top-nav-bar">
        {/* Mobile burger */}
        <Burger
          opened={drawerOpened}
          onClick={() => setDrawerOpened((o) => !o)}
          hiddenFrom="sm"
          size="sm"
          color="rgba(255,255,255,0.75)"
          data-testid="topbar-mobile-menu-toggle"
        />

        {/* Brand mark — always visible on desktop */}
        <Box visibleFrom="sm" className={classes.brand}>
          <Link to="/" className={classes.brandLink}>
            <NavBrandMark />
          </Link>
        </Box>

        {/* Section tabs — desktop only */}
        <Group gap={0} visibleFrom="sm" className={classes.tabs}>
          {sections.map((section) => (
            <SectionTab
              key={section.id}
              label={section.label}
              isActive={activeSectionId === section.id}
              onClick={() => handleSectionClick(section.id)}
            />
          ))}
        </Group>

        {/* Right utility strip — force light-on-dark icon colours since the
            topbar background is always dark regardless of the colour scheme.
            Mantine's ActionIcon subtle/gray resolves to dark colours in light
            mode, becoming invisible against the dark bar.  We override the
            relevant Mantine CSS vars at this container level so every
            ActionIcon inside inherits white-tinted colours without touching
            the shared components. */}
        <Group gap="xs" ml="auto" className={classes.utilityStrip}>
          {isMultiTenantMode && <TenantSwitcher />}
          <AskAiButton />
          {isMultiTenantMode && (
            <Button
              variant="filled"
              size="sm"
              leftSection={<IconPlus size={14} />}
              onClick={() => void navigate({ to: "/create-organization" })}
            >
              <Trans>New Organization</Trans>
            </Button>
          )}
          <LocaleSwitcher />
          <ColorSchemeToggle />
          <NotificationBell />
          <AppHeaderUserMenu />
        </Group>
      </Box>

      {/* Mobile drawer with full nav */}
      <Drawer
        opened={drawerOpened}
        onClose={() => setDrawerOpened(false)}
        size="280px"
        title={<NavBrandMark />}
        classNames={{ header: classes.drawerHeader, body: classes.drawerBody }}
      >
        <Box py="sm">
          {sections.map((section, idx) => (
            <Box key={section.id}>
              {idx > 0 && <Box mx={10} my={6} className={classes.drawerDivider} />}
              <Box px={14} pt={12} pb={4} className={classes.drawerSectionLabel}>
                {section.label}
              </Box>
              {section.items.map((item) => (
                <NavItemRenderer key={item.to} item={item} currentPath={currentPath} />
              ))}
            </Box>
          ))}
        </Box>
      </Drawer>
    </>
  );
}
