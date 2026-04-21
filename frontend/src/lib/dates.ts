import { useLocale } from "./i18n";

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const locale = useLocale.getState().locale;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const locale = useLocale.getState().locale;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

export function isOverdue(dueAt: string | null | undefined, status: string): boolean {
  if (!dueAt) return false;
  if (status === "RESOLVED" || status === "CLOSED" || status === "CANCELLED") return false;
  return new Date(dueAt).getTime() < Date.now();
}
