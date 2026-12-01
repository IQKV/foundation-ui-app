import { Box, Progress, Text } from "@mantine/core";
import { Trans } from "@lingui/react/macro";
import classes from "./password-strength.module.css";

// ─── Types ────────────────────────────────────────────────────────────────────

interface PasswordStrengthProps {
  password: string;
}

interface Requirement {
  label: React.ReactNode;
  met: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getRequirements(password: string): Requirement[] {
  return [
    { label: <Trans>At least 8 characters</Trans>, met: password.length >= 8 },
    { label: <Trans>Uppercase letter</Trans>, met: /[A-Z]/.test(password) },
    { label: <Trans>Lowercase letter</Trans>, met: /[a-z]/.test(password) },
    { label: <Trans>Number</Trans>, met: /\d/.test(password) },
    { label: <Trans>Special character</Trans>, met: /[^a-zA-Z0-9]/.test(password) },
  ];
}

function getStrength(requirements: Requirement[]): number {
  const met = requirements.filter((r) => r.met).length;
  return Math.round((met / requirements.length) * 100);
}

function getColor(strength: number): string {
  if (strength < 40) return "red";
  if (strength < 70) return "yellow";
  if (strength < 100) return "blue";
  return "green";
}

function getLabel(strength: number): React.ReactNode {
  if (strength < 40) return <Trans>Weak</Trans>;
  if (strength < 70) return <Trans>Fair</Trans>;
  if (strength < 100) return <Trans>Good</Trans>;
  return <Trans>Strong</Trans>;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Password strength meter — shows a progress bar and per-requirement checklist.
 * Only renders when the password field has content.
 */
export function PasswordStrength({
  password,
  "data-testid": testId,
}: PasswordStrengthProps & { "data-testid"?: string }) {
  if (!password) return null;

  const requirements = getRequirements(password);
  const strength = getStrength(requirements);
  const color = getColor(strength);

  return (
    <Box mt={4} data-testid={testId}>
      {/* Strength bar */}
      <Box className={classes.barRow}>
        <Progress
          value={strength}
          color={color}
          size="xs"
          className={classes.progress}
          aria-label="Password strength"
          data-testid={testId ? `${testId}-progress` : undefined}
        />
        <Text size="xs" c={color} fw={500} className={classes.strengthLabel}>
          {getLabel(strength)}
        </Text>
      </Box>

      {/* Requirements checklist */}
      <Box className={classes.requirements}>
        {requirements.map((req, i) => (
          <Text
            key={i}
            size="xs"
            c={req.met ? "green.6" : "dimmed"}
            className={classes.requirement}
            data-testid={testId ? `${testId}-req-${i}` : undefined}
          >
            <span aria-hidden="true">{req.met ? "✓" : "○"}</span>
            {req.label}
          </Text>
        ))}
      </Box>
    </Box>
  );
}
