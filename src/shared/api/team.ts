import { httpClient } from "./http-client";
import type {
  Team,
  TeamWithMembers,
  TeamMember,
  TeamInvitation,
  CreateTeamRequest,
  UpdateTeamRequest,
  SendTeamInvitationRequest,
  UpdateTeamMemberRoleRequest,
} from "@/entities/team";

// Re-export entity types so consumers can import them from "@/shared/api".
export type {
  Team,
  TeamRole,
  TeamStatus,
  TeamMember,
  TeamMemberStatus,
  TeamWithMembers,
  TeamInvitation,
  TeamInvitationStatus,
  CreateTeamRequest,
  UpdateTeamRequest,
  SendTeamInvitationRequest,
  UpdateTeamMemberRoleRequest,
} from "@/entities/team";

// ─── Teams ────────────────────────────────────────────────────────────────────
// Endpoints live at /v1/iam/teams — teams are platform-workspace scoped, so the
// active JWT tenant context is used; no X-Tenant-ID header is required.

export const teamApi = {
  /** List teams the caller is an active member of. */
  listMyTeams: () => httpClient.get<Team[]>("/v1/iam/teams").then((r) => r.data),

  /** Create a team — caller is automatically added as OWNER. */
  createTeam: (data: CreateTeamRequest) =>
    httpClient.post<Team>("/v1/iam/teams", data).then((r) => r.data),

  /** Get team details with the full active member list. */
  getTeam: (teamId: string) =>
    httpClient.get<TeamWithMembers>(`/v1/iam/teams/${teamId}`).then((r) => r.data),

  /** Update team name or status (OWNER or ADMIN only). */
  updateTeam: (teamId: string, data: UpdateTeamRequest) =>
    httpClient.patch<Team>(`/v1/iam/teams/${teamId}`, data).then((r) => r.data),

  /** List active team members. */
  listMembers: (teamId: string) =>
    httpClient.get<TeamMember[]>(`/v1/iam/teams/${teamId}/members`).then((r) => r.data),

  /** Remove a member (OWNER or ADMIN only; last-OWNER guard enforced). */
  removeMember: (teamId: string, userId: string): Promise<void> =>
    httpClient.delete(`/v1/iam/teams/${teamId}/members/${userId}`).then(() => undefined),

  /** Change a member's role (OWNER or ADMIN only). */
  updateMemberRole: (teamId: string, userId: string, data: UpdateTeamMemberRoleRequest) =>
    httpClient.patch(`/v1/iam/teams/${teamId}/members/${userId}`, data),

  /** Send a team invitation (OWNER or ADMIN only). */
  sendInvitation: (teamId: string, data: SendTeamInvitationRequest) =>
    httpClient.post<TeamInvitation>(`/v1/iam/teams/${teamId}/invitations`, data).then((r) => r.data),

  /** List pending team invitations. */
  listInvitations: (teamId: string) =>
    httpClient.get<TeamInvitation[]>(`/v1/iam/teams/${teamId}/invitations`).then((r) => r.data),

  /** Revoke a pending invitation (inviter, OWNER, or ADMIN). */
  revokeInvitation: (teamId: string, invitationId: string): Promise<void> =>
    httpClient
      .delete(`/v1/iam/teams/${teamId}/invitations/${invitationId}`)
      .then(() => undefined),
};
