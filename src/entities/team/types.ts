export type TeamRole = "OWNER" | "ADMIN" | "MEMBER";
export type TeamStatus = "ACTIVE" | "ARCHIVED";
export type TeamMemberStatus = "ACTIVE" | "REMOVED";
export type TeamInvitationStatus = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

export interface Team {
  id: string;
  name: string;
  slug: string | null;
  status: TeamStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  userEmail: string;
  userFirstName: string;
  userLastName: string;
  role: TeamRole;
  status: TeamMemberStatus;
  createdAt: string;
}

export interface TeamWithMembers extends Team {
  members: TeamMember[];
}

export interface TeamInvitation {
  invitationId: string;
  teamId: string;
  teamName: string;
  email: string;
  role: TeamRole;
  status: TeamInvitationStatus;
  expiresAt: string;
  createdAt: string;
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export interface CreateTeamRequest {
  name: string;
  slug?: string;
}

export interface UpdateTeamRequest {
  name?: string;
  status?: TeamStatus;
}

/** OWNER cannot be granted via invitation — only ADMIN or MEMBER. */
export interface SendTeamInvitationRequest {
  email: string;
  role?: "ADMIN" | "MEMBER";
}

export interface UpdateTeamMemberRoleRequest {
  role: TeamRole;
}
