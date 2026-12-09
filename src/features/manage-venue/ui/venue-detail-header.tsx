import type { ReactNode } from "react";
import { ActionIcon, Group, SegmentedControl, Stack, Title, Tooltip } from "@mantine/core";
import { useNavigate } from "@tanstack/react-router";
import {
  IconArrowLeft,
  IconFolder,
  IconLayoutDashboard,
  IconPencil,
  IconRefresh,
} from "@tabler/icons-react";
import { Trans, useLingui } from "@lingui/react/macro";
import { TestSelectors } from "@/shared/lib/test-selectors";

export type VenueDetailView = "overview" | "research" | "files";

interface VenueDetailHeaderProps {
  title: ReactNode;
  /** Rendered inline right after the title — e.g. workspace / visibility badges. */
  titleExtra?: ReactNode;
  activeView: VenueDetailView;
  venueId: string;
  /** Mode-specific controls rendered on the action row, after back / refresh. */
  actions?: ReactNode;
  /** Re-fetches the venue; wired to the refresh button. */
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

/**
 * Venue-detail header shared by the Overview / Research / Files pages: the title
 * doubles as a toolbar (back, refresh and view-specific actions sit beneath it)
 * while the view switcher is the only thing on the right.
 */
export function VenueDetailHeader({
  title,
  titleExtra,
  activeView,
  venueId,
  actions,
  onRefresh,
  isRefreshing,
}: VenueDetailHeaderProps) {
  const { t } = useLingui();
  const navigate = useNavigate();

  return (
    <Group justify="space-between" align="flex-start" wrap="wrap" gap="md" py="xs" mb="md">
      <Stack gap="xs" style={{ minWidth: 0 }}>
        <Group gap="sm" align="center" wrap="nowrap">
          <Title order={2} fw={700} size="h3">
            {title}
          </Title>
          {titleExtra}
        </Group>

        <Group gap="xs" align="center" wrap="wrap">
          <Tooltip label={t`Back to list`} withArrow>
            <ActionIcon
              data-testid={TestSelectors.VENUE_DETAIL_BACK_BUTTON}
              variant="subtle"
              color="gray"
              size="sm"
              aria-label={t`Back to list`}
              onClick={() => void navigate({ to: "/venues" })}
            >
              <IconArrowLeft size={15} />
            </ActionIcon>
          </Tooltip>
          <Tooltip label={t`Refresh`} withArrow>
            <ActionIcon
              data-testid={TestSelectors.VENUE_DETAIL_REFRESH_BUTTON}
              variant="subtle"
              color="gray"
              size="sm"
              aria-label={t`Refresh`}
              loading={isRefreshing}
              onClick={onRefresh}
            >
              <IconRefresh size={15} />
            </ActionIcon>
          </Tooltip>
          {actions}
        </Group>
      </Stack>

      <SegmentedControl
        size="md"
        value={activeView}
        data-testid={TestSelectors.VENUE_VIEW_MODE_SWITCHER}
        onChange={(v) => {
          if (v === "overview") {
            void navigate({ to: "/venues/$venueId", params: { venueId } });
          } else if (v === "research") {
            void navigate({ to: "/venues/$venueId/research", params: { venueId } });
          } else if (v === "files") {
            void navigate({ to: "/venues/$venueId/files", params: { venueId } });
          }
        }}
        data={[
          {
            value: "overview",
            label: (
              <Group gap={6} wrap="nowrap">
                <IconLayoutDashboard size={16} />
                <Trans>Overview</Trans>
              </Group>
            ),
          },
          {
            value: "research",
            label: (
              <Group gap={6} wrap="nowrap">
                <IconPencil size={16} />
                <Trans>Research</Trans>
              </Group>
            ),
          },
          {
            value: "files",
            label: (
              <Group gap={6} wrap="nowrap">
                <IconFolder size={16} />
                <Trans>Files</Trans>
              </Group>
            ),
          },
        ]}
      />
    </Group>
  );
}
