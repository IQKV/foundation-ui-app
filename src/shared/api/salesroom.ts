import { httpClient } from "./http-client";

export interface BoardCountResponse {
  status: string | null;
  total: number;
}

export interface BoardResponse {
  id: string;
  slug: string;
  shareToken: string | null;
  title: string;
  status: string;
  eventContext: string | null;
  branding: string | null;
  formFields: string | null;
  selectedVenueId: string | null;
  createdBy: string;
  sharedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BoardListResponse {
  items: BoardResponse[];
  totalElements: number;
}

export interface ListBoardsParams {
  venueId?: string;
  status?: string;
  limit?: number;
  offset?: number;
}

export const salesroomApi = {
  /** Counts all boards in the resolved tenant schema, optionally filtered by status. */
  getBoardCount: (status?: string): Promise<BoardCountResponse> =>
    httpClient
      .get<BoardCountResponse>("/v1/salesroom/boards/count", {
        params: status ? { status } : undefined,
      })
      .then((r) => r.data),

  /**
   * Lists boards, most recently updated first. Pass `venueId` to get every board in the
   * tenant that features that catalog venue (the caller's own boards otherwise).
   */
  listBoards: (params?: ListBoardsParams): Promise<BoardListResponse> =>
    httpClient.get<BoardListResponse>("/v1/salesroom/boards", { params }).then((r) => r.data),
};
