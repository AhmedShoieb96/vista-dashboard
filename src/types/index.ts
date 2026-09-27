export interface AdminUser {
  public_id: string;
  name: string;
  email: string;
  status: string;
  roles: string[];
  permissions: string[];
}

export interface User {
  public_id: string;
  name: string | null;
  email: string | null;
  phone: string;
  avatar_url: string | null;
  preferred_locale: string;
  status: string;
  phone_verified_at: string | null;
  email_verified_at: string | null;
  last_login_at: string | null;
  profile_completed: boolean;
  roles: string[];
  tour_guide?: any | null;
}

export interface TripCity {
  name: string;
  public_id?: string;
}

export interface Trip {
  public_id: string;
  title: string;
  description: string | null;
  country: string;
  start_date: string;
  end_date: string;
  status: "upcoming" | "active" | "completed" | "cancelled" | string;
  timezone: string;
  primary_tour_guide_id?: string | null;
  primary_tour_guide?: TourGuide | null;
  cities: TripCity[];
  created_at?: string;
  updated_at?: string;
  groups_count?: number;
}

export interface Group {
  public_id: string;
  trip_public_id?: string;
  trip_id?: string;
  trip?: Trip;
  name: string;
  description: string | null;
  max_members: number;
  owner_public_id?: string;
  owner?: User;
  members_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface GroupMember {
  public_id: string;
  role: "admin" | "guide" | "member" | string;
  joined_at: string;
  user: User;
}

export interface GroupJoinCredentials {
  join_code: string;
  join_token?: string;
  invite_url?: string;
  qr_payload?: string;
  expires_at?: string;
}

export interface ScheduleItem {
  public_id: string;
  group_public_id?: string;
  title: string;
  description: string | null;
  starts_at: string;
  ends_at: string;
  location_name: string | null;
  sort_order: number;
  created_at?: string;
}

export interface TourGuide {
  public_id: string;
  user_public_id?: string;
  user?: User;
  status: "pending" | "approved" | "rejected" | string;
  bio?: string;
  license_number?: string;
  languages?: string[];
  available?: boolean;
  rating?: number;
  created_at?: string;
}

export interface FeatureDefinition {
  key: string;
  name: string;
  description: string;
  default_daily_limit: number | null;
  unlimited: boolean;
  enabled: boolean;
  hard_enforceable: boolean;
}

export interface UserFeatureLimit {
  key: string;
  mode: "inherit" | "unlimited" | "custom" | string;
  daily_limit: number | null;
  effective_limit: number | null;
  is_unlimited: boolean;
}

export interface UserFeatureUsage {
  key: string;
  current_day_usage: number;
  remaining_quota: number | null;
}

export interface PaginationMeta {
  current_page: number;
  from: number | null;
  last_page: number;
  path: string;
  per_page: number;
  to: number | null;
  total: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: PaginationMeta;
}

export interface SystemHealth {
  status: string;
  timestamp: string;
  uptime?: string;
  latency_ms?: number;
  php_version?: string;
  services?: {
    database: boolean;
    redis: boolean;
    queue: boolean;
  };
}
