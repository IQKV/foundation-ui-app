// Side-effect import: registers request/response interceptors on httpClient.
// Must be imported once at app bootstrap (see src/main.tsx).
import "./auth-interceptor";

export { httpClient } from "./http-client";

// ─── IAM ──────────────────────────────────────────────────────────────────────

export { iamApi, localesApi, notificationApi } from "./iam";
export type { IamLocale, SortDirection } from "./iam";

// Entity types — re-exported via the iam module shim for backward compatibility.
export type {
  UserProfile,
  UserStatus,
  UpdateProfileRequest,
  AvatarUploadInitResponse,
  AvatarConfirmRequest,
  AvatarResponse,
  UserMembership,
  MemberStatus,
  TenantMember,
  ListMembersParams,
  UpdateMemberAuthoritiesRequest,
  MemberAuthoritiesResponse,
  BanUserRequest,
  BanResponse,
  UserSignupSeriesPoint,
  TenantUserStatsResponse,
  TenantUserStatsParams,
  UserPublicProfile,
} from "./iam";

export type {
  Tenant,
  TenantStatus,
  CreateTenantRequest,
  CreateTenantResponse,
  UpdateTenantRequest,
  UpdateTenantStatusRequest,
  UpdateTenantProfileRequest,
  TenantSsoConfigResponse,
  TenantSsoConfigRequest,
} from "./iam";

export type {
  Invitation,
  InvitationStatus,
  InvitationAuthority,
  InvitationPreview,
  SendInvitationRequest,
  AcceptInvitationRequest,
  AcceptInvitationResponse,
} from "./iam";

export type {
  UserNotification,
  UserNotificationListResponse,
  UnreadCountResponse,
  NotificationPatchRequest,
} from "./iam";

export type { PagedResponse } from "./iam";

// ─── Teams ────────────────────────────────────────────────────────────────────

export { teamApi } from "./team";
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
} from "./team";

// ─── CMS ──────────────────────────────────────────────────────────────────────

export { cmsApi } from "./cms";
export type {
  CmsPage,
  CmsPageStatus,
  CmsPageSummary,
  CmsPageSummaryListResponse,
  CmsPageTranslation,
  CmsPageTranslationRequest,
  CmsPageHierarchyItem,
  CreateCmsPageRequest,
  UpdateCmsPageRequest,
  ListCmsPageParams,
} from "./cms";

// ─── Catalog (tenant venues) ──────────────────────────────────────────────────

export {
  catalogApi,
  venueAssetApi,
  venueAssetImportApi,
  uploadFileToPresignedUrl,
  venueChatApi,
  venueSmartNoteApi,
} from "./catalog";
export type {
  Venue,
  VenueListResponse,
  ListVenueParams,
  VenueVisibility,
  VenueShare,
  VenueShareRole,
  VenueShareListResponse,
  VenueShareRequest,
  VenueAssetPublic,
  VenueAssetListResponse,
  VenueAsset,
  VenueAssetFullListResponse,
  VenueAssetPreviewUrlResponse,
  VenueAssetImportStatus,
  VenueTextContent,
  VenueTextContentListResponse,
  VenueWriteRequest,
  VenuePatchRequest,
  SemanticSearchResult,
  SemanticSearchFilters,
  SemanticSearchResponse,
  SemanticSearchParams,
  VenueAssetCountResponse,
  VenueTextContentCountResponse,
  InitiateAssetUploadRequest,
  InitiateAssetUploadResponse,
  ConfirmAssetUploadRequest,
  VenueAssetResponse,
  VenueAssetImportResponse,
  VenueChatSource,
  VenueChatSendRequest,
  VenueChatResponse,
  VenueChatSession,
  VenueChatSessionListResponse,
  VenueChatMessage,
  VenueChatMessageListResponse,
  VenueSmartNote,
  VenueSmartNoteListResponse,
  VenueSmartNoteCreateRequest,
  VenueSmartNotePatchRequest,
} from "./catalog";

// ─── Auth ─────────────────────────────────────────────────────────────────────

export { authApi } from "./auth";
export type {
  SignInRequest,
  SignInResponse,
  TenantMembershipSummary,
  TenantExchangeRequest,
  SignupStatusResponse,
  ProvisioningStatus,
  MagicLinkInitiateRequest,
  MagicLinkExchangeRequest,
  MagicLinkResponse,
} from "./auth";

// ─── OAuth2 / OIDC ────────────────────────────────────────────────────────────

export { oauth2Api, buildOAuth2AuthorizeUrl, resolveApiUrl } from "./oauth2";
export type {
  OAuth2EnabledProvidersResponse,
  OAuth2LinkedIdentity,
  OAuth2AuthorizationUrlResponse,
} from "./oauth2";

// ─── Password reset ───────────────────────────────────────────────────────────

export { passwordResetApi } from "./password-reset";
export type { ForgotPasswordRequest, ResetPasswordRequest } from "./password-reset";

// ─── Signup ───────────────────────────────────────────────────────────────────

export { signupApi } from "./signup";
export type { RegisterUserRequest, SignupResponse } from "./signup";

// ─── Billing ─────────────────────────────────────────────────────────────────

export { billingApi } from "./billing";
export type {
  Plan,
  PricingModel,
  PlanFeature,
  PlanEntitlement,
  MeterAllowance,
  SubscriptionResponse,
  EntitlementsResponse,
  BillingSettingsResponse,
  RefundResponse,
  CreateCheckoutSessionRequest,
  CheckoutSessionResponse,
  PortalSessionResponse,
  CreateBillingSettingsRequest,
  UpdateBillingSettingsRequest,
  SubjectUsage,
  UsageEntry,
  UsageMetricUnit,
  UsageSubjectType,
} from "./billing";

// ─── Salesroom ────────────────────────────────────────────────────────────────

export { salesroomApi } from "./salesroom";
export type {
  BoardCountResponse,
  BoardResponse,
  BoardListResponse,
  ListBoardsParams,
} from "./salesroom";
