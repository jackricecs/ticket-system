import { api } from "@/lib/api";
import type { StaffPreferences } from "@/lib/types";

export function getMyPreferences(): Promise<StaffPreferences> {
  return api.get<StaffPreferences>("/me/preferences");
}

export function updateMyPreferences(categoryIds: number[]): Promise<StaffPreferences> {
  return api.put<StaffPreferences>("/me/preferences", { categoryIds });
}

export function getStaffPreferences(userId: number): Promise<StaffPreferences> {
  return api.get<StaffPreferences>(`/admin/staff/${userId}/preferences`);
}

export function updateStaffPreferences(
  userId: number,
  categoryIds: number[],
): Promise<StaffPreferences> {
  return api.put<StaffPreferences>(`/admin/staff/${userId}/preferences`, { categoryIds });
}
