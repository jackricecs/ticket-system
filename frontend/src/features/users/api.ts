import { api, requestPage } from "@/lib/api";
import type { Page, Role, User } from "@/lib/types";

export interface UserListFilters {
  q?: string;
  role?: Role;
  active?: boolean;
  page?: number;
  size?: number;
}

export function listUsers(filters: UserListFilters): Promise<Page<User>> {
  return requestPage<User>("/admin/users", {
    query: {
      q: filters.q || undefined,
      role: filters.role,
      active: filters.active === undefined ? undefined : String(filters.active),
      page: filters.page ?? 0,
      size: filters.size ?? 20,
    },
  });
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  fullName: string;
  role: Role;
}

export function createUser(body: CreateUserInput): Promise<User> {
  return api.post<User>("/admin/users", body);
}

export interface PatchUserInput {
  email?: string;
  fullName?: string;
  role?: Role;
  active?: boolean;
  concurrentThreshold?: number | null;
  autoAssignEnabled?: boolean;
}

export function patchUser(id: number, body: PatchUserInput): Promise<User> {
  return api.patch<User>(`/admin/users/${id}`, body);
}

export function resetUserPassword(id: number, newPassword: string): Promise<null> {
  return api.post<null>(`/admin/users/${id}/password-reset`, { newPassword });
}

export function changeMyPassword(
  currentPassword: string,
  newPassword: string,
): Promise<null> {
  return api.post<null>("/me/password", { currentPassword, newPassword });
}
