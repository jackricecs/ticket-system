export type Role = "REQUESTER" | "IT_STAFF" | "ADMIN";

export type Priority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type TicketStatus =
  | "NEW"
  | "OPEN"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESOLVED"
  | "CLOSED"
  | "CANCELLED";

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  createdAt: string;
  concurrentThreshold: number | null;
  autoAssignEnabled: boolean;
}

export interface StaffPreferences {
  userId: number;
  categoryIds: number[];
  concurrentThreshold: number | null;
  effectiveThreshold: number;
  autoAssignEnabled: boolean;
  currentLoad: number;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  active: boolean;
  sortOrder: number;
}

export interface TicketSummary {
  id: number;
  code: string;
  title: string;
  categoryId: number;
  priority: Priority;
  status: TicketStatus;
  requesterId: number;
  assigneeId: number | null;
  dueAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CommentDto {
  id: number;
  ticketId: number;
  authorId: number;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface HistoryEventDto {
  id: number;
  ticketId: number;
  actorId: number;
  eventType:
    | "CREATED"
    | "STATUS_CHANGED"
    | "ASSIGNED"
    | "PRIORITY_CHANGED"
    | "CATEGORY_CHANGED"
    | "FIELD_CHANGED"
    | "COMMENTED";
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface AttachmentDto {
  id: number;
  ticketId: number;
  commentId: number | null;
  uploaderId: number;
  originalName: string;
  sizeBytes: number;
  mime: string;
  createdAt: string;
}

export interface TicketDetail extends TicketSummary {
  description: string;
  resolvedAt: string | null;
  closedAt: string | null;
  comments: CommentDto[];
  history: HistoryEventDto[];
  attachments: AttachmentDto[];
}

export interface PageMeta {
  page: number;
  size: number;
  total: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: ApiError | null;
  meta: PageMeta | null;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

export interface DashboardSummary {
  byStatus: Partial<Record<TicketStatus, number>>;
  overdue: number;
  closedToday: number;
  newThisWeek: number;
}

export interface DashboardByAssigneeRow {
  assigneeId: number;
  assigneeName: string;
  open: number;
  inProgress: number;
  onHold: number;
}

export interface DashboardTrendPoint {
  date: string;
  count: number;
}

export interface DashboardTrend {
  from: string;
  to: string;
  created: DashboardTrendPoint[];
  closed: DashboardTrendPoint[];
}

export interface LoginResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: User;
}
