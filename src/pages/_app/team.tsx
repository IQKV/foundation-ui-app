import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Container,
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
  Modal,
  Menu,
  Select,
  Radio,
  Divider,
} from "@mantine/core";
import { useDisclosure, useDebouncedValue } from "@mantine/hooks";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import { useForm } from "@mantine/form";
import {
  IconSearch,
  IconRefresh,
  IconAlertCircle,
  IconMail,
  IconPlus,
  IconTrash,
  IconUserCog,
  IconDots,
  IconCheck,
  IconX,
} from "@tabler/icons-react";
import { z } from "zod";
import { t } from "@lingui/core/macro";
import { Trans, useLingui } from "@lingui/react/macro";

import { PageTitle } from "@/shared/lib/page-title";
import { dayjs } from "@/shared/lib/date-utils";
import { validateWithZod } from "@/shared/lib/zod-form-validation";
import { teamApi } from "@/shared/api";
import type { Team, TeamMember, TeamInvitation, TeamRole } from "@/shared/api";
import { PageHeader } from "@/shared/ui";
import { useSession } from "@/processes/session";
import { guardMultiTenantRoute } from "@/app/config";
import classes from "./team.module.css";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/_app/team")({
  beforeLoad: () => {
    guardMultiTenantRoute();
  },
  component: TeamPage,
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

function roleColor(role: TeamRole): string {
  switch (role) {
    case "OWNER":
      return "grape";
    case "ADMIN":
      return "violet";
    default:
      return "gray";
  }
}

function statusColor(status: string): string {
  return status === "ACTIVE" ? "green" : "gray";
}

// ─── Teams panel ──────────────────────────────────────────────────────────────

interface TeamsPanelProps {
  teams: Team[];
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  isSuccess: boolean;
  onRefresh: () => void;
  selectedTeamId: string | null;
  onSelect: (teamId: string) => void;
}

function TeamsPanel({
  teams,
  isLoading,
  isError,
  isFetching,
  isSuccess,
  onRefresh,
  selectedTeamId,
  onSelect,
}: TeamsPanelProps) {
  const { t } = useLingui();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return teams;
    return teams.filter(
      (team) =>
        team.name.toLowerCase().includes(query) ||
        (team.slug ?? "").toLowerCase().includes(query),
    );
  }, [teams, debouncedSearch]);

  return (
    <Paper withBorder radius="md" className={classes.panel}>
      <Group justify="space-between" align="center" px="md" py="sm" className={classes.panelHeader}>
        <Group gap="xs">
          <Text fw={600} size="sm">
            <Trans>My teams</Trans>
          </Text>
          {isSuccess && (
            <Badge variant="light" color="gray" size="sm" radius="sm">
              {teams.length}
            </Badge>
          )}
        </Group>
        <Group gap="xs">
          <TextInput
            placeholder={t`Search teams…`}
            leftSection={<IconSearch size={14} />}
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
              onClick={onRefresh}
              loading={isFetching}
            >
              <IconRefresh size={15} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>

      {isError && (
        <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" m="md">
          <Trans>Could not load teams.</Trans>{" "}
          <Text
            component="span"
            size="sm"
            c="red"
            className={classes.retryLink}
            onClick={onRefresh}
          >
            <Trans>Retry</Trans>
          </Text>
        </Alert>
      )}

      {isLoading ? (
        <Stack gap={0}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Box key={i} px="md" py="sm" className={classes.rowStatic}>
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
      ) : filtered.length === 0 ? (
        <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
          {debouncedSearch ? (
            <Trans>No teams match the search.</Trans>
          ) : (
            <Trans>You don't belong to any team yet.</Trans>
          )}
        </Text>
      ) : (
        <Stack gap={0}>
          {filtered.map((team) => (
            <Box
              key={team.id}
              px="md"
              py="sm"
              className={`${classes.row} ${team.id === selectedTeamId ? classes.rowActive : ""}`}
              onClick={() => onSelect(team.id)}
            >
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <Avatar size={36} radius="md" color={avatarColor(team.name)} variant="filled">
                    {initials(team.name, team.name)}
                  </Avatar>
                  <Stack gap={1}>
                    <Text size="sm" fw={500} className={classes.lineTight}>
                      {team.name}
                    </Text>
                    {team.slug && (
                      <Text size="xs" c="dimmed" className={classes.lineTight}>
                        {team.slug}
                      </Text>
                    )}
                  </Stack>
                </Group>
                <Group gap="xs" wrap="nowrap">
                  <Badge variant="light" color={statusColor(team.status)} size="xs" radius="sm">
                    {team.status}
                  </Badge>
                  <Text size="xs" c="dimmed">
                    {dayjs(team.createdAt).format("MMM D, YYYY")}
                  </Text>
                </Group>
              </Group>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

// ─── Team details ─────────────────────────────────────────────────────────────

interface TeamDetailsProps {
  teamId: string;
  currentUserId: string | undefined;
}

function TeamDetails({ teamId, currentUserId }: TeamDetailsProps) {
  const [inviteOpened, { open: openInvite, close: closeInvite }] = useDisclosure(false);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ["team", teamId],
    queryFn: () => teamApi.getTeam(teamId),
    enabled: !!teamId,
  });

  const members = data?.members ?? [];
  const myRole = members.find((member) => member.userId === currentUserId)?.role;
  const canManage = myRole === "OWNER" || myRole === "ADMIN";

  return (
    <>
      <TeamMembersPanel
        teamId={teamId}
        members={members}
        currentUserId={currentUserId}
        canManage={canManage}
        isLoading={isLoading}
        isError={isError}
        isFetching={isFetching}
        onRefresh={() => void refetch()}
        onInvite={openInvite}
      />
      <TeamInvitationsPanel teamId={teamId} canManage={canManage} />
      <SendTeamInvitationModal teamId={teamId} opened={inviteOpened} onClose={closeInvite} />
    </>
  );
}

// ─── Members panel ────────────────────────────────────────────────────────────

interface TeamMembersPanelProps {
  teamId: string;
  members: TeamMember[];
  currentUserId: string | undefined;
  canManage: boolean;
  isLoading: boolean;
  isError: boolean;
  isFetching: boolean;
  onRefresh: () => void;
  onInvite: () => void;
}

function TeamMembersPanel({
  teamId,
  members,
  currentUserId,
  canManage,
  isLoading,
  isError,
  isFetching,
  onRefresh,
  onInvite,
}: TeamMembersPanelProps) {
  const { t } = useLingui();
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [roleMember, setRoleMember] = useState<TeamMember | null>(null);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);

  const filtered = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    if (!query) return members;
    return members.filter(
      (member) =>
        member.userEmail.toLowerCase().includes(query) ||
        `${member.userFirstName} ${member.userLastName}`.toLowerCase().includes(query),
    );
  }, [members, debouncedSearch]);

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
              <Trans>Members</Trans>
            </Text>
            {!isLoading && (
              <Badge variant="light" color="gray" size="sm" radius="sm">
                {members.length}
              </Badge>
            )}
          </Group>
          <Group gap="xs">
            <TextInput
              placeholder={t`Search by name or email…`}
              leftSection={<IconSearch size={14} />}
              value={search}
              onChange={(e) => setSearch(e.currentTarget.value)}
              size="xs"
              className={classes.searchInput}
              rightSection={search ? <CloseButton size="xs" onClick={() => setSearch("")} /> : null}
            />
            {canManage && (
              <Button leftSection={<IconPlus size={14} />} size="xs" onClick={onInvite}>
                <Trans>Invite</Trans>
              </Button>
            )}
            <Tooltip label={t`Refresh`} withArrow>
              <ActionIcon
                variant="subtle"
                color="gray"
                size="sm"
                onClick={onRefresh}
                loading={isFetching}
              >
                <IconRefresh size={15} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>

        {isError && (
          <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" m="md">
            <Trans>Could not load members.</Trans>{" "}
            <Text
              component="span"
              size="sm"
              c="red"
              className={classes.retryLink}
              onClick={onRefresh}
            >
              <Trans>Retry</Trans>
            </Text>
          </Alert>
        )}

        {isLoading ? (
          <Stack gap={0}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Box key={i} px="md" py="sm" className={classes.rowStatic}>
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
        ) : filtered.length === 0 ? (
          <Text size="sm" c="dimmed" px="md" py="lg" ta="center">
            {debouncedSearch ? (
              <Trans>No members match the search.</Trans>
            ) : (
              <Trans>No members found.</Trans>
            )}
          </Text>
        ) : (
          <Stack gap={0}>
            {filtered.map((member) => (
              <Box key={member.id} px="md" py="sm" className={classes.rowStatic}>
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" wrap="nowrap">
                    <Avatar
                      size={36}
                      radius="xl"
                      color={avatarColor(member.userEmail)}
                      variant="filled"
                    >
                      {initials(member.userFirstName, member.userLastName)}
                    </Avatar>
                    <Stack gap={1}>
                      <Text size="sm" fw={500} className={classes.lineTight}>
                        {member.userFirstName} {member.userLastName}
                        {member.userId === currentUserId && (
                          <Text component="span" size="xs" c="dimmed">
                            {" "}
                            <Trans>(you)</Trans>
                          </Text>
                        )}
                      </Text>
                      <Text size="xs" c="dimmed" className={classes.lineTight}>
                        {member.userEmail}
                      </Text>
                    </Stack>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    <Badge variant="light" color={roleColor(member.role)} size="xs" radius="sm">
                      {member.role}
                    </Badge>
                    <Text size="xs" c="dimmed">
                      {dayjs(member.createdAt).format("MMM D, YYYY")}
                    </Text>
                    {canManage && (
                      <Menu position="bottom-end" withArrow>
                        <Menu.Target>
                          <ActionIcon variant="subtle" color="gray" size="sm">
                            <IconDots size={15} />
                          </ActionIcon>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item
                            leftSection={<IconUserCog size={14} />}
                            onClick={() => setRoleMember(member)}
                          >
                            <Trans>Change role</Trans>
                          </Menu.Item>
                          <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={14} />}
                            disabled={member.userId === currentUserId}
                            onClick={() => setRemoveTarget(member)}
                          >
                            <Trans>Remove from team</Trans>
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    )}
                  </Group>
                </Group>
              </Box>
            ))}
          </Stack>
        )}
      </Paper>

      <ChangeTeamMemberRoleModal
        teamId={teamId}
        member={roleMember}
        opened={roleMember !== null}
        onClose={() => setRoleMember(null)}
      />
      <RemoveTeamMemberModal
        teamId={teamId}
        member={removeTarget}
        opened={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
      />
    </>
  );
}

// ─── Invitations panel ────────────────────────────────────────────────────────

interface TeamInvitationsPanelProps {
  teamId: string;
  canManage: boolean;
}

function TeamInvitationsPanel({ teamId, canManage }: TeamInvitationsPanelProps) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const { data: invitations = [], isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: ["teamInvitations", teamId],
    queryFn: () => teamApi.listInvitations(teamId),
    enabled: !!teamId,
  });

  const revokeMutation = useMutation({
    mutationFn: (invitationId: string) => teamApi.revokeInvitation(teamId, invitationId),
    onSuccess: () => {
      notifications.show({
        title: t`Invitation revoked`,
        message: t`The invitation has been revoked.`,
        color: "green",
        icon: <IconCheck size={16} />,
      });
      void queryClient.invalidateQueries({ queryKey: ["teamInvitations", teamId] });
    },
    onError: () => {
      notifications.show({
        title: t`Failed to revoke invitation`,
        message: t`Could not revoke the invitation. Please try again.`,
        color: "red",
        icon: <IconX size={16} />,
      });
    },
  });

  return (
    <Paper withBorder radius="md" className={classes.panel}>
      <Group justify="space-between" align="center" px="md" py="sm" className={classes.panelHeader}>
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
            <IconRefresh size={15} />
          </ActionIcon>
        </Tooltip>
      </Group>

      {isError && (
        <Alert icon={<IconAlertCircle size={16} />} color="red" variant="light" m="md">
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
            <Box key={i} px="md" py="sm" className={classes.rowStatic}>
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
          {invitations.map((invitation: TeamInvitation) => (
            <Box key={invitation.invitationId} px="md" py="sm" className={classes.rowStatic}>
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap">
                  <Box className={classes.mailCircle}>
                    <IconMail size={15} color="var(--mantine-color-violet-6)" />
                  </Box>
                  <Stack gap={1}>
                    <Text size="sm" fw={500} className={classes.lineTight}>
                      {invitation.email}
                    </Text>
                    <Text size="xs" c="dimmed" className={classes.lineTight}>
                      <Trans>Role</Trans>: {invitation.role} &middot; <Trans>Expires</Trans>{" "}
                      {dayjs(invitation.expiresAt).format("MMM D, YYYY")}
                    </Text>
                  </Stack>
                </Group>
                <Group gap="xs" wrap="nowrap">
                  <Badge variant="light" color="blue" size="sm" radius="sm">
                    {invitation.status}
                  </Badge>
                  {canManage && (
                    <Tooltip label={t`Revoke invitation`} withArrow>
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        size="sm"
                        loading={
                          revokeMutation.isPending &&
                          revokeMutation.variables === invitation.invitationId
                        }
                        onClick={() => revokeMutation.mutate(invitation.invitationId)}
                      >
                        <IconTrash size={15} />
                      </ActionIcon>
                    </Tooltip>
                  )}
                </Group>
              </Group>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

// ─── Create team modal ────────────────────────────────────────────────────────

function buildCreateTeamSchema() {
  return z.object({
    name: z
      .string()
      .min(1, t`Name is required`)
      .max(100, t`Name must not exceed 100 characters`),
    slug: z
      .string()
      .max(50, t`Slug must not exceed 50 characters`)
      .regex(/^[a-z0-9-]*$/, t`Slug must contain only lowercase letters, digits, and hyphens`),
  });
}

type CreateTeamFormValues = z.infer<ReturnType<typeof buildCreateTeamSchema>>;

interface CreateTeamModalProps {
  opened: boolean;
  onClose: () => void;
  onCreated: (team: Team) => void;
}

function CreateTeamModal({ opened, onClose, onCreated }: CreateTeamModalProps) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const form = useForm<CreateTeamFormValues>({
    initialValues: { name: "", slug: "" },
    validate: (values) => validateWithZod(buildCreateTeamSchema(), values),
  });

  const mutation = useMutation({
    mutationFn: (values: CreateTeamFormValues) =>
      teamApi.createTeam({
        name: values.name.trim(),
        ...(values.slug.trim() ? { slug: values.slug.trim() } : {}),
      }),
    onSuccess: (team) => {
      notifications.show({
        title: t`Team created`,
        message: t`Team "${team.name}" is ready.`,
        color: "green",
        icon: <IconCheck size={16} />,
      });
      void queryClient.invalidateQueries({ queryKey: ["teams"] });
      onCreated(team);
      handleClose();
    },
    onError: () => {
      notifications.show({
        title: t`Failed to create team`,
        message: t`Could not create the team. Please try again.`,
        color: "red",
        icon: <IconX size={16} />,
      });
    },
  });

  const handleSubmit = form.onSubmit((values) => mutation.mutate(values));

  function handleClose() {
    form.reset();
    mutation.reset();
    onClose();
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Text fw={600} size="md">
          <Trans>Create team</Trans>
        </Text>
      }
      size="sm"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput
            label={t`Team name`}
            placeholder={t`e.g. Platform Squad`}
            {...form.getInputProps("name")}
          />
          <TextInput
            label={t`Slug`}
            placeholder={t`platform-squad`}
            description={t`Optional. Lowercase letters, digits, and hyphens only.`}
            {...form.getInputProps("slug")}
          />

          <Group justify="flex-end" gap="sm">
            <Button
              variant="subtle"
              color="gray"
              onClick={handleClose}
              disabled={mutation.isPending}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              <Trans>Create</Trans>
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

// ─── Send invitation modal ────────────────────────────────────────────────────

function buildSendTeamInvitationSchema() {
  return z.object({
    email: z.string().email(t`Must be a valid email address`),
    role: z.enum(["ADMIN", "MEMBER"]),
  });
}

type SendTeamInvitationFormValues = z.infer<ReturnType<typeof buildSendTeamInvitationSchema>>;

interface SendTeamInvitationModalProps {
  teamId: string;
  opened: boolean;
  onClose: () => void;
}

function SendTeamInvitationModal({ teamId, opened, onClose }: SendTeamInvitationModalProps) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const form = useForm<SendTeamInvitationFormValues>({
    initialValues: { email: "", role: "MEMBER" },
    validate: (values) => validateWithZod(buildSendTeamInvitationSchema(), values),
  });

  const mutation = useMutation({
    mutationFn: (values: SendTeamInvitationFormValues) =>
      teamApi.sendInvitation(teamId, { email: values.email.trim(), role: values.role }),
    onSuccess: (invitation) => {
      notifications.show({
        title: t`Invitation sent`,
        message: t`Invitation sent to ${invitation.email}.`,
        color: "green",
        icon: <IconCheck size={16} />,
      });
      void queryClient.invalidateQueries({ queryKey: ["teamInvitations", teamId] });
      handleClose();
    },
    onError: () => {
      notifications.show({
        title: t`Failed to send invitation`,
        message: t`Could not send the invitation. The user may already be a member.`,
        color: "red",
        icon: <IconX size={16} />,
      });
    },
  });

  const handleSubmit = form.onSubmit((values) => mutation.mutate(values));

  function handleClose() {
    form.reset();
    mutation.reset();
    onClose();
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Text fw={600} size="md">
          <Trans>Invite member</Trans>
        </Text>
      }
      size="sm"
      centered
    >
      <form onSubmit={handleSubmit}>
        <Stack gap="md">
          <TextInput
            label={t`Email address`}
            placeholder={t`colleague@example.com`}
            type="email"
            {...form.getInputProps("email")}
          />

          <Select
            label={t`Role`}
            data={[
              { value: "MEMBER", label: t`Member` },
              { value: "ADMIN", label: t`Admin` },
            ]}
            description={t`OWNER cannot be granted via invitation`}
            {...form.getInputProps("role")}
          />

          <Group justify="flex-end" gap="sm">
            <Button
              variant="subtle"
              color="gray"
              onClick={handleClose}
              disabled={mutation.isPending}
            >
              <Trans>Cancel</Trans>
            </Button>
            <Button type="submit" loading={mutation.isPending}>
              <Trans>Send invitation</Trans>
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

// ─── Change role / remove modals ──────────────────────────────────────────────

interface ChangeTeamMemberRoleModalProps {
  teamId: string;
  member: TeamMember | null;
  opened: boolean;
  onClose: () => void;
}

function ChangeTeamMemberRoleModal({
  teamId,
  member,
  opened,
  onClose,
}: ChangeTeamMemberRoleModalProps) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const form = useForm<{ role: TeamRole }>({ initialValues: { role: "MEMBER" } });

  useEffect(() => {
    if (opened && member) {
      form.setValues({ role: member.role });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opened, member]);

  const displayName = member ? `${member.userFirstName} ${member.userLastName}`.trim() : "";

  const mutation = useMutation({
    mutationFn: (role: TeamRole) =>
      teamApi.updateMemberRole(teamId, member?.userId ?? "", { role }),
    onSuccess: () => {
      notifications.show({
        title: t`Role updated`,
        message: t`Role updated for ${displayName}.`,
        color: "green",
        icon: <IconCheck size={16} />,
      });
      void queryClient.invalidateQueries({ queryKey: ["team", teamId] });
      handleClose();
    },
    onError: () => {
      notifications.show({
        title: t`Failed to update role`,
        message: t`Could not update the role. You may not have permission, or this is the last owner.`,
        color: "red",
        icon: <IconX size={16} />,
      });
    },
  });

  function handleClose() {
    form.reset();
    mutation.reset();
    onClose();
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Stack gap={2}>
          <Text fw={600} size="md">
            <Trans>Change member role</Trans>
          </Text>
          {member && (
            <Text size="xs" c="dimmed">
              {displayName} &middot; {member.userEmail}
            </Text>
          )}
        </Stack>
      }
      size="md"
      centered
    >
      <Stack gap="md">
        <Radio.Group
          value={form.values.role}
          onChange={(value) => form.setFieldValue("role", value as TeamRole)}
          label={t`Select role`}
        >
          <Stack mt="xs">
            <Radio value="OWNER" label={t`Owner`} />
            <Radio value="ADMIN" label={t`Admin`} />
            <Radio value="MEMBER" label={t`Member`} />
          </Stack>
        </Radio.Group>

        <Divider />

        <Group justify="flex-end" gap="sm">
          <Button variant="subtle" color="gray" onClick={handleClose} disabled={mutation.isPending}>
            <Trans>Cancel</Trans>
          </Button>
          <Button
            color="blue"
            loading={mutation.isPending}
            onClick={() => mutation.mutate(form.values.role)}
          >
            <Trans>Save</Trans>
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

interface RemoveTeamMemberModalProps {
  teamId: string;
  member: TeamMember | null;
  opened: boolean;
  onClose: () => void;
}

function RemoveTeamMemberModal({ teamId, member, opened, onClose }: RemoveTeamMemberModalProps) {
  const { t } = useLingui();
  const queryClient = useQueryClient();

  const displayName = member ? `${member.userFirstName} ${member.userLastName}`.trim() : "";

  const mutation = useMutation({
    mutationFn: () => teamApi.removeMember(teamId, member?.userId ?? ""),
    onSuccess: () => {
      notifications.show({
        title: t`Member removed`,
        message: t`${displayName} was removed from the team.`,
        color: "green",
        icon: <IconCheck size={16} />,
      });
      void queryClient.invalidateQueries({ queryKey: ["team", teamId] });
      handleClose();
    },
    onError: () => {
      notifications.show({
        title: t`Failed to remove member`,
        message: t`Could not remove the member. You may not have permission, or this is the last owner.`,
        color: "red",
        icon: <IconX size={16} />,
      });
    },
  });

  function handleClose() {
    mutation.reset();
    onClose();
  }

  return (
    <Modal
      opened={opened}
      onClose={handleClose}
      title={
        <Text fw={600} size="md">
          <Trans>Remove team member</Trans>
        </Text>
      }
      size="md"
      centered
    >
      <Stack gap="md">
        <Text size="sm">
          <Trans>
            Remove {displayName} from this team? They will lose access immediately.
          </Trans>
        </Text>

        <Group justify="flex-end" gap="sm">
          <Button variant="subtle" color="gray" onClick={handleClose} disabled={mutation.isPending}>
            <Trans>Cancel</Trans>
          </Button>
          <Button
            color="red"
            loading={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            <Trans>Remove</Trans>
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function TeamPage() {
  const { t } = useLingui();
  const { payload } = useSession();
  const userId = payload?.user_id;

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [createOpened, { open: openCreate, close: closeCreate }] = useDisclosure(false);

  const teamsQuery = useQuery({
    queryKey: ["teams"],
    queryFn: () => teamApi.listMyTeams(),
  });

  const teams = teamsQuery.data ?? [];

  // Select the first team automatically once the list has loaded.
  useEffect(() => {
    if (!selectedTeamId && teams.length > 0) {
      setSelectedTeamId(teams[0].id);
    }
  }, [teams, selectedTeamId]);

  return (
    <Container size="xl" py={0}>
      <PageTitle segments={[t`Team`]} />

      <PageHeader
        title={<Trans>Team</Trans>}
        breadcrumbs={[{ label: <Trans>Home</Trans>, to: "/" }, { label: <Trans>Team</Trans> }]}
        toolbar={
          <Button leftSection={<IconPlus size={16} />} size="sm" onClick={openCreate}>
            <Trans>New team</Trans>
          </Button>
        }
      />

      <Stack gap="md">
        <TeamsPanel
          teams={teams}
          isLoading={teamsQuery.isLoading}
          isError={teamsQuery.isError}
          isFetching={teamsQuery.isFetching}
          isSuccess={teamsQuery.isSuccess}
          onRefresh={() => void teamsQuery.refetch()}
          selectedTeamId={selectedTeamId}
          onSelect={setSelectedTeamId}
        />

        {selectedTeamId && <TeamDetails teamId={selectedTeamId} currentUserId={userId} />}
      </Stack>

      <CreateTeamModal
        opened={createOpened}
        onClose={closeCreate}
        onCreated={(team) => setSelectedTeamId(team.id)}
      />
    </Container>
  );
}
