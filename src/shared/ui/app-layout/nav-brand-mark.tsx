/**
 * nav-brand-mark.tsx
 *
 * Pure presentational brand mark extracted from AppNavLogo so both
 * sidebar and top-nav variants can reuse it.
 *
 * Renders: logo icon + app name + tagline. Always white text, no background.
 * Caller provides the container background and layout.
 */

import { Group, Text, Box } from "@mantine/core";
import { IconShieldHalf } from "@tabler/icons-react";
import { appBrandName, appBrandTagline } from "@/app/config/runtime-env";
import type { CSSProperties } from "react";
import classes from "./nav-brand-mark.module.css";

export interface NavBrandMarkProps {
  style?: CSSProperties;
}

/**
 * Renders logo icon box + name + tagline.
 * Uses white text (caller owns the dark background).
 */
export function NavBrandMark({ style }: NavBrandMarkProps) {
  return (
    <Group gap={10} className={classes.root} style={style} wrap="nowrap">
      <Box className={classes.mark} data-testid="nav-logo-mark">
        <IconShieldHalf size={16} color="white" strokeWidth={1.8} />
      </Box>

      <Box className={classes.textStack}>
        <Text size="sm" fw={700} className={classes.name}>
          {appBrandName}
        </Text>
        <Text size="xs" className={classes.tagline}>
          {appBrandTagline}
        </Text>
      </Box>
    </Group>
  );
}
