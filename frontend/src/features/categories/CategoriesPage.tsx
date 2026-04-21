import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCategory, listAllCategories, patchCategory } from "./api";
import type { Category } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Field,
  Input,
  Spinner,
  TextArea,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";

export function CategoriesPage() {
  const t = useT();
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const q = useQuery({ queryKey: ["admin-categories"], queryFn: listAllCategories });

  const createMut = useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["categories", "active"] });
      setCreating(false);
    },
    onError: (e) => setError(formatApiError(e, t)),
  });

  const patchMut = useMutation({
    mutationFn: (v: { id: number; body: Parameters<typeof patchCategory>[1] }) =>
      patchCategory(v.id, v.body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-categories"] });
      qc.invalidateQueries({ queryKey: ["categories", "active"] });
    },
    onError: (e) => setError(formatApiError(e, t)),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{t("categories.title")}</h1>
        <Button onClick={() => setCreating(true)}>{t("categories.new")}</Button>
      </div>

      {error && <ErrorBanner message={error} />}

      {creating && (
        <CategoryForm
          initial={{ name: "", description: "", active: true, sortOrder: 0 }}
          title={t("categories.new")}
          submitting={createMut.isPending}
          onCancel={() => setCreating(false)}
          onSubmit={(body) => createMut.mutate(body)}
        />
      )}

      {q.isLoading && <Spinner />}

      <div className="grid gap-3 md:grid-cols-2">
        {q.data?.map((c) => (
          <CategoryCard
            key={c.id}
            category={c}
            saving={patchMut.isPending}
            onSave={(body) => patchMut.mutate({ id: c.id, body })}
          />
        ))}
      </div>
    </div>
  );
}

function CategoryCard({
  category,
  onSave,
  saving,
}: {
  category: Category;
  onSave: (body: Parameters<typeof patchCategory>[1]) => void;
  saving: boolean;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <CategoryForm
        title={t("common.edit")}
        initial={category}
        submitting={saving}
        onCancel={() => setEditing(false)}
        onSubmit={(body) => {
          onSave(body);
          setEditing(false);
        }}
      />
    );
  }
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">{category.name}</h3>
            <Badge tone={category.active ? "green" : "gray"} className="mt-1">
              {category.active ? t("common.yes") : t("common.no")}
            </Badge>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
            {t("common.edit")}
          </Button>
        </div>
      </CardHeader>
      <CardBody className="space-y-1 text-xs text-slate-500">
        {category.description && <p className="text-sm text-slate-700 dark:text-slate-200">{category.description}</p>}
        <div>
          {t("categories.sortOrder")}: {category.sortOrder}
        </div>
      </CardBody>
    </Card>
  );
}

function CategoryForm({
  initial,
  title,
  submitting,
  onCancel,
  onSubmit,
}: {
  initial: { name: string; description?: string | null; active?: boolean; sortOrder?: number };
  title: string;
  submitting: boolean;
  onCancel: () => void;
  onSubmit: (body: {
    name: string;
    description: string | null;
    active: boolean;
    sortOrder: number;
  }) => void;
}) {
  const t = useT();
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description ?? "");
  const [active, setActive] = useState(initial.active ?? true);
  const [sortOrder, setSortOrder] = useState<number>(initial.sortOrder ?? 0);

  return (
    <Card>
      <CardHeader>
        <h2 className="text-sm font-semibold">{title}</h2>
      </CardHeader>
      <CardBody className="space-y-3">
        <Field label={t("categories.name")} required>
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={64} />
        </Field>
        <Field label={t("categories.description")}>
          <TextArea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
          />
        </Field>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("categories.active")}>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              {t("common.yes")}
            </label>
          </Field>
          <Field label={t("categories.sortOrder")}>
            <Input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={() =>
              onSubmit({
                name: name.trim(),
                description: description.trim() || null,
                active,
                sortOrder,
              })
            }
            disabled={submitting || !name.trim()}
          >
            {submitting ? <Spinner className="mr-2" /> : null}
            {t("common.save")}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
