import { useEffect } from "react";
import { Group, Text, UnstyledButton, Box, Kbd } from "@mantine/core";
import { IconSearch, IconSparkles } from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { motion, AnimatePresence } from "framer-motion";
import { useAskAiPanelStore } from "@/features/ask-ai/model/ask-ai-panel.store";
import { useCommandBarStore } from "../model/command-bar.store";
import { SpotlightModal } from "./spotlight-modal";
import classes from "./command-bar.module.css";

export function CommandBar() {
  const { t } = useLingui();
  const { isVisible, openSpotlight } = useCommandBarStore();
  const { isOpen: aiIsOpen, open: openAi, close: closeAi } = useAskAiPanelStore();

  function toggleAi() {
    aiIsOpen ? closeAi() : openAi();
  }

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        openSpotlight();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openSpotlight]);

  return (
    <>
      <AnimatePresence>
        {isVisible && (
          <motion.div
            key="command-bar"
            data-testid="command-bar"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className={classes.bar}
          >
            <Group gap={0} className={classes.group}>
              {/* ── Search zone ──────────────────────────────────────────── */}
              <motion.div whileTap={{ scale: 0.97 }}>
                <UnstyledButton
                  onClick={openSpotlight}
                  aria-label={t`Open spotlight search`}
                  data-testid="command-bar-search"
                  className={classes.searchZone}
                >
                  <IconSearch size={14} color="var(--mantine-color-gray-5)" />
                  <Text size="sm" c="dimmed" className={classes.nowrap}>
                    <Trans>Go…</Trans>
                  </Text>
                  <Group gap={4} ml={8}>
                    <Kbd size="xs" className={classes.kbd}>
                      Ctrl
                    </Kbd>
                    <Kbd size="xs" className={classes.kbd}>
                      K
                    </Kbd>
                  </Group>
                </UnstyledButton>
              </motion.div>

              {/* ── Ask AI zone ──────────────────────────────────────────── */}
              <motion.div whileTap={{ scale: 0.97 }}>
                <UnstyledButton
                  onClick={toggleAi}
                  aria-label={t`Open AI assistant`}
                  aria-pressed={aiIsOpen}
                  data-testid="command-bar-ask-ai"
                  className={`${classes.askAiZone} ${aiIsOpen ? classes.askAiZoneActive : ""}`}
                >
                  <IconSparkles size={14} className={classes.aiIcon} />
                  <Text size="sm" fw={500} className={classes.aiLabel}>
                    <Trans>Ask AI</Trans>
                  </Text>
                </UnstyledButton>
              </motion.div>
            </Group>
          </motion.div>
        )}
      </AnimatePresence>

      <SpotlightModal />
    </>
  );
}
