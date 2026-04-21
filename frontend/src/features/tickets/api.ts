import { api, requestPage } from "@/lib/api";
import type {
  AttachmentDto,
  Category,
  CommentDto,
  Page,
  Priority,
  TicketDetail,
  TicketStatus,
  TicketSummary,
  User,
} from "@/lib/types";

export interface TicketListFilters {
  status?: TicketStatus[];
  assigneeId?: number | null;
  requesterId?: number | null;
  categoryId?: number | null;
  priority?: Priority | null;
  q?: string;
  unassigned?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export function ticketQueryKey(filters: TicketListFilters) {
  return ["tickets", filters] as const;
}

export async function listTickets(filters: TicketListFilters): Promise<Page<TicketSummary>> {
  const query: Record<string, string | number | boolean | undefined> = {
    page: filters.page ?? 0,
    size: filters.size ?? 20,
    sort: filters.sort ?? undefined,
    q: filters.q || undefined,
    priority: filters.priority ?? undefined,
    categoryId: filters.categoryId ?? undefined,
    assigneeId: filters.assigneeId ?? undefined,
    requesterId: filters.requesterId ?? undefined,
    unassigned: filters.unassigned ? true : undefined,
  };
  if (filters.status && filters.status.length > 0) {
    query.status = filters.status.join(",");
  }
  return requestPage<TicketSummary>("/tickets", { query });
}

export function getTicket(idOrCode: string | number): Promise<TicketDetail> {
  return api.get<TicketDetail>(`/tickets/${idOrCode}`);
}

export interface CreateTicketInput {
  title: string;
  description: string;
  categoryId: number;
  priority: Priority;
}

export function createTicket(body: CreateTicketInput): Promise<TicketDetail> {
  return api.post<TicketDetail>("/tickets", body);
}

export interface PatchTicketInput {
  title?: string;
  description?: string;
  categoryId?: number;
  priority?: Priority;
  status?: TicketStatus;
  // `null` id => unassign
  assignee?: { id: number | null };
}

export function patchTicket(
  idOrCode: string | number,
  body: PatchTicketInput,
): Promise<TicketDetail> {
  return api.patch<TicketDetail>(`/tickets/${idOrCode}`, body);
}

export function addComment(
  idOrCode: string | number,
  body: string,
  internal: boolean,
): Promise<CommentDto> {
  return api.post<CommentDto>(`/tickets/${idOrCode}/comments`, { body, internal });
}

export async function uploadAttachment(
  idOrCode: string | number,
  file: File,
): Promise<AttachmentDto> {
  const fd = new FormData();
  fd.append("file", file);
  return api.post<AttachmentDto>(`/tickets/${idOrCode}/attachments`, fd);
}

export async function downloadAttachment(
  idOrCode: string | number,
  attId: number,
  originalName: string,
): Promise<void> {
  const res = await api.raw(`/tickets/${idOrCode}/attachments/${attId}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = originalName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function listActiveCategories(): Promise<Category[]> {
  return api.get<Category[]>("/categories");
}

export function listStaff(): Promise<User[]> {
  return api.get<User[]>("/users/staff");
}
