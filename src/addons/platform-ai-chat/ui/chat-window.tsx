import { useRef, useEffect, useState } from "react";
import {
  ScrollArea,
  Stack,
  Group,
  Textarea,
  Button,
  Loader,
  Alert,
  Text,
  Paper,
} from "@mantine/core";
import { Send, CircleAlert, Bot } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { MoodBlob } from "mood-blobs";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import { useMessages, useSendMessage, useChatInputHistory } from "../model";
import type { ChatMessage } from "../api/ai-chat-api";
import classes from "./chat-window.module.css";

type BlobMood = "excited" | "happy" | "surprised" | "cool" | "sad";

function resolveMood(opts: {
  isPending: boolean;
  isError: boolean;
  justCreated: boolean;
}): BlobMood {
  if (opts.isError) return "sad";
  if (opts.isPending) return "cool";
  if (opts.justCreated) return "surprised";
  return "excited";
}

// Colors tuned to the app's slate-indigo palette (src/app/theme.ts)
const BLOB_COLORS: Record<BlobMood, string> = {
  excited: "#5465f5", // blue-5 — primary, "ready"
  cool: "#8896aa", // gray-5 — calm slate while sending
  surprised: "#7280f8", // blue-4 — soft primary for new-session flash
  sad: "#FF6B6B", // keep coral red — clear error signal
  happy: "#55EFC4", // mint — warm success (unused path, kept for completeness)
};

const MAX_INPUT_CHARS = 4000;

const bubbleVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 320, damping: 28 },
  },
};

function MarkdownContent({ content }: { content: string }) {
  return (
    <div className={classes.markdown}>
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className={classes.mdParagraph}>{children}</p>,
          code: ({ children, className }) => {
            const isBlock = className?.includes("language-");
            if (isBlock) {
              return (
                <pre className={classes.mdPre}>
                  <code>{children}</code>
                </pre>
              );
            }
            return <code className={classes.mdCodeInline}>{children}</code>;
          },
          strong: ({ children }) => <strong className={classes.mdStrong}>{children}</strong>,
          ul: ({ children }) => <ul className={classes.mdList}>{children}</ul>,
          ol: ({ children }) => <ol className={classes.mdList}>{children}</ol>,
          li: ({ children }) => <li className={classes.mdListItem}>{children}</li>,
          h1: ({ children }) => <p className={classes.mdH1}>{children}</p>,
          h2: ({ children }) => <p className={classes.mdH2}>{children}</p>,
          h3: ({ children }) => <p className={classes.mdH3}>{children}</p>,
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

function MessageBubble({ message }: { message: ChatMessage }) {
  const timeStr = new Date(message.createdAt).toLocaleTimeString();

  if (message.role === "SYSTEM") {
    return (
      <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
        <Text size="xs" c="dimmed" ta="center" py="xs" data-testid="message-bubble">
          {message.content}
        </Text>
      </motion.div>
    );
  }

  if (message.role === "USER") {
    return (
      <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
        <Group justify="flex-end" data-testid="message-bubble">
          <Paper bg="blue.6" c="white" p="md" radius="md" maw="75%" className={classes.userBubble}>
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

  // ASSISTANT — full markdown rendering
  return (
    <motion.div variants={bubbleVariants} initial="hidden" animate="visible">
      <Group justify="flex-start" align="flex-start" data-testid="message-bubble">
        <Paper
          bg="var(--mantine-color-default-hover)"
          p="xs"
          radius="xl"
          className={classes.assistantAvatar}
        >
          <Bot size={16} />
        </Paper>
        <Paper
          bg="var(--mantine-color-default-hover)"
          p="md"
          radius="md"
          maw="75%"
          className={classes.assistantBubble}
        >
          <MarkdownContent content={message.content} />
          <Text size="xs" c="dimmed" mt={6}>
            {timeStr}
          </Text>
        </Paper>
      </Group>
    </motion.div>
  );
}

function ThinkingIndicator() {
  return (
    <div className={classes.thinkingRow}>
      <div className={classes.cubeScene}>
        <motion.div
          className={classes.cube}
          animate={{ rotateX: [0, 360], rotateY: [0, 360] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <div className={`${classes.cubeFace} ${classes.cubeFront}`} />
          <div className={`${classes.cubeFace} ${classes.cubeBack}`} />
          <div className={`${classes.cubeFace} ${classes.cubeLeft}`} />
          <div className={`${classes.cubeFace} ${classes.cubeRight}`} />
          <div className={`${classes.cubeFace} ${classes.cubeTop}`} />
          <div className={`${classes.cubeFace} ${classes.cubeBottom}`} />
        </motion.div>
      </div>
      <Text size="sm" c="dimmed">
        <Trans>Thinking…</Trans>
      </Text>
    </div>
  );
}


  sessionId: string | null;
  onSessionCreated: (sessionId: string) => void;
}

export function ChatWindow({ sessionId, onSessionCreated }: ChatWindowProps) {
  const { t } = useLingui();
  const [content, setContent] = useState("");
  const [justCreated, setJustCreated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messagesData } = useMessages(sessionId ?? "");

  const {
    addToHistory,
    handleKeyDown: handleHistoryKeyDown,
    resetNavigation,
  } = useChatInputHistory(content, setContent, messagesData?.items);

  const charsLeft = MAX_INPUT_CHARS - content.length;
  const isOverLimit = charsLeft < 0;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messagesData?.items.length, sendMutation.isPending]);

  const sendMutation = useSendMessage({
    onSuccess: (r) => {
      if (!sessionId) {
        onSessionCreated(r.sessionId);
        setJustCreated(true);
        setTimeout(() => setJustCreated(false), 2000);
      }
      setContent("");
    },
  });

  function handleSubmit() {
    if (!content.trim() || isOverLimit) return;
    const trimmed = content.trim();
    addToHistory(trimmed);
    sendMutation.mutate({
      sessionId: sessionId ?? undefined,
      content: trimmed,
    });
  }

  const blobMood = resolveMood({
    isPending: sendMutation.isPending,
    isError: !!sendMutation.error,
    justCreated,
  });

  return (
    <Stack h="100%" gap={0}>
      <ScrollArea flex={1} viewportRef={scrollRef} data-testid="chat-scroll-area">
        <Stack gap="xs" p="md">
          {!sessionId && (
            <Text c="dimmed" ta="center" py="xl">
              <Trans>Select a session or start a new chat.</Trans>
            </Text>
          )}
          {messagesData?.items.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}
          {sendMutation.isPending && <ThinkingIndicator />}
        </Stack>
      </ScrollArea>

      <Paper p="md" radius="xl" className={classes.composer}>
        {sendMutation.error && (
          <Alert icon={<CircleAlert size={16} />} color="red" variant="light" mb="sm">
            <Trans>Failed to send message. Please try again.</Trans>
          </Alert>
        )}
        <Group align="flex-end" gap="sm">
          <MoodBlob
            mood={blobMood}
            color={BLOB_COLORS[blobMood]}
            size="xs"
            className={classes.blob}
          />
          <Stack flex={1} gap={4}>
            <Textarea
              autosize
              minRows={3}
              maxRows={8}
              placeholder={t`Type a message… (Enter to send, Shift+Enter for new line)`}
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
              disabled={sendMutation.isPending}
              error={
                isOverLimit ? t`Message exceeds ${MAX_INPUT_CHARS} character limit` : undefined
              }
              data-testid="chat-input"
            />
            <Text
              size="xs"
              ta="right"
              c={isOverLimit ? "red" : charsLeft < 200 ? "orange" : "dimmed"}
            >
              {charsLeft.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()}
            </Text>
          </Stack>
          <Button
            size="md"
            onClick={handleSubmit}
            disabled={!content.trim() || isOverLimit || sendMutation.isPending}
            data-testid="send-btn"
          >
            {sendMutation.isPending ? <Loader size="xs" color="white" /> : <Send size={18} />}
          </Button>
        </Group>
      </Paper>
    </Stack>
  );
}
