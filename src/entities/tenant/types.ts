export type TenantStatus = "ACTIVE" | "SUSPENDED" | "DELETED";

export interface Tenant {
  id: string;
  tenantKey: string;
  name: string;
  displayName: string | null;
  status: TenantStatus;
  isPersonal: boolean;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string;
  streetAddress: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  country: string | null;
  businessRegistrationNumber: string | null;
  website: string | null;
  email: string | null;
  timezone: string;
  currency: string;
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export interface CreateTenantRequest {
  name: string;
}

export interface CreateTenantResponse {
  id: string;
  tenantKey: string;
  name: string;
  status: TenantStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateTenantRequest {
  name: string;
}

export interface UpdateTenantStatusRequest {
  status: TenantStatus;
}

export interface UpdateTenantProfileRequest {
  displayName?: string | null;
  streetAddress?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
  businessRegistrationNumber?: string | null;
  website?: string | null;
  email?: string | null;
  timezone?: string | null;
  currency?: string | null;
}
