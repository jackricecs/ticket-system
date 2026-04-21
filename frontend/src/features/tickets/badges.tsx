import { Badge } from "@/components/ui";
import { useT } from "@/lib/i18n";
import type { Priority, TicketStatus } from "@/lib/types";

const statusTone: Record<TicketStatus, React.ComponentProps<typeof Badge>["tone"]> = {
  NEW: "blue",
  OPEN: "blue",
  IN_PROGRESS: "yellow",
  ON_HOLD: "gray",
  RESOLVED: "green",
  CLOSED: "slate",
  CANCELLED: "red",
};

const priorityTone: Record<Priority, React.ComponentProps<typeof Badge>["tone"]> = {
  LOW: "slate",
  NORMAL: "blue",
  HIGH: "yellow",
  URGENT: "red",
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const t = useT();
  return <Badge tone={statusTone[status]}>{t(`status.${status}`)}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const t = useT();
  return <Badge tone={priorityTone[priority]}>{t(`priority.${priority}`)}</Badge>;
}
