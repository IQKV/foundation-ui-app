import type { ReactNode } from "react";
import { Box, Flex, Group, Stack, Text, Title, useMantineColorScheme } from "@mantine/core";
import { IconShieldHalf } from "@tabler/icons-react";
import { APP_TITLE } from "@/shared/lib/page-title";
import { ColorSchemeToggle } from "@/shared/ui/color-scheme-toggle/color-scheme-toggle";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher/locale-switcher";
import {
  authSectionLabel,
  authBadges,
  authHeadline1,
  authHeadline2,
  authTagline,
  footerCopyright,
  supportEmail,
  supportUrl,
  privacyUrl,
  termsUrl,
} from "@/app/config/runtime-env";
import classes from "./auth-layout.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthLayoutProps {
  /** Form panel content — rendered on the left (full width on mobile). */
  children: ReactNode;
  /**
   * Main headline rendered in the brand panel.
   * Pass a ReactNode so callers can include line breaks and gradient spans.
   * Defaults to the sign-in copy.
   */
  headline?: ReactNode;
  /**
   * Supporting tagline rendered below the headline.
   * Defaults to the sign-in copy.
   */
  tagline?: ReactNode;
}

// ─── Brand panel (right, desktop only) ───────────────────────────────────────

interface BrandPanelProps {
  headline: ReactNode;
  tagline: ReactNode;
}

function BrandPanel({ headline, tagline }: BrandPanelProps) {
  return (
    <Box visibleFrom="md" className={classes.brandPanel}>
      {/* Decorative background circles */}
      <Box className={classes.decorations}>
        <Box className={classes.circleTopRight} />
        <Box className={classes.circleBottomLeft} />
        <Box className={classes.circleBottomRight} />
      </Box>

      {/* Logo mark */}
      <Box className={classes.relative}>
        <Flex align="center" gap={10}>
          <Box className={classes.logoMark}>
            <IconShieldHalf size={20} color="#93c5fd" />
          </Box>
          <Text fw={700} size="lg" c="white" className={classes.logoTitle}>
            {APP_TITLE}
          </Text>
        </Flex>
      </Box>

      {/* Central headline + tagline */}
      <Box className={classes.relative}>
        <Title order={1} c="white" className={classes.headline}>
          {headline}
        </Title>
        <Text c="rgba(255,255,255,0.55)" size="md" maw={420} className={classes.tagline}>
          {tagline}
        </Text>
      </Box>

      {/* Trust badges */}
      <Box className={classes.badges}>
        {authSectionLabel && (
          <Text c="rgba(255,255,255,0.35)" size="xs" className={classes.sectionLabel}>
            {authSectionLabel}
          </Text>
        )}
        {authBadges.length > 0 && (
          <Flex gap="xl" wrap="wrap">
            {authBadges.map((badge) => (
              <Text key={badge} c="rgba(255,255,255,0.5)" size="sm" fw={500}>
                ✦ {badge}
              </Text>
            ))}
          </Flex>
        )}
      </Box>

      {/* Footer — copyright + legal/support links */}
      <Box className={classes.footer}>
        <Text c="rgba(255,255,255,0.30)" size="xs" mb={12}>
          {footerCopyright}
        </Text>
        <Flex gap="lg" wrap="wrap">
          {privacyUrl && (
            <Text component="a" href={privacyUrl} size="xs" className={classes.footerLink}>
              Privacy
            </Text>
          )}
          {termsUrl && (
            <Text component="a" href={termsUrl} size="xs" className={classes.footerLink}>
              Terms
            </Text>
          )}
          {supportUrl && (
            <Text component="a" href={supportUrl} size="xs" className={classes.footerLink}>
              Support
            </Text>
          )}
          {supportEmail && !supportUrl && (
            <Text
              component="a"
              href={`mailto:${supportEmail}`}
              size="xs"
              className={classes.footerLink}
            >
              {supportEmail}
            </Text>
          )}
        </Flex>
      </Box>
    </Box>
  );
}

// ─── Form panel (left) ────────────────────────────────────────────────────────

function FormPanel({ children }: { children: ReactNode }) {
  const { colorScheme } = useMantineColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Flex className={classes.formPanel}>
      {/* Top-right utility bar — language + color scheme */}
      <Group gap={4} className={classes.utilityBar}>
        <LocaleSwitcher />
        <ColorSchemeToggle />
      </Group>

      <Box w="100%" maw={380}>
        {/* Mobile-only logo */}
        <Flex align="center" gap={10} hiddenFrom="md" mb="xl">
          <Box className={classes.mobileLogoMark}>
            <IconShieldHalf size={18} color={isDark ? "#93c5fd" : "var(--mantine-color-blue-6)"} />
          </Box>
          <Text fw={700} size="md" c={isDark ? "white" : "dark.8"}>
            {APP_TITLE}
          </Text>
        </Flex>

        <Stack gap="xl">{children}</Stack>
      </Box>
    </Flex>
  );
}

// ─── Default brand copy ───────────────────────────────────────────────────────

function DefaultHeadline() {
  return (
    <>
      {authHeadline1}
      <br />
      <Text component="span" inherit className={classes.gradientText}>
        {authHeadline2}
      </Text>
    </>
  );
}

function DefaultTagline() {
  return <>{authTagline}</>;
}

// ─── Layout ───────────────────────────────────────────────────────────────────

/**
 * Two-column auth layout: form on the left, branded panel on the right.
 * The brand panel is hidden on mobile — the form takes full width.
 *
 * Usage:
 * ```tsx
 * <AuthLayout>
 *   <MyFormContent />
 * </AuthLayout>
 *
 * // With custom brand copy:
 * <AuthLayout
 *   headline={<Trans>Reset your<br/>password.</Trans>}
 *   tagline={<Trans>We'll send you a secure link.</Trans>}
 * >
 *   <ForgotPasswordForm />
 * </AuthLayout>
 * ```
 */
export function AuthLayout({ children, headline, tagline }: AuthLayoutProps) {
  return (
    <Box data-testid="auth-layout" className={classes.root}>
      <FormPanel>{children}</FormPanel>
      <BrandPanel
        headline={headline ?? <DefaultHeadline />}
        tagline={tagline ?? <DefaultTagline />}
      />
    </Box>
  );
}
