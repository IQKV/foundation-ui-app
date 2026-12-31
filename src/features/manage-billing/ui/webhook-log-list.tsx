import { useState } from "react";
import {
  Paper,
  Stack,
  Title,
  Text,
  Table,
  Badge,
  Skeleton,
  Alert,
  Group,
  Select,
  TextInput,
  Pagination,
  Tooltip,
  Code,
  ActionIcon,
  Modal,
  ScrollArea,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { CircleAlert, Webhook, Search } from "lucide-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { dayjs } from "@/shared/lib/date-utils";
import { getWebhookLogStatusColor } from "@/shared/lib/color-utils";
import { useModalState } from "@/shared/lib/use-modal-state";
import { useWebhookLogs } from "../model/use-webhook-logs";
import { TestSelectors } from "@/shared/lib/test-selectors";
import classes from "./webhook-log-list.module.css";

const PAGE_SIZE = 10;

const CITATION_MAX = 120;

/** One-line excerpt for the tooltip; the full text lives in the details modal. */
const errorCitation = (message: string): string => {
  const oneLine = message.replace(/\s+/g, " ").trim();
  return oneLine.length > CITATION_MAX ? `${oneLine.slice(0, CITATION_MAX)}…` : oneLine;
};

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSED", label: "Processed" },
  { value: "FAILED", label: "Failed" },
  { value: "IGNORED", label: "Ignored" },
];

export function WebhookLogList() {
  const { t } = useLingui();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const errorDetails = useModalState<string>();

  const { data, isLoading, isError } = useWebhookLogs({
    page: page - 1,
    size: PAGE_SIZE,
    sortBy: "receivedAt",
    sortDir: "desc",
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(status ? { status } : {}),
  });

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: string | null) => {
    setStatus(value ?? "");
    setPage(1);
  };

  if (isLoading) {
    return (
      <Skeleton height={200} radius="md" data-testid={TestSelectors.WEBHOOK_LOG_LIST_LOADING} />
    );
  }

  if (isError) {
    return (
      <Alert
        icon={<CircleAlert size={16} />}
        title={<Trans>Error</Trans>}
        color="red"
        data-testid={TestSelectors.WEBHOOK_LOG_LIST_ERROR}
      >
        <Trans>Failed to load webhook log history.</Trans>
      </Alert>
    );
  }

  const logs = data?.content ?? [];
  const totalPages = data?.totalPages ?? 1;

  if (logs.length === 0 && page === 1 && !debouncedSearch && !status) {
    return null;
  }

  return (
    <Paper withBorder p="xl" radius="md" data-testid={TestSelectors.WEBHOOK_LOG_LIST}>
      <Stack gap="md">
        <Group justify="space-between" align="center">
          <Group gap="xs">
            <Webhook size={20} />
            <Title order={3}>
              <Trans>Webhook Logs</Trans>
            </Title>
          </Group>

          <Group gap="xs">
            <TextInput
              placeholder={t`Search event type…`}
              leftSection={<Search size={14} />}
              value={search}
              onChange={(e) => handleSearchChange(e.currentTarget.value)}
              size="xs"
              className={classes.searchInput}
            />
            <Select
              data={STATUS_OPTIONS}
              value={status}
              onChange={handleStatusChange}
              size="xs"
              className={classes.statusSelect}
              clearable={false}
            />
          </Group>
        </Group>

        {logs.length === 0 ? (
          <Text size="sm" c="dimmed">
            <Trans>No webhook logs found.</Trans>
          </Text>
        ) : (
          <>
            <Table verticalSpacing="sm" data-testid={TestSelectors.WEBHOOK_LOG_LIST_TABLE}>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>
                    <Trans>Event Type</Trans>
                  </Table.Th>
                  <Table.Th>
                    <Trans>Received At</Trans>
                  </Table.Th>
                  <Table.Th>
                    <Trans>Status</Trans>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {logs.map((log) => {
                  const errorMessage = log.errorMessage;
                  return (
                    <Table.Tr key={log.id} data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW(log.id)}>
                      <Table.Td data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW_EVENT_TYPE(log.id)}>
                        <Text size="sm" ff="monospace">
                          {log.eventType}
                        </Text>
                      </Table.Td>
                      <Table.Td
                        data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW_RECEIVED_AT(log.id)}
                      >
                        <Text size="sm">{dayjs(log.receivedAt).format("MMM D, YYYY HH:mm")}</Text>
                      </Table.Td>
                      <Table.Td data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW_ERROR(log.id)}>
                        <Group gap="xs" wrap="nowrap">
                          <Badge
                            variant="light"
                            color={getWebhookLogStatusColor(log.status)}
                            data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW_STATUS_BADGE(log.id)}
                          >
                            {log.status}
                          </Badge>
                          {log.status === "FAILED" && errorMessage && (
                            <Tooltip
                              label={errorCitation(errorMessage)}
                              multiline
                              maw={320}
                              withArrow
                            >
                              <ActionIcon
                                variant="subtle"
                                color="red"
                                size="sm"
                                aria-label={t`View error details`}
                                data-testid={TestSelectors.WEBHOOK_LOG_LIST_ROW_ERROR_ICON(log.id)}
                                onClick={() => errorDetails.open(errorMessage)}
                              >
                                <CircleAlert size={16} />
                              </ActionIcon>
                            </Tooltip>
                          )}
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>

            {totalPages > 1 && (
              <Group justify="center">
                <Pagination total={totalPages} value={page} onChange={setPage} size="sm" />
              </Group>
            )}
          </>
        )}
      </Stack>

      <Modal
        opened={errorDetails.opened}
        onClose={errorDetails.close}
        title={<Trans>Webhook error</Trans>}
        size="lg"
        data-testid={TestSelectors.WEBHOOK_LOG_ERROR_MODAL}
      >
        <ScrollArea h={400}>
          <Code block color="red" className={classes.errorBlock}>
            {errorDetails.item}
          </Code>
        </ScrollArea>
      </Modal>
    </Paper>
  );
}
