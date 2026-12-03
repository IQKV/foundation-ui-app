import { httpClient } from "./http-client";

export interface BoardCountResponse {
  status: string | null;
  total: number;
}

export const salesroomApi = {
  /** Counts all boards in the resolved tenant schema, optionally filtered by status. */
  getBoardCount: (status?: string): Promise<BoardCountResponse> =>
    httpClient
      .get<BoardCountResponse>("/v1/salesroom/boards/count", {
        params: status ? { status } : undefined,
      })
      .then((r) => r.data),
};
