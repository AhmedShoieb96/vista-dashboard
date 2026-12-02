import {
  AdminUser,
  Trip,
  Group,
  GroupMember,
  GroupJoinCredentials,
  ScheduleItem,
  User,
  TourGuide,
  FeatureDefinition,
  UserFeatureLimit,
  UserFeatureUsage,
  PaginatedResponse,
  Reel,
  ModerationReport,
  ResolveReportPayload,
} from "@/types";

const PROXY_BASE = "/api/proxy";

class ApiClient {
  private xsrfToken: string = "";

  private getCookie(name: string): string | null {
    if (typeof document === "undefined") return null;
    const match = document.cookie.match(new RegExp("(^|;\\s*)(" + name + ")=([^;]*)"));
    return match ? decodeURIComponent(match[3]) : null;
  }

  private async request<T = any>(
    path: string,
    options: RequestInit = {}
  ): Promise<{ data: T; error?: string; status: number }> {
    const url = `${PROXY_BASE}${path}`;
    const token = this.xsrfToken || this.getCookie("XSRF-TOKEN") || "";

    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers["X-XSRF-TOKEN"] = token;
    }

    if (options.body && typeof options.body === "string" && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }

    try {
      const res = await fetch(url, {
        ...options,
        headers,
        credentials: "include",
      });

      // Update XSRF token if found in cookie
      const newXSRF = this.getCookie("XSRF-TOKEN");
      if (newXSRF) this.xsrfToken = newXSRF;

      let json: any = null;
      const text = await res.text();
      try {
        json = text ? JSON.parse(text) : null;
      } catch {
        json = text;
      }

      if (!res.ok) {
        const errorMsg =
          json?.message ||
          json?.error ||
          (typeof json === "string" ? json : `HTTP Error ${res.status}`);
        return { data: json, error: errorMsg, status: res.status };
      }

      return { data: json, status: res.status };
    } catch (err: any) {
      return {
        data: null as any,
        error: err.message || "Network request failed",
        status: 0,
      };
    }
  }

  // --- Auth ---
  async getCsrfCookie(): Promise<boolean> {
    const res = await this.request("/sanctum/csrf-cookie", { method: "GET" });
    return res.status === 200 || res.status === 204;
  }

  async login(email: string, password: string): Promise<{ data?: AdminUser; error?: string }> {
    await this.getCsrfCookie();
    const res = await this.request<{ data: AdminUser }>("/api/admin/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (res.error) {
      return { error: res.error };
    }
    return { data: res.data?.data };
  }

  async getMe(): Promise<{ data?: AdminUser; error?: string }> {
    const res = await this.request<{ data: AdminUser }>("/api/admin/v1/auth/me", {
      method: "GET",
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async logout(): Promise<void> {
    await this.request("/api/admin/v1/auth/logout", { method: "POST" });
  }

  // --- Health ---
  async checkHealth(): Promise<{ status: string; ok: boolean; responseTimeMs: number }> {
    const start = Date.now();
    try {
      const res = await fetch(`${PROXY_BASE}/up`, { cache: "no-store" });
      const duration = Date.now() - start;
      return { status: res.status === 200 ? "healthy" : "down", ok: res.status === 200, responseTimeMs: duration };
    } catch {
      return { status: "unreachable", ok: false, responseTimeMs: Date.now() - start };
    }
  }

  // --- Trips ---
  async getTrips(): Promise<Trip[]> {
    const res = await this.request<Trip[] | { data: Trip[] }>("/api/admin/v1/trips", { method: "GET" });
    if (!res.data) return [];
    return Array.isArray(res.data) ? res.data : (res.data as any).data || [];
  }

  async getTrip(id: string): Promise<Trip | null> {
    const res = await this.request<{ data: Trip }>(`/api/admin/v1/trips/${id}`, { method: "GET" });
    return res.data?.data || null;
  }

  async createTrip(payload: {
    title: string;
    description?: string;
    country: string;
    start_date: string;
    end_date: string;
    status: string;
    timezone: string;
    primary_tour_guide_id?: string;
    cities: Array<{ name: string }>;
  }): Promise<{ data?: Trip; error?: string }> {
    const res = await this.request<{ data: Trip }>("/api/admin/v1/trips", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async updateTrip(
    id: string,
    payload: {
      title?: string;
      description?: string;
      cities?: Array<{ name: string }>;
      start_date?: string;
      end_date?: string;
    }
  ): Promise<{ data?: Trip; error?: string }> {
    const res = await this.request<{ data: Trip }>(`/api/admin/v1/trips/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async updateTripStatus(id: string, status: string): Promise<{ data?: Trip; error?: string }> {
    const res = await this.request<{ data: Trip }>(`/api/admin/v1/trips/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async deleteTrip(id: string): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/trips/${id}`, { method: "DELETE" });
    if (res.error) return { error: res.error };
    return {};
  }

  // --- Groups ---
  async getTripGroups(tripId: string): Promise<Group[]> {
    const res = await this.request<Group[] | { data: Group[] }>(`/api/admin/v1/trips/${tripId}/groups`, {
      method: "GET",
    });
    if (!res.data) return [];
    return Array.isArray(res.data) ? res.data : (res.data as any).data || [];
  }

  async createAdminGroup(
    tripId: string,
    payload: { name: string; description?: string; max_members: number }
  ): Promise<{ data?: Group; error?: string }> {
    const res = await this.request<{ data: Group }>(`/api/admin/v1/trips/${tripId}/groups`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async getGroup(groupId: string): Promise<Group | null> {
    const res = await this.request<{ data: Group }>(`/api/admin/v1/groups/${groupId}`, { method: "GET" });
    return res.data?.data || null;
  }

  async updateGroup(
    groupId: string,
    payload: { name: string; description?: string; max_members?: number }
  ): Promise<{ data?: Group; error?: string }> {
    const res = await this.request<{ data: Group }>(`/api/admin/v1/groups/${groupId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async deleteGroup(groupId: string): Promise<{ error?: string; status: number }> {
    const res = await this.request(`/api/admin/v1/groups/${groupId}`, { method: "DELETE" });
    if (res.error) return { error: res.error, status: res.status };
    return { status: res.status };
  }

  async getGroupMembers(groupId: string): Promise<GroupMember[]> {
    const res = await this.request<GroupMember[] | { data: GroupMember[] }>(
      `/api/admin/v1/groups/${groupId}/members`,
      { method: "GET" }
    );
    if (!res.data) return [];
    return Array.isArray(res.data) ? res.data : (res.data as any).data || [];
  }

  async removeGroupMember(groupId: string, memberPublicId: string): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/groups/${groupId}/members/${memberPublicId}`, {
      method: "DELETE",
    });
    if (res.error) return { error: res.error };
    return {};
  }

  async inviteUserToGroup(groupId: string, userPublicId: string): Promise<{ data?: any; error?: string }> {
    const res = await this.request(`/api/admin/v1/groups/${groupId}/invitations`, {
      method: "POST",
      body: JSON.stringify({ user_public_id: userPublicId }),
    });
    if (res.error) return { error: res.error };
    return { data: res.data };
  }

  async getGroupJoinCredentials(groupId: string): Promise<GroupJoinCredentials | null> {
    const res = await this.request<{ data: GroupJoinCredentials }>(
      `/api/admin/v1/groups/${groupId}/join-credentials`,
      { method: "GET" }
    );
    return res.data?.data || null;
  }

  async rotateGroupJoinCredentials(groupId: string): Promise<GroupJoinCredentials | null> {
    const res = await this.request<{ data: GroupJoinCredentials }>(
      `/api/admin/v1/groups/${groupId}/join-credentials/rotate`,
      { method: "POST" }
    );
    return res.data?.data || null;
  }

  async transferGroupOwnership(groupId: string, newOwnerPublicId: string): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/groups/${groupId}/transfer-ownership`, {
      method: "POST",
      body: JSON.stringify({ new_owner_public_id: newOwnerPublicId }),
    });
    if (res.error) return { error: res.error };
    return {};
  }

  // --- Schedules ---
  async getGroupSchedule(groupId: string): Promise<ScheduleItem[]> {
    const res = await this.request<ScheduleItem[] | { data: ScheduleItem[] }>(
      `/api/admin/v1/groups/${groupId}/schedule`,
      { method: "GET" }
    );
    if (!res.data) return [];
    return Array.isArray(res.data) ? res.data : (res.data as any).data || [];
  }

  async createScheduleItem(
    groupId: string,
    payload: {
      title: string;
      description?: string;
      starts_at: string;
      ends_at: string;
      location_name?: string;
      sort_order?: number;
    }
  ): Promise<{ data?: ScheduleItem; error?: string }> {
    const res = await this.request<{ data: ScheduleItem }>(`/api/admin/v1/groups/${groupId}/schedule`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async updateScheduleItem(
    groupId: string,
    scheduleId: string,
    payload: Partial<{
      title: string;
      description: string;
      starts_at: string;
      ends_at: string;
      location_name: string;
      sort_order: number;
    }>
  ): Promise<{ data?: ScheduleItem; error?: string }> {
    const res = await this.request<{ data: ScheduleItem }>(
      `/api/admin/v1/groups/${groupId}/schedule/${scheduleId}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async deleteScheduleItem(groupId: string, scheduleId: string): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/groups/${groupId}/schedule/${scheduleId}`, {
      method: "DELETE",
    });
    if (res.error) return { error: res.error };
    return {};
  }

  // --- Users ---
  async getUsers(params: {
    page?: number;
    search?: string;
    role?: string;
    status?: string;
    profile_completed?: string;
  } = {}): Promise<PaginatedResponse<User> | null> {
    const q = new URLSearchParams();
    if (params.page) q.set("page", params.page.toString());
    if (params.search) q.set("search", params.search);
    if (params.role) q.set("role", params.role);
    if (params.status) q.set("status", params.status);
    if (params.profile_completed) q.set("profile_completed", params.profile_completed);
    q.set("per_page", "15");

    const res = await this.request<PaginatedResponse<User>>(`/api/admin/v1/users?${q.toString()}`, {
      method: "GET",
    });
    return res.data || null;
  }

  async getUser(publicId: string): Promise<User | null> {
    const res = await this.request<{ data: User }>(`/api/admin/v1/users/${publicId}`, { method: "GET" });
    return res.data?.data || null;
  }

  async getUserFeatureLimits(userPublicId: string): Promise<UserFeatureLimit[]> {
    const res = await this.request<any>(
      `/api/admin/v1/users/${userPublicId}/feature-limits`,
      { method: "GET" }
    );
    const raw = res.data?.data || res.data || {};
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "object") {
      return Object.entries(raw).map(([key, val]: [string, any]) => ({
        key,
        name: val?.name || key,
        mode: val?.limit_source || val?.mode || "inherit",
        daily_limit: val?.limit ?? val?.daily_limit ?? null,
        effective_limit: val?.limit ?? val?.effective_limit ?? null,
        is_unlimited: !!val?.unlimited,
        used: val?.used ?? 0,
        remaining: val?.remaining ?? null,
      }));
    }
    return [];
  }

  async setUserFeatureLimit(
    userPublicId: string,
    featureKey: string,
    payload: { mode: "inherit" | "unlimited" | "custom"; daily_limit?: number }
  ): Promise<{ error?: string }> {
    const res = await this.request(
      `/api/admin/v1/users/${userPublicId}/feature-limits/${featureKey}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
    if (res.error) return { error: res.error };
    return {};
  }

  async getUserFeatureUsage(userPublicId: string): Promise<UserFeatureUsage[]> {
    const res = await this.request<any>(
      `/api/admin/v1/users/${userPublicId}/feature-usage`,
      { method: "GET" }
    );
    const raw = res.data?.data || res.data || {};
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "object") {
      return Object.entries(raw).map(([key, val]: [string, any]) => ({
        key,
        current_day_usage: val?.used ?? val?.current_day_usage ?? 0,
        remaining_quota: val?.remaining ?? val?.remaining_quota ?? null,
      }));
    }
    return [];
  }

  // --- Tour Guides ---
  async getTourGuides(params: { status?: string; available?: string; page?: number } = {}): Promise<PaginatedResponse<TourGuide> | null> {
    const q = new URLSearchParams();
    if (params.status) q.set("status", params.status);
    if (params.available !== undefined) q.set("available", params.available);
    if (params.page) q.set("page", params.page.toString());
    q.set("per_page", "15");

    const res = await this.request<PaginatedResponse<TourGuide>>(
      `/api/admin/v1/tour-guides?${q.toString()}`,
      { method: "GET" }
    );
    return res.data || null;
  }

  async getTourGuide(id: string): Promise<TourGuide | null> {
    const res = await this.request<{ data: TourGuide }>(`/api/admin/v1/tour-guides/${id}`, { method: "GET" });
    return res.data?.data || null;
  }

  async reviewTourGuide(id: string, status: "approved" | "rejected"): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/tour-guides/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    if (res.error) return { error: res.error };
    return {};
  }

  // --- Features & Quotas ---
  async getFeatures(): Promise<FeatureDefinition[]> {
    const res = await this.request<{ data: FeatureDefinition[] }>("/api/admin/v1/features", { method: "GET" });
    return res.data?.data || [];
  }

  async updateFeatureDefault(
    featureKey: string,
    payload: { daily_limit?: number | null; enabled?: boolean }
  ): Promise<{ error?: string }> {
    const res = await this.request(`/api/admin/v1/features/${featureKey}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    if (res.error) return { error: res.error };
    return {};
  }

  // --- Reels moderation ---
  async getReels(params: { page?: number; cursor?: string; status?: string; search?: string } = {}): Promise<ListResult<Reel>> {
    const q = new URLSearchParams();
    if (params.page) q.set("page", params.page.toString());
    if (params.cursor) q.set("cursor", params.cursor);
    if (params.status) q.set("status", params.status);
    if (params.search) q.set("search", params.search);
    const qs = q.toString();
    const res = await this.request<any>(`/api/admin/v1/reels${qs ? `?${qs}` : ""}`, { method: "GET" });
    return normalizeList<Reel>(res);
  }

  async getReel(reelId: string): Promise<Reel | null> {
    const res = await this.request<{ data: Reel }>(`/api/admin/v1/reels/${reelId}`, { method: "GET" });
    return res.data?.data || null;
  }

  async hideReel(reelId: string, reason: string): Promise<{ data?: Reel; error?: string }> {
    const res = await this.request<{ data: Reel }>(`/api/admin/v1/reels/${reelId}/hide`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  async unhideReel(reelId: string): Promise<{ data?: Reel; error?: string }> {
    const res = await this.request<{ data: Reel }>(`/api/admin/v1/reels/${reelId}/unhide`, { method: "POST" });
    if (res.error) return { error: res.error };
    return { data: res.data?.data };
  }

  // --- Moderation reports ---
  async getModerationReports(
    params: { status?: string; target_type?: string; older_than_hours?: number; page?: number; cursor?: string } = {}
  ): Promise<ListResult<ModerationReport>> {
    const q = new URLSearchParams();
    if (params.status) q.set("status", params.status);
    if (params.target_type) q.set("target_type", params.target_type);
    if (params.older_than_hours) q.set("older_than_hours", params.older_than_hours.toString());
    if (params.page) q.set("page", params.page.toString());
    if (params.cursor) q.set("cursor", params.cursor);
    const qs = q.toString();
    const res = await this.request<any>(`/api/admin/v1/moderation/reports${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
    return normalizeList<ModerationReport>(res);
  }

  async getModerationReport(reportId: string): Promise<ModerationReport | null> {
    const res = await this.request<{ data: ModerationReport }>(`/api/admin/v1/moderation/reports/${reportId}`, {
      method: "GET",
    });
    return res.data?.data || null;
  }

  async resolveModerationReport(
    reportId: string,
    payload: ResolveReportPayload
  ): Promise<{ data?: ModerationReport; error?: string; status: number }> {
    const res = await this.request<{ data: ModerationReport }>(
      `/api/admin/v1/moderation/reports/${reportId}/resolve`,
      { method: "POST", body: JSON.stringify(payload) }
    );
    if (res.error) return { error: res.error, status: res.status };
    return { data: res.data?.data, status: res.status };
  }

  // --- Playground / Services ---
  // DeepSeek text translation: explicit `source`/`target` from en|ar|zh ("auto" is unsupported).
  // Note: this endpoint requires a mobile Bearer token, so an admin session gets 401.
  async testTranslation(text: string, targetLanguage = "ar", sourceLanguage = "zh"): Promise<any> {
    return this.request("/api/v1/translations", {
      method: "POST",
      body: JSON.stringify({ text, source: sourceLanguage, target: targetLanguage }),
    });
  }
}

export interface ListResult<T> {
  items: T[];
  error?: string;
  status: number;
  total?: number;
  lastPage?: number;
  nextCursor?: string | null;
  prevCursor?: string | null;
}

function cursorFrom(link: string | null | undefined): string | null {
  if (!link) return null;
  try {
    return new URL(link, "http://local").searchParams.get("cursor");
  } catch {
    return null;
  }
}

// Accepts a bare array, `{ data: [] }`, length-aware pagination (`meta.last_page`)
// or cursor pagination (`links.next` / `meta.next_cursor`).
function normalizeList<T>(res: { data: any; error?: string; status: number }): ListResult<T> {
  const body = res.data;
  if (res.error) return { items: [], error: res.error, status: res.status };
  const items: T[] = Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : [];
  const meta = body?.meta || {};
  const links = body?.links || {};
  return {
    items,
    status: res.status,
    total: typeof meta.total === "number" ? meta.total : undefined,
    lastPage: typeof meta.last_page === "number" ? meta.last_page : undefined,
    nextCursor: meta.next_cursor ?? cursorFrom(links.next),
    prevCursor: meta.prev_cursor ?? cursorFrom(links.prev),
  };
}

export const api = new ApiClient();
