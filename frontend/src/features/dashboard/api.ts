import { api } from "@/lib/api";
import type {
  DashboardByAssigneeRow,
  DashboardSummary,
  DashboardTrend,
} from "@/lib/types";

export function getSummary(): Promise<DashboardSummary> {
  return api.get<DashboardSummary>("/dashboard/summary");
}

export function getByAssignee(): Promise<DashboardByAssigneeRow[]> {
  return api.get<DashboardByAssigneeRow[]>("/dashboard/by-assignee");
}

export function getTrend(days: number): Promise<DashboardTrend> {
  return api.get<DashboardTrend>("/dashboard/trend", { days });
}
