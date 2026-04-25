import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { StaffPreferences } from "@/lib/types";
import { listActiveCategories } from "@/features/tickets/api";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Spinner,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";

interface Props {
  loadPreferences: () => Promise<StaffPreferences>;
  savePreferences: (categoryIds: number[]) => Promise<StaffPreferences>;
  queryKey: readonly unknown[];
  title: string;
}

export function PreferencesPanel({
  loadPreferences,
  savePreferences,
  queryKey,
  title,
}: Props) {
  const t = useT();
  const qc = useQueryClient();

  const prefsQ = useQuery({ queryKey, queryFn: loadPreferences });
  const categoriesQ = useQuery({
    queryKey: ["active-categories"],
    queryFn: listActiveCategories,
  });

  const [selected, setSelected] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    if (prefsQ.data && selected === null) {
      setSelected(prefsQ.data.categoryIds);
    }
  }, [prefsQ.data, selected]);

  const saveMut = useMutation({
    mutationFn: (ids: number[]) => savePreferences(ids),
    onSuccess: (data) => {
      qc.setQueryData(queryKey, data);
      setSelected(data.categoryIds);
      setSavedAt(Date.now());
      setError(null);
    },
    onError: (e) => setError(formatApiError(e, t)),
  });

  const dirty = useMemo(() => {
    if (!prefsQ.data || selected === null) return false;
    const a = [...prefsQ.data.categoryIds].sort();
    const b = [...selected].sort();
    return a.length !== b.length || a.some((v, i) => v !== b[i]);
  }, [prefsQ.data, selected]);

  const toggle = (id: number) => {
    if (selected === null) return;
    setSelected(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  };

  return (
    <Card>
      <CardHeader>
        <h2 className="text-sm font-semibold">{title}</h2>
      </CardHeader>
      <CardBody className="space-y-3">
        {error && <ErrorBanner message={error} />}
        {prefsQ.isLoading && <Spinner />}
        {prefsQ.data && (
          <>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-500 sm:grid-cols-4">
              <Stat label={t("preferences.currentLoad")} value={String(prefsQ.data.currentLoad)} />
              <Stat
                label={t("preferences.threshold")}
                value={String(prefsQ.data.effectiveThreshold)}
              />
              <Stat
                label={t("preferences.autoAssign")}
                value={prefsQ.data.autoAssignEnabled ? t("common.yes") : t("common.no")}
              />
              <Stat
                label={t("preferences.remaining")}
                value={String(
                  Math.max(0, prefsQ.data.effectiveThreshold - prefsQ.data.currentLoad),
                )}
              />
            </div>

            <div>
              <div className="mb-2 text-xs text-slate-500">
                {t("preferences.categoriesHint")}
              </div>
              {categoriesQ.isLoading ? (
                <Spinner />
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categoriesQ.data?.map((c) => {
                    const checked = selected?.includes(c.id) ?? false;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggle(c.id)}
                        className={
                          "rounded-full border px-3 py-1 text-xs transition " +
                          (checked
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800")
                        }
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2">
              {savedAt && !dirty && (
                <span className="text-xs text-green-600 dark:text-green-400">
                  {t("preferences.saved")}
                </span>
              )}
              <Button
                onClick={() => selected !== null && saveMut.mutate(selected)}
                disabled={!dirty || saveMut.isPending}
              >
                {saveMut.isPending ? <Spinner className="mr-2" /> : null}
                {t("common.save")}
              </Button>
            </div>
          </>
        )}
      </CardBody>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-900">
      <div className="text-[10px] uppercase text-slate-500">{label}</div>
      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</div>
    </div>
  );
}
