import {
  Modal,
  Title,
  Text,
  Button,
  List,
  ThemeIcon,
  Group,
  Stack,
  Grid,
  Stepper,
  TextInput,
  Alert,
} from "@mantine/core";
import { IconCheck, IconBulb, IconInfoCircle } from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import axios from "axios";
import { iamApi, authApi, billingApi } from "@/shared/api";
import { setTokens, getIsPersonalWorkspace, useSession } from "@/processes/session";
import { isSingleTenantMode } from "@/app/config";
import { onboardingWelcome } from "@/app/config/runtime-env";
import classes from "./onboarding-modal.module.css";

interface OnboardingModalProps {
  opened: boolean;
  onClose: () => void;
}

const STEP_COUNT = 4;
const DEFAULT_CURRENCY = "USD";

// ─── Multi-tenant steps ───────────────────────────────────────────────────────

function MultiTenantIntroStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Text size="lg">
        <Trans>Your enterprise-ready microservices foundation for scalable SaaS products.</Trans>
      </Text>
    </Stack>
  );
}

function MultiTenantHighlightsStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Title order={4}>
        <Trans>Platform Highlights</Trans>
      </Title>
      <List
        spacing="sm"
        size="sm"
        icon={
          <ThemeIcon color="violet" size={20} radius="xl">
            <IconCheck size={14} />
          </ThemeIcon>
        }
      >
        <List.Item>
          <Text>
            <Trans>Create, manage & invite teams to your workspace</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Set up subscriptions & billing instantly</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Send email verifications, password resets & invitations</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Track all activity with built-in audit trails</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Manage user roles, permissions & access</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>All the boring stuff is already done — focus on your idea!</Trans>
          </Text>
        </List.Item>
      </List>
    </Stack>
  );
}

function MultiTenantTipsStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Title order={4}>
        <Trans>Tips</Trans>
      </Title>
      <Text size="sm" c="dimmed">
        <Trans>• Focus on your product value — let the platform handle complexity.</Trans>
      </Text>
      <Text size="sm" c="dimmed">
        <Trans>• Invite your team — your first steps are just a click away!</Trans>
      </Text>
      <Text size="sm" c="dimmed">
        <Trans>• No technical background needed — our intuitive UI is designed for everyone.</Trans>
      </Text>
    </Stack>
  );
}

// ─── Single-tenant steps ──────────────────────────────────────────────────────

function SingleTenantIntroStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Text size="lg">
        <Trans>Welcome! Your account is ready — start using the app right away.</Trans>
      </Text>
    </Stack>
  );
}

function SingleTenantCapabilitiesStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Title order={4}>
        <Trans>What you can do</Trans>
      </Title>
      <List
        spacing="sm"
        size="sm"
        icon={
          <ThemeIcon color="blue" size={20} radius="xl">
            <IconCheck size={14} />
          </ThemeIcon>
        }
      >
        <List.Item>
          <Text>
            <Trans>Update your profile and preferences in account settings</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Manage your subscription and billing when you are ready</Trans>
          </Text>
        </List.Item>
        <List.Item>
          <Text>
            <Trans>Secure your account with a strong password and notifications</Trans>
          </Text>
        </List.Item>
      </List>
    </Stack>
  );
}

function SingleTenantTipsStep() {
  return (
    <Stack gap="lg" mt="lg">
      <Title order={4}>
        <Trans>Tips</Trans>
      </Title>
      <Text size="sm" c="dimmed">
        <Trans>• Everything is set up for you — no workspace or organization setup needed.</Trans>
      </Text>
      <Text size="sm" c="dimmed">
        <Trans>• Explore settings anytime to customize your experience.</Trans>
      </Text>
    </Stack>
  );
}

// ─── Shared billing step ──────────────────────────────────────────────────────

interface BillingStepProps {
  value: string;
  suggestedEmail: string;
  onChange: (value: string) => void;
}

function BillingStep({ value, suggestedEmail, onChange }: BillingStepProps) {
  const { t } = useLingui();

  return (
    <Stack gap="md" mt="lg">
      <Title order={4}>
        <Trans>Billing email</Trans>
      </Title>
      <TextInput
        aria-label={t`Billing email`}
        placeholder="email@company.com"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      <Alert
        color="yellow"
        variant="light"
        icon={<IconBulb size={16} />}
        title={<Trans>Tip</Trans>}
      >
        {suggestedEmail ? (
          <Trans>
            We pre-filled this with the email you just signed up with ({suggestedEmail}). Feel free
            to change it.
          </Trans>
        ) : (
          <Trans>Use the address you want invoices and receipts sent to.</Trans>
        )}
      </Alert>
      <Group gap="xs" wrap="nowrap" align="flex-start">
        <ThemeIcon color="gray" size={16} radius="xl" variant="light">
          <IconInfoCircle size={12} />
        </ThemeIcon>
        <Text size="xs" c="dimmed">
          <Trans>
            Optional — nothing is charged here. You can change or add this later under Billing
            settings.
          </Trans>
        </Text>
      </Group>
    </Stack>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────────────

export function OnboardingModal({ opened, onClose }: OnboardingModalProps) {
  const { t } = useLingui();
  const { tenantKey, payload, isPersonalWorkspace } = useSession();
  const [active, setActive] = useState(0);
  const [billingEmail, setBillingEmail] = useState("");

  // Pre-fill the billing email from the sign-in email without clobbering edits.
  useEffect(() => {
    if (opened && payload?.email) {
      setBillingEmail((prev) => (prev.trim() === "" ? payload.email! : prev));
    }
  }, [opened, payload?.email]);

  const personal = isPersonalWorkspace;

  // Best-effort save: create the settings, or update them if they already exist.
  // Never throws to the caller — billing is optional during onboarding.
  const saveBillingEmail = async (email: string): Promise<void> => {
    if (!personal && !tenantKey) return;

    const body = { billingEmail: email, currency: DEFAULT_CURRENCY };
    try {
      if (personal) {
        await billingApi.createUserBillingSettings(body);
      } else {
        await billingApi.createBillingSettings(tenantKey!, body);
      }
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        if (personal) {
          await billingApi.updateUserBillingSettings(body);
        } else {
          await billingApi.updateBillingSettings(tenantKey!, body);
        }
        return;
      }
      throw error;
    }
  };

  const completeOnboardingMutation = useMutation({
    mutationFn: async () => {
      const email = billingEmail.trim();
      if (email) {
        try {
          await saveBillingEmail(email);
        } catch {
          // Billing is optional — a failure here must never block onboarding.
        }
      }
      await iamApi.completeOnboarding();
      const fresh = await authApi.exchangeTenant(tenantKey!);
      setTokens(fresh.accessToken, fresh.refreshToken, fresh.tenantKey, getIsPersonalWorkspace());
    },
    onSuccess: () => {
      onClose();
    },
  });

  const handleGetStarted = () => {
    completeOnboardingMutation.mutate();
  };

  const isLastStep = active === STEP_COUNT - 1;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Title order={2} ta="center">
          {isSingleTenantMode ? <Trans>Welcome!</Trans> : <>{onboardingWelcome}</>}
        </Title>
      }
      size="75%"
      centered
      withCloseButton={false}
      padding="xl"
    >
      <Grid gap="xl">
        <Grid.Col span={{ base: 12, md: 4 }}>
          <img
            src="/teamwork-innovation.png"
            alt={t`Welcome illustration`}
            className={classes.illustration}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Stepper active={active} onStepClick={setActive} allowNextStepsSelect={false}>
            <Stepper.Step label={t`Welcome`}>
              {isSingleTenantMode ? <SingleTenantIntroStep /> : <MultiTenantIntroStep />}
            </Stepper.Step>
            <Stepper.Step label={isSingleTenantMode ? t`Capabilities` : t`Highlights`}>
              {isSingleTenantMode ? (
                <SingleTenantCapabilitiesStep />
              ) : (
                <MultiTenantHighlightsStep />
              )}
            </Stepper.Step>
            <Stepper.Step label={t`Billing`}>
              <BillingStep
                value={billingEmail}
                suggestedEmail={payload?.email ?? ""}
                onChange={setBillingEmail}
              />
            </Stepper.Step>
            <Stepper.Step label={t`Get started`}>
              {isSingleTenantMode ? <SingleTenantTipsStep /> : <MultiTenantTipsStep />}
            </Stepper.Step>
          </Stepper>

          <Group justify="space-between" mt="xl">
            <Button
              variant="default"
              onClick={() => setActive((step) => step - 1)}
              disabled={active === 0}
            >
              <Trans>Back</Trans>
            </Button>
            <Button
              size="lg"
              onClick={isLastStep ? handleGetStarted : () => setActive((step) => step + 1)}
              loading={completeOnboardingMutation.isPending}
            >
              {isLastStep ? <Trans>Get Started</Trans> : <Trans>Next</Trans>}
            </Button>
          </Group>
        </Grid.Col>
      </Grid>
    </Modal>
  );
}
