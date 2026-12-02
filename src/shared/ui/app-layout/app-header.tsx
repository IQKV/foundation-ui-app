import { Group, Burger, Avatar, Menu, Text, UnstyledButton, Stack } from "@mantine/core";
import { IconLogout, IconUser, IconBuilding, IconChevronDown } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { Trans, useLingui } from "@lingui/react/macro";
import { useSignOut } from "@/features/sign-out";
import { NotificationBell } from "@/features/notification-bell";
import { AskAiButton } from "@/features/ask-ai";
import { useSessionStore } from "@/processes/session";
import { decodeJwt } from "@/shared/lib/jwt";
import { isMultiTenantMode } from "@/app/config";
import { ColorSchemeToggle } from "@/shared/ui/color-scheme-toggle/color-scheme-toggle";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher/locale-switcher";
import { useQuery } from "@tanstack/react-query";
import { iamApi } from "@/shared/api";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./app-header.module.css";

interface AppHeaderProps {
  opened: boolean;
  onToggle: () => void;
}

function AppHeaderUserMenu() {
  const { t } = useLingui();
  const { isLoading, signOut } = useSignOut();
  const navigate = useNavigate();
  const accessToken = useSessionStore((s) => s.accessToken);
  const payload = accessToken ? decodeJwt(accessToken) : null;

  const { data: profile } = useQuery({
    queryKey: ["me"],
    queryFn: () => iamApi.getMe(),
    enabled: !!accessToken,
  });

  const userInitials = payload
    ? `${payload.first_name.charAt(0)}${payload.last_name.charAt(0)}`.toUpperCase()
    : "?";

  const displayName = payload ? `${payload.first_name} ${payload.last_name}` : "";

  // Format the primary authority as a human-readable role label
  const roleLabel = payload?.authorities[0]
    ? payload.authorities[0]
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  return (
    <Menu shadow="md" width={200} position="bottom-end">
      <Menu.Target>
        <UnstyledButton
          className={classes.userMenuButton}
          data-testid="header-user-menu-button"
          aria-label={displayName ? displayName : t`User menu`}
        >
          <Group gap={8} wrap="nowrap">
            <Avatar src={profile?.avatarUrl} size={32} radius="xl" color="blue" variant="filled">
              {userInitials}
            </Avatar>
            {displayName && (
              <Stack gap={0} visibleFrom="sm">
                <Text size="sm" fw={600} lh={1.3} className={classes.userMenuName}>
                  {displayName}
                </Text>
                {roleLabel && (
                  <Text size="xs" lh={1.3} className={classes.userMenuRole}>
                    {roleLabel}
                  </Text>
                )}
              </Stack>
            )}
            <IconChevronDown size={14} className={classes.userMenuChevron} />
          </Group>
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown data-testid={TestSelectors.HEADER_USER_MENU}>
        {displayName && (
          <>
            <Menu.Label>{displayName}</Menu.Label>
            <Menu.Divider />
          </>
        )}
        <Menu.Item
          leftSection={<IconUser size={14} />}
          onClick={() => void navigate({ to: "/account/settings/general" })}
          data-testid={TestSelectors.HEADER_USER_MENU_PROFILE_BUTTON}
        >
          <Trans>My Account</Trans>
        </Menu.Item>
        {isMultiTenantMode && (
          <Menu.Item
            leftSection={<IconBuilding size={14} />}
            onClick={() => void navigate({ to: "/account/settings/organization" })}
            data-testid={TestSelectors.HEADER_USER_MENU_ORGANIZATIONS_BUTTON}
          >
            <Trans>Organizations</Trans>
          </Menu.Item>
        )}
        <Menu.Divider />
        <Menu.Item
          color="red"
          leftSection={<IconLogout size={14} />}
          disabled={isLoading}
          onClick={() => void signOut()}
          data-testid="button--sign-out"
        >
          <Trans>Sign out</Trans>
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

/**
 * Top toolbar — right column only.
 *
 * The brand/logo has moved into AppNavLogo (inside the dark sidebar) so the
 * sidebar reads as one unified column. This header owns only the right-side
 * utility controls and, on mobile, the hamburger toggle.
 */
export function AppHeader({ opened, onToggle }: AppHeaderProps) {
  return (
    <Group h="100%" px="md" justify="space-between" gap={0} data-testid="app-header">
      {/* Mobile-only hamburger */}
      <Burger
        opened={opened}
        onClick={onToggle}
        hiddenFrom="sm"
        size="sm"
        data-testid="header-mobile-menu-toggle"
        aria-label="Toggle navigation"
      />

      {/* Right-side utility strip */}
      <Group gap="xs" ml="auto">
        <AskAiButton />
        <LocaleSwitcher />
        <ColorSchemeToggle />
        <NotificationBell />
        <AppHeaderUserMenu />
      </Group>
    </Group>
  );
}

export { AppHeaderUserMenu };
