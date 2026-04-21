import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import type { Priority, TicketStatus } from "@/lib/types";
import { listActiveCategories, listStaff, listTickets, ticketQueryKey } from "./api";
import type { TicketListFilters } from "./api";
import { useHasRole, useCurrentUser } from "@/features/auth/authStore";
import { Button, Card, CardBody, ErrorBanner, Input, Select, Spinner } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatDateTime, isOverdue } from "@/lib/dates";
import { PriorityBadge, StatusBadge } from "./badges";
import { formatApiError } from "@/lib/utils";

const ALL_STATUSES: TicketStatus[] = [
  "NEW",
  "OPEN",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
];
const ALL_PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];

export function TicketListPage() {
  const t = useT();
  const user = useCurrentUser();
  const isStaff = useHasRole("IT_STAFF", "ADMIN");

  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<TicketStatus | "">("");
  const [priority, setPriority] = useState<Priority | "">("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [assigneeId, setAssigneeId] = useState<string>("");
  const [mineOnly, setMineOnly] = useState<boolean>(false);
  const [unassigned, setUnassigned] = useState<boolean>(false);
  const [sort, setSort] = useState<string>("created_desc");

  const filters: TicketListFilters = useMemo(
    () => ({
      page,
      size: 20,
      sort,
      q: q.trim() || undefined,
      status: status ? [status] : undefined,
      priority: priority || null,
      categoryId: categoryId ? Number(categoryId) : null,
      assigneeId: mineOnly && user ? user.id : assigneeId ? Number(assigneeId) : null,
      unassigned: unassigned || undefined,
    }),
    [page, sort, q, status, priority, categoryId, assigneeId, mineOnly, unassigned, user],
  );

  const ticketsQ = useQuery({
    queryKey: ticketQueryKey(filters),
    queryFn: () => listTickets(filters),
  });

  const categoriesQ = useQuery({
    queryKey: ["categories", "active"],
    queryFn: listActiveCategories,
  });

  const staffQ = useQuery({
    queryKey: ["staff"],
    queryFn: listStaff,
    enabled: isStaff,
  });

  const staffById = useMemo(() => {
    const map = new Map<number, string>();
    for (const s of staffQ.data ?? []) map.set(s.id, s.fullName);
    return map;
  }, [staffQ.data]);

  const categoryById = useMemo(() => {
    const map = new Map<number, string>();
    for (const c of categoriesQ.data ?? []) map.set(c.id, c.name);
    return map;
  }, [categoriesQ.data]);

  const onReset = () => {
    setQ("");
    setStatus("");
    setPriority("");
    setCategoryId("");
    setAssigneeId("");
    setMineOnly(false);
    setUnassigned(false);
    setSort("created_desc");
    setPage(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{t("ticket.list")}</h1>
        <Link to="/tickets/new">
          <Button>{t("ticket.new")}</Button>
        </Link>
      </div>

      <Card>
        <CardBody className="space-y-3">
          <div className="grid gap-2 md:grid-cols-4">
            <Input
              placeholder={t("ticket.search")}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as TicketStatus | "");
                setPage(0);
              }}
            >
              <option value="">{t("ticket.filterStatus")}</option>
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </Select>
            <Select
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value as Priority | "");
                setPage(0);
              }}
            >
              <option value="">{t("ticket.filterPriority")}</option>
              {ALL_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}`)}
                </option>
              ))}
            </Select>
            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("ticket.filterCategory")}</option>
              {categoriesQ.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {isStaff && (
              <>
                <Select
                  value={assigneeId}
                  onChange={(e) => {
                    setAssigneeId(e.target.value);
                    setMineOnly(false);
                    setPage(0);
                  }}
                  className="max-w-[200px]"
                >
                  <option value="">{t("ticket.filterAssignee")}</option>
                  {staffQ.data?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </Select>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={mineOnly}
                    onChange={(e) => {
                      setMineOnly(e.target.checked);
                      if (e.target.checked) setAssigneeId("");
                      setPage(0);
                    }}
                  />
                  {t("ticket.onlyMine")}
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={unassigned}
                    onChange={(e) => {
                      setUnassigned(e.target.checked);
                      setPage(0);
                    }}
                  />
                  {t("ticket.onlyUnassigned")}
                </label>
              </>
            )}
            <Select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(0);
              }}
              className="max-w-[180px]"
            >
              <option value="created_desc">{t("ticket.createdAt")} ↓</option>
              <option value="created_asc">{t("ticket.createdAt")} ↑</option>
              <option value="updated_desc">{t("ticket.updatedAt")} ↓</option>
              <option value="updated_asc">{t("ticket.updatedAt")} ↑</option>
              <option value="priority_desc">{t("ticket.priority")} ↓</option>
              <option value="due_asc">{t("ticket.dueAt")} ↑</option>
            </Select>
            <Button variant="ghost" size="sm" onClick={onReset}>
              {t("common.reset")}
            </Button>
          </div>
        </CardBody>
      </Card>

      {ticketsQ.isError && (
        <ErrorBanner message={formatApiError(ticketsQ.error, t)} />
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-2 font-medium">{t("ticket.code")}</th>
                <th className="px-4 py-2 font-medium">{t("ticket.title")}</th>
                <th className="px-4 py-2 font-medium">{t("ticket.status")}</th>
                <th className="px-4 py-2 font-medium">{t("ticket.priority")}</th>
                <th className="px-4 py-2 font-medium">{t("ticket.category")}</th>
                {isStaff && <th className="px-4 py-2 font-medium">{t("ticket.assignee")}</th>}
                <th className="px-4 py-2 font-medium">{t("ticket.dueAt")}</th>
                <th className="px-4 py-2 font-medium">{t("ticket.updatedAt")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ticketsQ.isLoading && (
                <tr>
                  <td colSpan={isStaff ? 8 : 7} className="px-4 py-8 text-center">
                    <Spinner className="inline" />
                  </td>
                </tr>
              )}
              {ticketsQ.data?.items.length === 0 && !ticketsQ.isLoading && (
                <tr>
                  <td colSpan={isStaff ? 8 : 7} className="px-4 py-8 text-center text-slate-500">
                    {t("common.empty")}
                  </td>
                </tr>
              )}
              {ticketsQ.data?.items.map((ti) => {
                const overdue = isOverdue(ti.dueAt, ti.status);
                return (
                  <tr
                    key={ti.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-2 font-mono text-xs">
                      <Link className="text-brand-600 hover:underline" to={`/tickets/${ti.code}`}>
                        {ti.code}
                      </Link>
                    </td>
                    <td className="px-4 py-2">
                      <Link to={`/tickets/${ti.code}`} className="hover:underline">
                        {ti.title}
                      </Link>
                    </td>
                    <td className="px-4 py-2"><StatusBadge status={ti.status} /></td>
                    <td className="px-4 py-2"><PriorityBadge priority={ti.priority} /></td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-300">
                      {categoryById.get(ti.categoryId) ?? `#${ti.categoryId}`}
                    </td>
                    {isStaff && (
                      <td className="px-4 py-2 text-slate-600 dark:text-slate-300">
                        {ti.assigneeId
                          ? staffById.get(ti.assigneeId) ?? `#${ti.assigneeId}`
                          : t("common.unassigned")}
                      </td>
                    )}
                    <td
                      className={
                        "px-4 py-2 " +
                        (overdue ? "text-red-600" : "text-slate-600 dark:text-slate-300")
                      }
                    >
                      {formatDateTime(ti.dueAt)}
                    </td>
                    <td className="px-4 py-2 text-slate-600 dark:text-slate-300">
                      {formatDateTime(ti.updatedAt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {ticketsQ.data && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-xs text-slate-500 dark:border-slate-800">
            <div>
              {(ticketsQ.data.meta.page) * ticketsQ.data.meta.size + 1}–
              {Math.min(
                (ticketsQ.data.meta.page + 1) * ticketsQ.data.meta.size,
                ticketsQ.data.meta.total,
              )}{" "}
              / {ticketsQ.data.meta.total}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                {t("common.prev")}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={(page + 1) * 20 >= ticketsQ.data.meta.total}
                onClick={() => setPage((p) => p + 1)}
              >
                {t("common.next")}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
