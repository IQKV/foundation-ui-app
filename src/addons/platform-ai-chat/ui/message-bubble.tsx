import { Group, Paper, Text } from "@mantine/core";
import { IconRobot } from "@tabler/icons-react";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import type { ChatMessage } from "../api/ai-chat-api";
import classes from "./message-bubble.module.css";

interface MessageBubbleProps {
  message: ChatMessage;
}

const bubbleVariants = {
  hidden: { opacity: 0, y: 8, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring" as const, stiffness: 320, damping: 28 },
  },
};

/**
 * Renders assistant message content as markdown.
 * Scoped styles keep it contained inside the bubble Paper.
 */
function MarkdownContent({ content }: { content: string }) {
  return (
    <div className={classes.markdown}>
      <ReactMarkdown
        components={{
          // Paragraphs — tight margin
          p: ({ children }) => <p className={classes.mdParagraph}>{children}</p>,
          // Inline code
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
          // Bold
          strong: ({ children }) => <strong className={classes.mdStrong}>{children}</strong>,
          // Lists
          ul: ({ children }) => <ul className={classes.mdList}>{children}</ul>,
          ol: ({ children }) => <ol className={classes.mdList}>{children}</ol>,
          li: ({ children }) => <li className={classes.mdListItem}>{children}</li>,
          // Headings — scaled down for a chat bubble
          h1: ({ children }) => <p className={classes.mdH1}>{children}</p>,
          h2: ({ children }) => <p className={classes.mdH2}>{children}</p>,
          h3: ({ children }) => <p className={classes.mdH3}>{children}</p>,
          // Blockquote
          blockquote: ({ children }) => (
            <blockquote className={classes.mdBlockquote}>{children}</blockquote>
          ),
          // Horizontal rule
          hr: () => <hr className={classes.mdHr} />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

export function MessageBubble({ message }: MessageBubbleProps) {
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
            {/* User messages: preserve whitespace/newlines, no heavy markdown */}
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
          <IconRobot size={16} />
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
