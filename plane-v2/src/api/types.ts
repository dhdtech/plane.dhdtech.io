export interface PlaneUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string;
  avatar: string;
  avatar_url: string | null;
  date_joined: string;
  user_timezone?: string;
  is_email_verified?: boolean;
  is_password_autoset?: boolean;
  last_project_id?: string | null;
}

export interface PlaneIssueUserDetail {
  id: string;
  display_name?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  email?: string | null;
  avatar_url?: string | null;
}

export interface PlaneWorkspace {
  id: string;
  name: string;
  slug: string;
  total_members: number;
  role: number;
  organization_size?: string;
  timezone?: string;
  logo_url?: string | null;
  created_at?: string;
}

export interface PlaneProject {
  id: string;
  name: string;
  identifier: string;
  workspace: string;
  description?: string | null;
  description_html?: string | null;
  network?: number;
  member_role?: number | null;
  cycle_view?: boolean;
  module_view?: boolean;
  page_view?: boolean;
  inbox_view?: boolean;
  intake_view?: boolean;
  issue_views_view?: boolean;
  logo_props?: Record<string, unknown>;
  created_at?: string;
  updated_at?: string;
  intake_count?: number;
  archive_in?: number;
  close_in?: number;
  default_state?: string | null;
  estimate?: string | null;
  archived_at?: string | null;
}

export interface PlaneState {
  id: string;
  project_id: string;
  name: string;
  color: string;
  group: 'backlog' | 'unstarted' | 'started' | 'completed' | 'cancelled' | string;
  default?: boolean;
  sequence?: number;
  order?: number;
  description?: string;
}

export interface PlaneLabel {
  id: string;
  name: string;
  color?: string;
  parent?: string | null;
}

export interface PlaneIssue {
  id: string;
  name: string;
  state_id: string;
  state__group?: string;
  priority: string;
  sort_order?: number;
  sequence_id: number;
  project_id: string;
  parent_id: string | null;
  type_id?: string | null;
  cycle_id?: string | null;
  module_ids?: string[];
  label_ids?: string[];
  assignee_ids?: string[];
  estimate_point?: string | number | null;
  start_date?: string | null;
  target_date?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
  created_by?: string;
  created_by_detail?: PlaneIssueUserDetail | null;
  updated_by?: string | null;
  qa_engineer_id?: string | null;
  qa_engineer_detail?: PlaneIssueUserDetail | null;
  description_html?: string;
  is_draft?: boolean;
  archived_at?: string | null;
  sub_issues_count?: number | null;
  attachment_count?: number | null;
  link_count?: number | null;
  relation_count?: number | null;
  is_subscribed?: boolean;
}

export interface PlaneIssueDetail extends PlaneIssue {
  description_html: string;
  description_stripped?: string | null;
}

export interface PlaneWorkspaceMember {
  id: string;
  role: number;
  member: {
    id: string;
    first_name?: string;
    last_name?: string;
    display_name?: string;
    email?: string;
    avatar?: string;
    avatar_url?: string | null;
  };
}

export interface PlaneProjectMember {
  id: string;
  member: string;
  role: number;
  project: string;
  original_role?: number;
}

export interface PlaneComment {
  id: string;
  comment_html?: string;
  comment_stripped?: string;
  actor_detail?: {
    id: string;
    display_name?: string;
    first_name?: string;
    last_name?: string;
    avatar_url?: string | null;
  };
  created_at: string;
  updated_at?: string;
  edited_at?: string | null;
}

export interface PlaneRelations {
  blocking?: PlaneIssue[];
  blocked_by?: PlaneIssue[];
  duplicate?: PlaneIssue[];
  duplicated_by?: PlaneIssue[];
  relates_to?: PlaneIssue[];
  clone?: PlaneIssue[];
  cloned_by?: PlaneIssue[];
  [key: string]: PlaneIssue[] | undefined;
}

export interface PlaneCycle {
  id: string;
  name: string;
  description?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PlaneModule {
  id: string;
  name: string;
  description?: string | null;
  description_html?: string | null;
  status?: string;
  start_date?: string | null;
  target_date?: string | null;
  lead_id?: string | null;
  member_ids?: string[];
  total_issues?: number;
  completed_issues?: number;
  started_issues?: number;
  backlog_issues?: number;
  cancelled_issues?: number;
  created_at?: string;
  updated_at?: string;
}

export interface PlanePage {
  id: string;
  name?: string;
  title?: string;
  description_html?: string | null;
  access?: number | string;
  is_locked?: boolean;
  updated_at?: string;
  created_at?: string;
  created_by?: string;
}

export interface PlaneSticky {
  id: string;
  name?: string;
  content?: string;
  title?: string;
  description?: string;
  color?: string;
  background_color?: string;
  created_at?: string;
  updated_at?: string;
}

export interface PlaneNotification {
  id: string;
  title?: string;
  message?: string;
  description?: string;
  created_at?: string;
  read_at?: string | null;
  is_read?: boolean;
  type?: string;
  entity_identifier?: string;
  data?: Record<string, unknown>;
}

export interface PlaneTicketType {
  id: string;
  name: string;
  description?: string;
  level?: number;
  can_have_children?: boolean;
  logo_props?: Record<string, unknown> | null;
  is_default?: boolean;
  is_active?: boolean;
  is_deleted?: boolean;
  is_epic?: boolean;
}

export interface PlaneInvitation {
  id: string;
  email: string;
  role: number;
  accepted?: boolean;
}

export interface PlaneUserStats {
  state_distribution: Array<{ state?: string; state__group?: string; count?: number }>;
  priority_distribution: Array<{ priority?: string; count?: number }>;
  created_issues: number;
  assigned_issues: number;
  completed_issues: number;
  pending_issues: number;
  subscribed_issues?: number;
}

export interface PlaneActivityItem {
  id?: string;
  title?: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  project?: string;
  [key: string]: unknown;
}


export interface PlaneInstanceConfig {
  is_google_enabled?: boolean;
  is_github_enabled?: boolean;
  is_gitlab_enabled?: boolean;
  is_gitea_enabled?: boolean;
  is_magic_login_enabled?: boolean;
  is_email_password_enabled?: boolean;
  enable_signup?: boolean;
  is_smtp_configured?: boolean;
}

export interface PlaneEstimatePoint {
  id: string;
  key?: number;
  value: string;
  description?: string | null;
  estimate?: string;
  project_id?: string;
  workspace_id?: string;
}

export interface PlaneEstimate {
  id: string;
  name?: string;
  description?: string;
  type?: string;
  last_used?: boolean;
  points?: PlaneEstimatePoint[];
  project_id?: string;
  workspace_id?: string;
}

export interface PlaneIssueAttachment {
  id: string;
  asset: string;
  attributes?: { name?: string; type?: string; size?: number };
  asset_url?: string;
  issue_id?: string;
  project_id?: string;
}

export interface PlaneView {
  id: string;
  name: string;
  description?: string;
  filters?: Record<string, unknown>;
  display_filters?: Record<string, unknown>;
  display_properties?: Record<string, unknown>;
  view_type?: string;
  project_id?: string;
  workspace_id?: string;
  is_favorite?: boolean;
}

export interface PlaneStatusHistoryEntry {
  id: string;
  issue_id: string;
  project_id: string;
  from_state_id: string | null;
  to_state_id: string;
  source: 'create' | 'individual' | 'bulk' | 'move' | string;
  actor_id: string | null;
  transitioned_at: string;
}

export interface PlaneNotificationPreference {
  id?: string;
  property_change: boolean;
  state_change: boolean;
  comment: boolean;
  mention: boolean;
  issue_completed: boolean;
}

export interface PlaneApiToken {
  id: string;
  label: string;
  description?: string;
  token?: string;
  is_active?: boolean;
  last_used?: string | null;
  expired_at?: string | null;
  created_at?: string;
  updated_at?: string;
  user_type?: number;
  allowed_rate_limit?: string;
  is_service?: boolean;
}
