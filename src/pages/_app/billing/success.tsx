import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Container, Stack, Text, Paper, Button, Group, ThemeIcon, Title } from "@mantine/core";
import { IconCheck } from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import classes from "./success.module.css";

export const Route = createFileRoute("/_app/billing/success")({
  component: BillingSuccessPage,
});

function BillingSuccessPage() {
  const { t } = useLingui();
  const navigate = useNavigate();

  return (
    <Container size="md" py="xl">
      <PageTitle segments={[t`Payment Successful`]} />
      <Stack align="center" justify="center" py="xl">
        <Paper withBorder p="xl" radius="md" className={classes.card}>
          <Stack align="center" gap="lg">
            <ThemeIcon size={80} radius="xl" color="green" variant="light">
              <IconCheck size={40} />
            </ThemeIcon>

            <Stack gap="xs" align="center">
              <Title order={2}>
                <Trans>Payment Successful</Trans>
              </Title>
              <Text size="lg" c="dimmed" ta="center">
                <Trans>Thank you for your subscription. Your account has been upgraded.</Trans>
              </Text>
            </Stack>

            <Group mt="xl">
              <Button variant="filled" color="blue" onClick={() => navigate({ to: "/billing" })}>
                <Trans>Go to Billing</Trans>
              </Button>
              <Button variant="light" color="blue" onClick={() => navigate({ to: "/" })}>
                <Trans>Go to Home</Trans>
              </Button>
            </Group>
          </Stack>
        </Paper>
      </Stack>
    </Container>
  );
}
