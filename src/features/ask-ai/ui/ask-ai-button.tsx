import { Button } from "@mantine/core";
import { IconSparkles } from "@tabler/icons-react";
import { Trans } from "@lingui/react/macro";
import { useAskAiPanelStore } from "../model/ask-ai-panel.store";
import classes from "./ask-ai-button.module.css";

/**
 * Topbar button that opens the Ask AI drawer.
 * Deep orange accent to visually separate it from the blue primary actions.
 */
export function AskAiButton() {
  const open = useAskAiPanelStore((s) => s.open);

  return (
    <Button
      variant="filled"
      size="sm"
      leftSection={<IconSparkles size={15} />}
      onClick={open}
      data-testid="ask-ai-button"
      className={classes.root}
    >
      <Trans>Ask AI</Trans>
    </Button>
  );
}
