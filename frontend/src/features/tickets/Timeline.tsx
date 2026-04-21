import type { CommentDto, HistoryEventDto, User } from "@/lib/types";
import { formatDateTime } from "@/lib/dates";
import { Badge } from "@/components/ui";
import { useT } from "@/lib/i18n";

type TimelineItem =
  | { kind: "comment"; at: string; data: CommentDto }
  | { kind: "event"; at: string; data: HistoryEventDto };

export function Timeline({
  comments,
  history,
  usersById,
}: {
  comments: CommentDto[];
  history: HistoryEventDto[];
  usersById: Map<number, User>;
}) {
  const t = useT();

  // Skip COMMENTED events — the comment itself already renders. Merge and sort chronologically.
  const items: TimelineItem[] = [
    ...comments.map<TimelineItem>((c) => ({ kind: "comment", at: c.createdAt, data: c })),
    ...history
      .filter((h) => h.eventType !== "COMMENTED")
      .map<TimelineItem>((h) => ({ kind: "event", at: h.createdAt, data: h })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());

  if (items.length === 0) {
    return <div className="py-8 text-center text-sm text-slate-500">{t("common.empty")}</div>;
  }

  const who = (id: number) => usersById.get(id)?.fullName ?? `#${id}`;

  return (
    <ol className="space-y-4">
      {items.map((it) => {
        if (it.kind === "comment") {
          const c = it.data;
          return (
            <li
              key={`c-${c.id}`}
              className={
                "rounded-md border p-3 text-sm " +
                (c.internal
                  ? "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                  : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900")
              }
            >
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <div>
                  <span className="font-medium text-slate-700 dark:text-slate-200">
                    {who(c.authorId)}
                  </span>
                  {c.internal && (
                    <Badge tone="yellow" className="ml-2">
                      {t("ticket.internalNote")}
                    </Badge>
                  )}
                </div>
                <span>{formatDateTime(c.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap break-words text-slate-800 dark:text-slate-100">
                {c.body}
              </p>
            </li>
          );
        }
        const h = it.data;
        return (
          <li key={`h-${h.id}`} className="text-xs text-slate-500">
            <span className="font-medium text-slate-700 dark:text-slate-200">{who(h.actorId)}</span>
            {" · "}
            {describeEvent(h, t)}
            {" · "}
            <span>{formatDateTime(h.createdAt)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function describeEvent(h: HistoryEventDto, t: (k: string) => string): string {
  const translateVal = (field: string | null, val: string | null): string => {
    if (val == null) return t("common.none");
    if (field === "status") return t(`status.${val}`);
    if (field === "priority") return t(`priority.${val}`);
    return val;
  };

  switch (h.eventType) {
    case "CREATED":
      return t("ticket.created");
    case "STATUS_CHANGED":
      return `${t("ticket.status")}: ${translateVal(h.field, h.oldValue)} → ${translateVal(h.field, h.newValue)}`;
    case "ASSIGNED":
      return `${t("ticket.assignee")}: ${h.oldValue ?? t("common.unassigned")} → ${h.newValue ?? t("common.unassigned")}`;
    case "PRIORITY_CHANGED":
      return `${t("ticket.priority")}: ${translateVal("priority", h.oldValue)} → ${translateVal("priority", h.newValue)}`;
    case "CATEGORY_CHANGED":
      return `${t("ticket.category")}: ${h.oldValue ?? "—"} → ${h.newValue ?? "—"}`;
    case "FIELD_CHANGED":
      return `${h.field ?? "—"}: ${h.oldValue ?? "—"} → ${h.newValue ?? "—"}`;
    default:
      return h.eventType;
  }
}
