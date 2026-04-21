import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getByAssignee, getSummary, getTrend } from "./api";
import {
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Select,
  Spinner,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";
import type { TicketStatus } from "@/lib/types";

const STATUS_ORDER: TicketStatus[] = [
  "NEW",
  "OPEN",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
];

export function DashboardPage() {
  const t = useT();
  const [days, setDays] = useState(14);

  const summaryQ = useQuery({ queryKey: ["dashboard", "summary"], queryFn: getSummary });
  const byAssigneeQ = useQuery({
    queryKey: ["dashboard", "by-assignee"],
    queryFn: getByAssignee,
  });
  const trendQ = useQuery({
    queryKey: ["dashboard", "trend", days],
    queryFn: () => getTrend(days),
  });

  const trendData = useMemo(() => {
    const trend = trendQ.data;
    if (!trend) return [];
    // Build a complete date list and zero-fill
    const from = new Date(trend.from);
    const to = new Date(trend.to);
    const out: Array<{ date: string; created: number; closed: number }> = [];
    const createdMap = new Map(trend.created.map((p) => [p.date, p.count]));
    const closedMap = new Map(trend.closed.map((p) => [p.date, p.count]));
    const cur = new Date(from);
    while (cur <= to) {
      const iso = cur.toISOString().slice(0, 10);
      out.push({
        date: iso.slice(5),
        created: createdMap.get(iso) ?? 0,
        closed: closedMap.get(iso) ?? 0,
      });
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return out;
  }, [trendQ.data]);

  return (
    <div className="space-y-4">
      <h1 className="text-lg font-semibold">{t("dashboard.title")}</h1>

      {summaryQ.isError && <ErrorBanner message={formatApiError(summaryQ.error, t)} />}

      <div className="grid gap-3 md:grid-cols-4">
        <Stat label={t("dashboard.overdue")} value={summaryQ.data?.overdue} tone="red" />
        <Stat
          label={t("dashboard.closedToday")}
          value={summaryQ.data?.closedToday}
          tone="green"
        />
        <Stat
          label={t("dashboard.newThisWeek")}
          value={summaryQ.data?.newThisWeek}
          tone="blue"
        />
        <Stat
          label={t("status.IN_PROGRESS")}
          value={summaryQ.data?.byStatus?.IN_PROGRESS ?? 0}
          tone="yellow"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">{t("dashboard.byStatus")}</h2>
          </CardHeader>
          <CardBody>
            {summaryQ.isLoading && <Spinner />}
            {summaryQ.data && (
              <ul className="space-y-1 text-sm">
                {STATUS_ORDER.map((s) => {
                  const count = summaryQ.data?.byStatus?.[s] ?? 0;
                  return (
                    <li key={s} className="flex items-center justify-between">
                      <span>{t(`status.${s}`)}</span>
                      <span className="font-mono">{count}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold">{t("dashboard.byAssignee")}</h2>
          </CardHeader>
          <CardBody className="h-64">
            {byAssigneeQ.isLoading && <Spinner />}
            {byAssigneeQ.data && byAssigneeQ.data.length > 0 && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byAssigneeQ.data}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="assigneeName" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="open" stackId="a" name={t("status.OPEN")} fill="#3b82f6" />
                  <Bar
                    dataKey="inProgress"
                    stackId="a"
                    name={t("status.IN_PROGRESS")}
                    fill="#eab308"
                  />
                  <Bar dataKey="onHold" stackId="a" name={t("status.ON_HOLD")} fill="#9ca3af" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{t("dashboard.trend")}</h2>
            <Select
              value={String(days)}
              onChange={(e) => setDays(Number(e.target.value))}
              className="max-w-[100px]"
            >
              <option value="7">7</option>
              <option value="14">14</option>
              <option value="30">30</option>
              <option value="60">60</option>
              <option value="90">90</option>
            </Select>
          </div>
        </CardHeader>
        <CardBody className="h-72">
          {trendQ.isLoading && <Spinner />}
          {trendData.length > 0 && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line
                  type="monotone"
                  dataKey="created"
                  name={t("dashboard.created")}
                  stroke="#3b82f6"
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="closed"
                  name={t("dashboard.closed")}
                  stroke="#10b981"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number | undefined;
  tone: "red" | "green" | "blue" | "yellow";
}) {
  const toneCls: Record<string, string> = {
    red: "text-red-600 dark:text-red-400",
    green: "text-green-600 dark:text-green-400",
    blue: "text-blue-600 dark:text-blue-400",
    yellow: "text-yellow-600 dark:text-yellow-400",
  };
  return (
    <Card>
      <CardBody className="py-3">
        <div className="text-xs text-slate-500">{label}</div>
        <div className={"text-2xl font-semibold " + toneCls[tone]}>{value ?? "—"}</div>
      </CardBody>
    </Card>
  );
}
