import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Text,
  Stack,
  Group,
  Button,
  TextInput,
  ActionIcon,
  Tooltip,
  Box,
  Paper,
  Skeleton,
  Alert,
  Avatar,
  Badge,
  CloseButton,
  Title,
  Modal,
  Divider,
} from "@mantine/core";
import { useDisclosure, useDebouncedValue } from "@mantine/hooks";
import { useQuery } from "@tanstack/react-query";
import { Search, RefreshCw, CircleAlert, Mail, Plus, Eye, Lock } from "lucide-react";
import { dayjs } from "@/shared/lib/date-utils";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { iamApi } from "@/shared/api";
import type { Invitation, MemberStatus, TenantMember } from "@/shared/api";
import { InvitationStatusBadge, TenantOwnerOnly, SettingsLayout } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { SendInvitationModal, InvitationDetailsModal } from "@/features/invite-member";
import { MemberActions } from "@/features/manage-organization";
import { PlanSummary, useQuota } from "@/features/manage-billing";
import { guardMultiTenantRoute } from "@/app/config";
import classes from "./members.module.css";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/_app/settings/org/members")({
  beforeLoad: () => {
    guardMultiTenantRoute();
  },
  component: MembersPage,
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function avatarColor(str: string): string {
  const colors = ["blue", "cyan", "teal", "green", "violet", "grape", "pink", "orange", "red"];
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

function initials(first: string, last: string): string {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function memberStatusColor(status: MemberStatus): string {
  switch (status) {
    case "ACTIVE":
      return "teal";
    case "SUSPENDED":
      return "orange";
    case "REMOVED":
      return "red";
    default:
      return "gray";
  }
}

// ─── Member details (read-only) ───────────────────────────────────────────────

function MemberDetailsModal({
  member,
  opened,
  onClose,
}: {
  member: TenantMember | null;
  opened: boolean;
  onClose: () => void;
}) {
  const { t } = useLingui();
  const readOnly = {
    input: {
      cursor: "default",
      color: "var(--mantine-color-dimmed)",
      background: "var(--mantine-color-default-hover)",
    },
  } as const;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={600} size="md">
          <Trans>Member details</Trans>
        </Text>
      }
      size="sm"
      centered
    >
      {member && (
        <Stack gap="md">
          <Group gap="sm">
            <Avatar size={44} radius="xl" color={avatarColor(member.email)} variant="filled">
              {initials(member.firstName, member.lastName)}
            </Avatar>
            <Stack gap={2}>
              <Text fw={600}>
                {member.firstName} {member.lastName}
              </Text>
              <Text size="xs" c="dimmed">
                {member.email}
              </Text>
            </Stack>
          </Group>

          <TextInput label={t`Email`} value={member.email} readOnly styles={readOnly} />

          <Stack gap={4}>
            <Text size="sm" fw={500}>
              <Trans>Email verification</Trans>
            </Text>
            <Badge
              variant="light"
              color={member.emailVerified ? "teal" : "orange"}
              size="sm"
              radius="sm"
            >
              {member.emailVerified ? <Trans>Verified</Trans> : <Trans>Unverified</Trans>}
            </Badge>
          </Stack>

          <Stack gap={4}>
            <Text size="sm" fw={500}>
              <Trans>Membership status</Trans>
            </Text>
            <Badge
              variant="light"
              color={memberStatusColor(member.membershipStatus)}
              size="sm"
              radius="sm"
            >
              {member.membershipStatus}
            </Badge>
          </Stack>

          <Stack gap={4}>
            <Text size="sm" fw={500}>
              <Trans>Roles</Trans>
            </Text>
            <Group gap={6}>
              {(member.tenantAuthorities ?? []).length > 0 ? (
                member.tenantAuthorities.map((auth) => (
                  <Badge key={auth} variant="light" color="violet" size="sm" radius="sm">
                    {auth}
                  </Badge>
                ))
              ) : (
                <Text size="sm" c="dimmed">
                  <Trans>None</Trans>
                </Text>
              )}
            </Group>
          </Stack>

          <TextInput
            label={t`Joined`}
            value={dayjs(member.createdAt).format("MMM D, YYYY HH:mm")}
            readOnly
            styles={readOnly}
          />

          <TextInput
            label={t`Last updated`}
            value={dayjs(member.updatedAt).format("MMM D, YYYY HH:mm")}
            readOnly
            styles={readOnly}
          />

          <Divider />

          <Group justify="flex-end">
            <Button variant="subtle" color="gray" onClick={onClose}>
              <Trans>Close</Trans>
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

// ─── Members panel ────────────────────────────────────────────────────────────

interface MembersPanelProps {
  tenantKey: string;
}

function MembersPanel({ tenantKey }: MembersPanelProps) {
  const { t } = useLingui();
  const { payload } = useSession();
  const userId = payload?.user_id;
  const authorities = payload?.authorities ?? [];
  const isOwner = authorities.includes("TENANT_OWNER");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [selectedMember, setSelectedMember] = useState<TenantMember | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["members", tenantKey, debouncedSearch],
    queryFn: () =>
      iamApi.listMembers(tenantKey, {
        size: 50,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      }),
    enabled: !!tenantKey,
  });

  const members = data?.content ?? [];

  return (
    <Paper withBorder radius="md" className={classes.panel}>
      <Group justify="space-between" align="center" px="md" py="sm" className={classes.panelHeader}>
        <Group gap="xs">
          <Text fw={600} size="sm">
            <Trans>Members</Trans>
          </Text>
          {!isLoading && (
            <Badge variant="light" color="gray" size="sm" radius="sm">
              {data?.totalElements ?? 0}
            </Badge>
          )}
        </Group>
        <Group gap="xs">
          <TextInput
            placeholder={t`Search by name or email…`}
            leftSection={<Search size={14} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            size="xs"
            className={classes.searchInput}
            rightSection={search ? <CloseButton size="xs" onClick={() => setSearch("")} /> : null}
          />
          <Tooltip label={t`Refresh`} withArrow>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              onClick={() => void refetch()}
              loading={isFetching}
            >
              <RefreshCw size={15} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {isError && (
        <Alert icon={<CircleAlert size={16} />} color="red" variant="light" m="md">
          <Trans>Could not load members.</Trans>{" "}
          <Text
            component="span"
            size="sm"
            c="red"
            className={classes.retryLink}
            onClick={() => void refetch()}
          >
            <Trans>Retry</Trans>
          </Text>
        </Alert>
      )}

      {isLoading ? (
        <Stack gap={0}>
          {Array.from({ length: 5 }).map((_, i) => (
            <Box key={i} px="md" py="sm" className={classes.row}>
              <Group gap="sm">
                <Skeleton circle height={36} width={36} />
                <Stack gap={4} className={classes.flexOne}>
                  <Skeleton height={12} width="30%" radius="sm" />
                  <Skeleton height={10} width="20%" radius="sm" />
                </Stack>
                <Skeleton height={20} width={60} radius="xl" />
              </Group>
            </Box>
          ))}
        </Stack>
      ) : members.length === 0 ? (
        <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
          {debouncedSearch ? (
            <Trans>No members match the search.</Trans>
          ) : (
            <Trans>No members found.</Trans>
          )}
        </Text>
      ) : (
        <Stack gap={0}>
          {members.map((member: TenantMember) => (
            <Box key={member.id} px="md" py="sm" className={classes.row}>
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <Avatar size={36} radius="xl" color={avatarColor(member.email)} variant="filled">
                    {initials(member.firstName, member.lastName)}
                  </Avatar>
                  <Stack gap={1}>
                    <Text size="sm" fw={500} className={classes.lineTight}>
                      {member.firstName} {member.lastName}
                    </Text>
                    <Text size="xs" c="dimmed" className={classes.lineTight}>
                      {member.email}
                    </Text>
                  </Stack>
                </Group>
                <Group gap="xs" wrap="nowrap">
                  {(member.tenantAuthorities || []).map((auth) => (
                    <Badge key={auth} variant="light" color="violet" size="xs" radius="sm">
                      {auth}
                    </Badge>
                  ))}
                  <Text size="xs" c="dimmed">
                    {dayjs(member.createdAt).format("MMM D, YYYY")}
                  </Text>
                  <Tooltip label={t`View details`} withArrow>
                    <ActionIcon
                      variant="subtle"
                      color="gray"
                      size="sm"
                      onClick={() => setSelectedMember(member)}
                    >
                      <Eye size={15} />
                    </ActionIcon>
                  </Tooltip>
                  {isOwner && (
                    <MemberActions
                      tenantKey={tenantKey}
                      member={member}
                      isSelf={member.id === userId}
                    />
                  )}
                </Group>
              </Group>
            </Box>
          ))}
        </Stack>
      )}

      <MemberDetailsModal
        member={selectedMember}
        opened={selectedMember !== null}
        onClose={() => setSelectedMember(null)}
      />
    </Paper>
  );
}

// ─── Invitations panel (TENANT_OWNER only) ────────────────────────────────────

interface InvitationsPanelProps {
  tenantKey: string;
}

function InvitationsPanel({ tenantKey }: InvitationsPanelProps) {
  const { t } = useLingui();
  const [detailsOpened, { open: openDetails, close: closeDetails }] = useDisclosure(false);
  const [selectedInvitation, setSelectedInvitation] = useState<Invitation | null>(null);

  const {
    data: invitations = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["invitations", tenantKey],
    queryFn: () => iamApi.listInvitations(tenantKey),
    enabled: !!tenantKey,
  });

  const handleViewDetails = (invitation: Invitation) => {
    setSelectedInvitation(invitation);
    openDetails();
  };

  const handleCloseDetails = () => {
    closeDetails();
    setTimeout(() => setSelectedInvitation(null), 300);
  };

  return (
    <>
      <Paper withBorder radius="md" className={classes.panel}>
        <Group
          justify="space-between"
          align="center"
          px="md"
          py="sm"
          className={classes.panelHeader}
        >
          <Group gap="xs">
            <Text fw={600} size="sm">
              <Trans>Pending invitations</Trans>
            </Text>
            {!isLoading && (
              <Badge variant="light" color="blue" size="sm" radius="sm">
                {invitations.length}
              </Badge>
            )}
          </Group>
          <Tooltip label={t`Refresh`} withArrow>
            <ActionIcon
              variant="subtle"
              color="gray"
              size="sm"
              onClick={() => void refetch()}
              loading={isFetching}
            >
              <RefreshCw size={15} />
            </ActionIcon>
          </Tooltip>
        </Group>

        {isError && (
          <Alert icon={<CircleAlert size={16} />} color="red" variant="light" m="md">
            <Trans>Could not load invitations.</Trans>{" "}
            <Text
              component="span"
              size="sm"
              c="red"
              className={classes.retryLink}
              onClick={() => void refetch()}
            >
              <Trans>Retry</Trans>
            </Text>
          </Alert>
        )}

        {isLoading ? (
          <Stack gap={0}>
            {Array.from({ length: 3 }).map((_, i) => (
              <Box key={i} px="md" py="sm" className={classes.row}>
                <Group gap="sm">
                  <Skeleton circle height={32} width={32} />
                  <Skeleton height={12} width="40%" radius="sm" />
                  <Skeleton height={20} width={60} radius="xl" ml="auto" />
                </Group>
              </Box>
            ))}
          </Stack>
        ) : invitations.length === 0 ? (
          <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
            <Trans>No pending invitations.</Trans>
          </Text>
        ) : (
          <Stack gap={0}>
            {invitations.map((inv: Invitation) => (
              <Box key={inv.invitationId} px="md" py="sm" className={classes.row}>
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" wrap="nowrap">
                    <Box className={classes.mailCircle}>
                      <Mail size={15} color="var(--mantine-color-violet-6)" />
                    </Box>
                    <Stack gap={1}>
                      <Text size="sm" fw={500} className={classes.lineTight}>
                        {inv.email}
                      </Text>
                      <Text size="xs" c="dimmed" className={classes.lineTight}>
                        <Trans>Expires</Trans> {dayjs(inv.expiresAt).format("MMM D, YYYY")}
                      </Text>
                    </Stack>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    <InvitationStatusBadge status={inv.status} />
                    <Tooltip label={t`View details`} withArrow>
                      <ActionIcon
                        variant="subtle"
                        color="gray"
                        size="sm"
                        onClick={() => handleViewDetails(inv)}
                      >
                        <Eye size={15} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Group>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      <InvitationDetailsModal
        invitation={selectedInvitation}
        tenantKey={tenantKey}
        opened={detailsOpened}
        onClose={handleCloseDetails}
      />
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function MembersPage() {
  const { t } = useLingui();
  const { tenantKey } = useSession();

  const [inviteOpened, { open: openInvite, close: closeInvite }] = useDisclosure(false);

  const maxUsers = useQuota("maxUsers");
  const { data: memberCount } = useQuery({
    queryKey: ["memberCount", tenantKey],
    queryFn: () =>
      tenantKey ? iamApi.countMembers(tenantKey) : Promise.resolve({ tenantKey: "", count: 0 }),
    enabled: !!tenantKey,
  });

  const isAtLimit =
    maxUsers > 0 && memberCount?.count !== undefined && memberCount.count >= maxUsers;

  return (
    <SettingsLayout>
      <PageTitle segments={[t`Members`]} />

      <Group justify="space-between" align="flex-end" className={classes.pageHeader}>
        <Box>
          <Title order={2} size="h3" fw={700}>
            <Trans>Members</Trans>
          </Title>
          <Text c="dimmed" mt={4}>
            <Trans>Manage your organization's members and invitations.</Trans>
          </Text>
          <Box mt="md">
            <PlanSummary tenantKey={tenantKey} />
          </Box>
        </Box>
        <TenantOwnerOnly>
          <Tooltip
            label={
              isAtLimit
                ? t`You've reached the maximum number of members for your plan. Please upgrade to invite more members.`
                : undefined
            }
            withArrow
            disabled={!isAtLimit}
          >
            <Button
              leftSection={isAtLimit ? <Lock size={16} /> : <Plus size={16} />}
              size="sm"
              onClick={openInvite}
              disabled={isAtLimit}
            >
              <Trans>Invite member</Trans>
            </Button>
          </Tooltip>
        </TenantOwnerOnly>
      </Group>

      <Stack gap="md">
        {/* Members list — visible to all authenticated users */}
        {tenantKey && <MembersPanel tenantKey={tenantKey} />}

        {/* Pending invitations — visible to TENANT_OWNER only */}
        <TenantOwnerOnly>{tenantKey && <InvitationsPanel tenantKey={tenantKey} />}</TenantOwnerOnly>
      </Stack>

      {tenantKey && (
        <SendInvitationModal tenantKey={tenantKey} opened={inviteOpened} onClose={closeInvite} />
      )}
    </SettingsLayout>
  );
}
