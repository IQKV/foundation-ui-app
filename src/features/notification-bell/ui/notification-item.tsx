import { ActionIcon, Group, Stack, Text, Tooltip } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import type { CSSProperties } from "react";
import type { UserNotification } from "@/shared/api";
import { getNotificationSeverityColor } from "@/shared/lib/color-utils";
import classes from "./notification-item.module.css";

interface NotificationItemProps {
  notification: UserNotification;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export function NotificationItem({ notification, onMarkAsRead, onDelete }: NotificationItemProps) {
  const { id, title, message, isRead, createdAt, severity } = notification;

  const color = getNotificationSeverityColor(severity);

  return (
    <Group
      gap="sm"
      align="flex-start"
      px="sm"
      py="xs"
      className={`${classes.root} ${isRead ? "" : classes.rootUnread}`}
      style={{ "--dot-color": `var(--mantine-color-${color}-6)` } as CSSProperties}
      onClick={() => {
        if (!isRead) onMarkAsRead(id);
      }}
      data-testid={`notification-item-${id}`}
    >
      {/* Unread dot */}
      <div className={`${classes.dot} ${isRead ? "" : classes.dotUnread}`} />

      <Stack gap={2} className={classes.content}>
        <Text size="sm" fw={isRead ? 400 : 600} truncate="end">
          {title}
        </Text>
        {message && (
          <Text size="xs" c="dimmed" lineClamp={2}>
            {message}
          </Text>
        )}
        <Text size="xs" c="dimmed">
          {new Date(createdAt).toLocaleString()}
        </Text>
      </Stack>

      <Tooltip label="Delete" withArrow>
        <ActionIcon
          variant="subtle"
          color="gray"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(id);
          }}
          data-testid={`notification-delete-${id}`}
        >
          <IconTrash size={14} />
        </ActionIcon>
      </Tooltip>
    </Group>
  );
}
