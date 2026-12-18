import { useRef, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Drawer,
  Stack,
  Group,
  Text,
  Box,
  Textarea,
  ActionIcon,
  UnstyledButton,
  ScrollArea,
  Alert,
  ThemeIcon,
  Paper,
} from "@mantine/core";
import { Sparkles, ArrowUp, CircleAlert, ArrowLeft, Bot } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { motion, AnimatePresence } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { useMessages, useSendMessage, useChatInputHistory } from "@/addons/platform-ai-chat/model";
import type { ChatMessage } from "@/addons/platform-ai-chat/api/ai-chat-api";
import type { VenueChatMessage } from "@/shared/api";
import { useAskAiPanelStore } from "../model/ask-ai-panel.store";
import type { AiContextAction } from "../model/ask-ai-panel.store";
import { useSendCatalogMessage, useCatalogChatMessages } from "../model/use-catalog-chat";
import { CitationChips } from "./citation-chips";
import classes from "./ask-ai-drawer.module.css";

const MAX_INPUT_CHARS = 4000;

const bubbleVariants = {
  hidden: { opacity: 0, y: 6, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 320, damping: 28 },
  },
};

// ─── Markdown renderer ────────────────────────────────────────────────────────

function MdContent({ content }: { content: string }) {
  return (
    <div className={classes.markdown}>
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className={classes.mdP}>{children}</p>,
          code: ({ children, className }) =>
            className?.includes("language-") ? (
              <pre className={classes.mdPre}>
                <code>{children}</code>
              </pre>
            ) : (
              <code className={classes.mdCode}>{children}</code>
            ),
          strong: ({ children }) => <strong className={classes.mdStrong}>{children}</strong>,
          ul: ({ children }) => <ul className={classes.mdList}>{children}</ul>,
          ol: ({ children }) => <ol className={classes.mdList}>{children}</ol>,
          li: ({ children }) => <li>{children}</li>,
          h1: ({ children }) => <p className={classes.mdH}>{children}</p>,
          h2: ({ children }) => <p className={classes.mdH}>{children}</p>,
          h3: ({ children }) => <p className={classes.mdH}>{children}</p>,
          blockquote: ({ children }) => (
            <blockquote className={classes.mdBlockquote}>{children}</blockquote>
          ),
          hr: () => <hr className={classes.mdHr} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

// ─── Message bubbles ──────────────────────────────────────────────────────────

function GenericMessageBubble({ message }: { message: ChatMessage }) {
  const timeStr = new Date(message.createdAt).toLocaleTimeString();

  if (message.role === "SYSTEM") {
    return (
      <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
        <Text size="xs" c="dimmed" ta="center" py="xs">
          {message.content}
        </Text>
      </motion.div>
    );
  }

  if (message.role === "USER") {
    return (
      <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
        <Group justify="flex-end">
          <Paper bg="blue.6" c="white" p="sm" radius="md" maw="80%" className={classes.userBubble}>
            <Text size="sm" className={classes.userText}>
              {message.content}
            </Text>
            <Text size="xs" c="white" opacity={0.7} ta="right" mt={4}>
              {timeStr}
            </Text>
          </Paper>
        </Group>
      </motion.div>
    );
  }

  return (
    <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
      <Group justify="flex-start" align="flex-start">
        <Paper
          bg="var(--mantine-color-default-hover)"
          p={6}
          radius="xl"
          className={classes.assistantAvatar}
        >
          <Bot size={14} />
        </Paper>
        <Paper
          bg="var(--mantine-color-default-hover)"
          p="sm"
          radius="md"
          maw="80%"
          className={classes.assistantBubble}
        >
          <MdContent content={message.content} />
          <Text size="xs" c="dimmed" mt={4}>
            {timeStr}
          </Text>
        </Paper>
      </Group>
    </motion.div>
  );
}

function CatalogMessageBubble({ message }: { message: VenueChatMessage }) {
  const timeStr = new Date(message.createdAt).toLocaleTimeString();

  if (message.role === "USER") {
    return (
      <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
        <Group justify="flex-end">
          <Paper bg="blue.6" c="white" p="sm" radius="md" maw="80%" className={classes.userBubble}>
            <Text size="sm" className={classes.userText}>
              {message.content}
            </Text>
            <Text size="xs" c="white" opacity={0.7} ta="right" mt={4}>
              {timeStr}
            </Text>
          </Paper>
        </Group>
      </motion.div>
    );
  }

  return (
    <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
      <Group justify="flex-start" align="flex-start">
        <Paper
          bg="var(--mantine-color-default-hover)"
          p={6}
          radius="xl"
          className={classes.assistantAvatar}
        >
          <Bot size={14} />
        </Paper>
        <Paper
          bg="var(--mantine-color-default-hover)"
          p="sm"
          radius="md"
          maw="80%"
          className={classes.assistantBubble}
        >
          <MdContent content={message.content} />
          <Text size="xs" c="dimmed" mt={4}>
            {timeStr}
          </Text>
        </Paper>
      </Group>
    </motion.div>
  );
}

// ─── Suggestion card ──────────────────────────────────────────────────────────

interface SuggestionCardProps {
  action: AiContextAction;
  index: number;
  onSelect: (message: string) => void;
}

function SuggestionCard({ action, index, onSelect }: SuggestionCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: "spring", stiffness: 340, damping: 28 }}
    >
      <UnstyledButton
        onClick={() => onSelect(action.message)}
        data-testid="ai-suggestion-card"
        className={classes.suggestionCard}
      >
        <Text size="sm" fw={500} className={classes.suggestionLabel}>
          {action.label}
        </Text>
        {action.subtitle && (
          <Text size="xs" c="dimmed" mt={2}>
            {action.subtitle}
          </Text>
        )}
      </UnstyledButton>
    </motion.div>
  );
}

// ─── Suggestions section ──────────────────────────────────────────────────────

interface SuggestionsSectionProps {
  actions: AiContextAction[];
  onSelect: (message: string) => void;
}

function SuggestionsSection({ actions, onSelect }: SuggestionsSectionProps) {
  if (actions.length === 0) return null;

  return (
    <Box px="md" pb="sm">
      <Text size="xs" fw={600} c="dimmed" tt="uppercase" className={classes.sectionLabel} mb="xs">
        <Trans>Suggested</Trans>
      </Text>
      <Stack gap="xs">
        {actions.map((action, i) => (
          <SuggestionCard key={action.label} action={action} index={i} onSelect={onSelect} />
        ))}
      </Stack>
    </Box>
  );
}

// ─── Main drawer ──────────────────────────────────────────────────────────────

export function AskAiDrawer() {
  const { t } = useLingui();
  const {
    isOpen,
    close,
    sessionId,
    setSessionId,
    clearSession,
    contextActions,
    endpoints,
    venueId,
  } = useAskAiPanelStore();
  const navigate = useNavigate();

  // Catalog mode: active when a venue page registers its venueId.
  const isCatalogMode = venueId !== null;

  const [content, setContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // ── Catalog mode ───────────────────────────────────────────────────────────
  const catalogMessages = useCatalogChatMessages(isCatalogMode ? sessionId : null);
  const catalogSend = useSendCatalogMessage({
    onSuccess: (r) => {
      if (!sessionId) setSessionId(r.sessionId);
      setContent("");
    },
  });

  // ── Generic mode ───────────────────────────────────────────────────────────
  const { data: addonMessagesData } = useMessages(
    isCatalogMode ? "" : (sessionId ?? ""),
    isCatalogMode ? undefined : (endpoints ?? undefined),
  );
  const addonSend = useSendMessage({
    endpoints: isCatalogMode ? undefined : (endpoints ?? undefined),
    onSuccess: (r) => {
      if (!sessionId) setSessionId(r.sessionId);
      setContent("");
    },
  });

  // ── Unified state ──────────────────────────────────────────────────────────
  const catalogItems = catalogMessages.data?.items;
  const genericItems = addonMessagesData?.items;
  const hasMessages = isCatalogMode
    ? (catalogItems?.length ?? 0) > 0
    : (genericItems?.length ?? 0) > 0;
  const isPending = isCatalogMode ? catalogSend.isPending : addonSend.isPending;
  const sendError = isCatalogMode ? catalogSend.error : addonSend.error;
  // First USER message used as header subtitle while a conversation is active
  const firstUserContent = isCatalogMode
    ? catalogItems?.find((m) => m.role === "USER")?.content
    : genericItems?.find((m) => m.role === "USER")?.content;

  const {
    addToHistory,
    handleKeyDown: handleHistoryKeyDown,
    resetNavigation,
  } = useChatInputHistory(content, setContent, isCatalogMode ? undefined : genericItems);

  const charsLeft = MAX_INPUT_CHARS - content.length;
  const isOverLimit = charsLeft < 0;
  const canSend = Boolean(content.trim()) && !isOverLimit && !isPending;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [catalogItems?.length, genericItems?.length, isPending]);

  function handleSubmit() {
    const trimmed = content.trim();
    if (!trimmed || isOverLimit || isPending) return;
    addToHistory(trimmed);
    if (isCatalogMode) {
      catalogSend.mutate({
        sessionId: sessionId ?? undefined,
        venueId: venueId!,
        content: trimmed,
      });
    } else {
      addonSend.mutate({ sessionId: sessionId ?? undefined, content: trimmed });
    }
  }

  function handleSuggestionSelect(message: string) {
    addToHistory(message);
    setContent("");
    if (isCatalogMode) {
      catalogSend.mutate({
        sessionId: sessionId ?? undefined,
        venueId: venueId!,
        content: message,
      });
    } else {
      addonSend.mutate({ sessionId: sessionId ?? undefined, content: message });
    }
  }

  function handleNewConversation() {
    clearSession();
    setContent("");
  }

  // Opens the cited source on the venue's Files page at the cited page number.
  function openCitation(sourceTextId: string, page: number | null) {
    close();
    void navigate({
      to: "/venues/$venueId/files",
      params: { venueId: venueId! },
      search: { source: sourceTextId, page: page ?? undefined },
    });
  }

  const showSuggestions = !hasMessages && !isPending && contextActions.length > 0;

  return (
    <Drawer
      opened={isOpen}
      onClose={close}
      position="right"
      size={440}
      withCloseButton={false}
      padding={0}
      classNames={{ body: classes.drawerBody, content: classes.drawerContent }}
      data-testid="ask-ai-drawer"
    >
      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <Box px="md" py="sm" className={classes.header}>
        <Group justify="space-between" align="flex-start">
          <Group gap="xs" align="center">
            <ThemeIcon size={32} radius="md" className={classes.icon}>
              <Sparkles size={16} color="white" />
            </ThemeIcon>
            <Box>
              <Text size="sm" fw={600} className={classes.headerTitle}>
                <Trans>AI Assistant</Trans>
              </Text>
              <Text size="xs" c="dimmed" lineClamp={1}>
                {hasMessages || isPending
                  ? (firstUserContent ?? t`Thinking…`)
                  : venueId
                    ? t`Ask about this venue`
                    : t`Ask about your workspace, team or settings`}
              </Text>
            </Box>
          </Group>

          <Group gap={4}>
            {(hasMessages || isPending) && (
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                onClick={handleNewConversation}
                aria-label={t`Back to suggestions`}
                data-testid="ask-ai-back"
              >
                <ArrowLeft size={14} />
              </ActionIcon>
            )}
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              onClick={close}
              aria-label={t`Close AI panel`}
              data-testid="ask-ai-close"
            >
              ✕
            </ActionIcon>
          </Group>
        </Group>
      </Box>

      {/* ── Scrollable body ────────────────────────────────────────────────── */}
      <ScrollArea flex={1} viewportRef={scrollRef} data-testid="ask-ai-scroll-area">
        <Stack gap={0} py="sm">
          {/* Welcome / empty state */}
          {!hasMessages && !isPending && contextActions.length === 0 && (
            <Box px="md" pb="md">
              <Text
                size="xs"
                fw={600}
                c="orange.7"
                tt="uppercase"
                className={classes.sectionLabel}
                mb="xs"
              >
                <Trans>+ Ask AI</Trans>
              </Text>
              <Text size="sm" c="dimmed" className={classes.welcomeText}>
                <Trans>
                  Ask a question or pick a suggestion. The AI works from records in this workspace
                  and links every answer to its source.
                </Trans>
              </Text>
            </Box>
          )}

          {/* Page-level context actions */}
          {showSuggestions && (
            <SuggestionsSection actions={contextActions} onSelect={handleSuggestionSelect} />
          )}

          {/* Centred dots shown while waiting for the very first reply */}
          {isPending && !hasMessages && (
            <AnimatePresence>
              <motion.div
                key="first-turn-pending"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className={classes.pendingState}
              >
                <Group gap={6}>
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className={classes.pendingDot}
                      animate={{ opacity: [0.25, 1, 0.25], y: [0, -5, 0] }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        delay: i * 0.2,
                        ease: "easeInOut",
                      }}
                    />
                  ))}
                </Group>
                <Text size="xs" c="dimmed">
                  <Trans>Thinking…</Trans>
                </Text>
              </motion.div>
            </AnimatePresence>
          )}

          {/* Chat messages */}
          {hasMessages && (
            <Stack gap="xs" px="md">
              {isCatalogMode
                ? catalogItems!.map((m) => (
                    <Box key={m.id}>
                      <CatalogMessageBubble message={m} />
                      {m.role === "ASSISTANT" && (
                        <CitationChips sources={m.sources} onOpen={openCitation} />
                      )}
                    </Box>
                  ))
                : genericItems!.map((m) => <GenericMessageBubble key={m.id} message={m} />)}
              {isPending && (
                <Group gap="xs" pl={44}>
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className={classes.typingDot}
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -4, 0] }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        delay: i * 0.18,
                        ease: "easeInOut",
                      }}
                    />
                  ))}
                </Group>
              )}
            </Stack>
          )}
        </Stack>
      </ScrollArea>

      {/* ── Input area ─────────────────────────────────────────────────────── */}
      <Box px="md" pt="sm" pb="md" className={classes.inputArea}>
        {sendError && (
          <Alert
            icon={<CircleAlert size={14} />}
            color="red"
            variant="light"
            mb="xs"
            py="xs"
            classNames={{ message: classes.alertMessage }}
          >
            <Trans>Failed to send. Please try again.</Trans>
          </Alert>
        )}
        <Group align="flex-end" gap="xs">
          <Textarea
            flex={1}
            autosize
            minRows={1}
            maxRows={6}
            placeholder={t`Ask about your workspace…`}
            value={content}
            onChange={(e) => {
              resetNavigation();
              setContent(e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
                return;
              }
              handleHistoryKeyDown(e);
            }}
            disabled={isPending}
            error={isOverLimit ? t`Message too long` : undefined}
            classNames={{ input: classes.textareaInput }}
            data-testid="ask-ai-input"
          />
          <ActionIcon
            size={36}
            radius="md"
            disabled={!canSend}
            onClick={handleSubmit}
            aria-label={t`Send message`}
            data-testid="ask-ai-send"
            className={`${classes.sendButton} ${canSend ? classes.sendButtonActive : ""}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isPending ? (
                <motion.div
                  key="pending"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.12 }}
                >
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      className={classes.sendDot}
                      animate={{ opacity: [0.3, 1, 0.3] }}
                      transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
                    />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="arrow"
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.12 }}
                >
                  <ArrowUp size={16} />
                </motion.div>
              )}
            </AnimatePresence>
          </ActionIcon>
        </Group>
        <AnimatePresence>
          {charsLeft < 200 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
            >
              <Text size="xs" ta="right" c={isOverLimit ? "red" : "dimmed"} mt={4}>
                {charsLeft.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
              </Text>
            </motion.div>
          )}
        </AnimatePresence>
      </Box>
    </Drawer>
  );
}
