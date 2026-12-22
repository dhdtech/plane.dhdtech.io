/** Shared data types for the work-item domain components. */
export interface WorkItemPropertyValue {
  kind: string;
  label: string;
  value: string;
  meta?: string | null;
  overdue?: boolean;
  href?: string | null;
}

export interface RelationEntry {
  id: string;
  type: 'blocks' | 'blocked' | 'relates' | string;
  targetId: string;
  identifier: string;
  label: string;
}

export interface SubIssueNode {
  id: string;
  identifier: string;
  title: string;
  state?: string | null;
  priority?: string | null;
  children?: SubIssueNode[];
}

export interface LinkEntry {
  id: string;
  title: string;
  url: string;
  createdAt?: string | null;
}

export interface AttachmentEntry {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
  url?: string | null;
  status?: string | null;
}

export interface DescriptionVersionEntry {
  id: string;
  author: string;
  createdAt: string;
  summary?: string | null;
  current?: boolean;
}

export interface DescriptionActivityEntry {
  id: string;
  actor: string;
  createdAt: string;
  assetIds?: string[];
  text?: string | null;
}

export interface ActivityEventEntry {
  id: string;
  kind: string;
  actor: string;
  createdAt: string;
  workItemId?: string | null;
  workItemLabel?: string | null;
  from?: string | null;
  to?: string | null;
  body?: string | null;
  assetIds?: string[];
}

export interface ReactionEntry {
  emoji: string;
  count: number;
  selected?: boolean;
  disabled?: boolean;
  optimistic?: boolean;
  retry?: boolean;
}

export interface DraftEntry {
  id: string;
  title: string;
  description?: string | null;
  project?: string | null;
  updatedAt: string;
  status?: string | null;
  moving?: boolean;
  moveError?: string | null;
  assetCount?: number;
}

export interface IntakeEntry {
  id: string;
  title: string;
  status: 'pending' | 'declined' | 'snoozed' | 'accepted' | string;
  description?: string | null;
  priority?: string | null;
  createdAt?: string | null;
}

export interface BulkRowEntry {
  id: string;
  label: string;
  disabled?: boolean;
  readOnly?: boolean;
  group?: string | null;
}

export interface BulkAction {
  id: string;
  label: string;
  tone?: 'default' | 'danger' | string;
}

export interface TicketTypeOption {
  id: string;
  label: string;
  canHaveChildren?: boolean;
  allowedChildTypes?: string[];
  defaultChildType?: string | null;
}

export interface ParentCandidate {
  id: string;
  identifier: string;
  title: string;
  ticketType: string;
  descendantIds?: string[];
  allowedChildTypes?: string[];
}

export interface CommentReaction {
  emoji: string;
  count: number;
  selected?: boolean;
  optimistic?: boolean;
  disabled?: boolean;
}

export interface CommentAttachment {
  id: string;
  name: string;
  type?: string | null;
  size?: number | null;
  url?: string | null;
}

export interface WorkItemNotice {
  id: string;
  text: string;
  tone?: 'info' | 'warning' | 'error' | string;
}
