import { useState } from "react";
import { Group, Paper, Text, Stack } from "@mantine/core";
import { Trans } from "@lingui/react/macro";
import { SessionsPanel } from "./sessions-panel";
import { ChatWindow } from "./chat-window";
import classes from "./ai-chat-page.module.css";

export function AiChatPage() {
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  return (
    <Stack gap="md" data-testid="ai-chat-page">
      <Text fw={700} size="xl">
        <Trans>AI Chat</Trans>
      </Text>
      <Group align="flex-start" gap="md" className={classes.chatRow}>
        <SessionsPanel selectedSessionId={selectedSessionId} onSelect={setSelectedSessionId} />
        <Paper withBorder radius="lg" className={classes.chatPanel}>
          <ChatWindow
            sessionId={selectedSessionId}
            onSessionCreated={(id) => setSelectedSessionId(id)}
          />
        </Paper>
      </Group>
    </Stack>
  );
}
