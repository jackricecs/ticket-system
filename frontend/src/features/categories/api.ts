import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

export function listAllCategories(): Promise<Category[]> {
  return api.get<Category[]>("/admin/categories");
}

export interface CategoryInput {
  name: string;
  description?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export function createCategory(body: CategoryInput): Promise<Category> {
  return api.post<Category>("/admin/categories", body);
}

export function patchCategory(id: number, body: CategoryInput): Promise<Category> {
  return api.patch<Category>(`/admin/categories/${id}`, body);
}
