import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createUser,
  listUsers,
  patchUser,
  resetUserPassword,
  type CreateUserInput,
} from "./api";
import type { Role, User } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Field,
  Input,
  Select,
  Spinner,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatDateTime } from "@/lib/dates";
import { formatApiError } from "@/lib/utils";
import { PreferencesPanel } from "@/features/preferences/PreferencesPanel";
import {
  getStaffPreferences,
  updateStaffPreferences,
} from "@/features/preferences/api";

const ROLES: Role[] = ["REQUESTER", "IT_STAFF", "ADMIN"];

export function UsersPage() {
  const t = useT();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [active, setActive] = useState<"" | "true" | "false">("");
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const usersQ = useQuery({
    queryKey: ["admin-users", { q, role, active, page }],
    queryFn: () =>
      listUsers({
        q: q || undefined,
        role: role || undefined,
        active: active === "" ? undefined : active === "true",
        page,
      }),
  });

  const patchMut = useMutation({
    mutationFn: (v: { id: number; patch: Parameters<typeof patchUser>[1] }) =>
      patchUser(v.id, v.patch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
    onError: (e) => setError(formatApiError(e, t)),
  });

  const createMut = useMutation({
    mutationFn: createUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setCreating(false);
    },
    onError: (e) => setError(formatApiError(e, t)),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">{t("users.title")}</h1>
        <Button onClick={() => setCreating(true)}>{t("users.new")}</Button>
      </div>

      {error && <ErrorBanner message={error} />}
      {creating && (
        <CreateUserForm
          onCancel={() => setCreating(false)}
          onSubmit={(v) => createMut.mutate(v)}
          submitting={createMut.isPending}
        />
      )}

      <Card>
        <CardBody>
          <div className="grid gap-2 md:grid-cols-4">
            <Input
              placeholder={t("common.search")}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
            <Select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role | "");
                setPage(0);
              }}
            >
              <option value="">{t("users.role")}</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`role.${r}`)}
                </option>
              ))}
            </Select>
            <Select
              value={active}
              onChange={(e) => {
                setActive(e.target.value as "" | "true" | "false");
                setPage(0);
              }}
            >
              <option value="">{t("users.active")}</option>
              <option value="true">{t("common.yes")}</option>
              <option value="false">{t("common.no")}</option>
            </Select>
          </div>
        </CardBody>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-2 font-medium">{t("users.username")}</th>
                <th className="px-4 py-2 font-medium">{t("users.fullName")}</th>
                <th className="px-4 py-2 font-medium">{t("users.email")}</th>
                <th className="px-4 py-2 font-medium">{t("users.role")}</th>
                <th className="px-4 py-2 font-medium">{t("users.active")}</th>
                <th className="px-4 py-2 font-medium">{t("users.threshold")}</th>
                <th className="px-4 py-2 font-medium">{t("users.autoAssign")}</th>
                <th className="px-4 py-2 font-medium">{t("users.createdAt")}</th>
                <th className="px-4 py-2 font-medium">{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {usersQ.isLoading && (
                <tr>
                  <td colSpan={9} className="py-8 text-center">
                    <Spinner className="inline" />
                  </td>
                </tr>
              )}
              {usersQ.data?.items.map((u) => (
                <UserRow
                  key={u.id}
                  user={u}
                  saving={patchMut.isPending}
                  onPatch={(patch) => patchMut.mutate({ id: u.id, patch })}
                  onResetPassword={async (pw) => {
                    try {
                      await resetUserPassword(u.id, pw);
                      setError(null);
                    } catch (e) {
                      setError(formatApiError(e, t));
                    }
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
        {usersQ.data && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-xs text-slate-500 dark:border-slate-800">
            <div>{usersQ.data.meta.total}</div>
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
                disabled={(page + 1) * 20 >= usersQ.data.meta.total}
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

function UserRow({
  user,
  saving,
  onPatch,
  onResetPassword,
}: {
  user: User;
  saving: boolean;
  onPatch: (patch: Parameters<typeof patchUser>[1]) => void;
  onResetPassword: (newPassword: string) => void;
}) {
  const t = useT();
  const [resetting, setResetting] = useState(false);
  const [newPw, setNewPw] = useState("");
  const [thresholdDraft, setThresholdDraft] = useState<string>(
    user.concurrentThreshold === null ? "" : String(user.concurrentThreshold),
  );
  const [showPrefs, setShowPrefs] = useState(false);

  const isStaff = user.role === "IT_STAFF" || user.role === "ADMIN";

  const commitThreshold = () => {
    const trimmed = thresholdDraft.trim();
    const next = trimmed === "" ? null : Number(trimmed);
    if (next !== null && (!Number.isFinite(next) || next < 0 || next > 1000)) return;
    if (next === user.concurrentThreshold) return;
    onPatch({ concurrentThreshold: next });
  };

  return (
    <>
      <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
        <td className="px-4 py-2 font-mono text-xs">{user.username}</td>
        <td className="px-4 py-2">{user.fullName}</td>
        <td className="px-4 py-2">{user.email}</td>
        <td className="px-4 py-2">
          <Select
            value={user.role}
            disabled={saving}
            onChange={(e) => onPatch({ role: e.target.value as Role })}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`role.${r}`)}
              </option>
            ))}
          </Select>
        </td>
        <td className="px-4 py-2">
          <button
            className="text-xs underline"
            disabled={saving}
            onClick={() => onPatch({ active: !user.active })}
          >
            <Badge tone={user.active ? "green" : "gray"}>
              {user.active ? t("common.yes") : t("common.no")}
            </Badge>
          </button>
        </td>
        <td className="px-4 py-2">
          {isStaff ? (
            <Input
              type="number"
              min={0}
              max={1000}
              placeholder={t("users.thresholdDefault")}
              value={thresholdDraft}
              disabled={saving}
              onChange={(e) => setThresholdDraft(e.target.value)}
              onBlur={commitThreshold}
              className="h-7 w-20 text-xs"
            />
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </td>
        <td className="px-4 py-2">
          {isStaff ? (
            <button
              className="text-xs underline"
              disabled={saving}
              onClick={() => onPatch({ autoAssignEnabled: !user.autoAssignEnabled })}
            >
              <Badge tone={user.autoAssignEnabled ? "blue" : "gray"}>
                {user.autoAssignEnabled ? t("common.yes") : t("common.no")}
              </Badge>
            </button>
          ) : (
            <span className="text-xs text-slate-400">—</span>
          )}
        </td>
        <td className="px-4 py-2 text-xs text-slate-500">{formatDateTime(user.createdAt)}</td>
        <td className="px-4 py-2">
          <div className="flex flex-wrap items-center gap-1">
            {resetting ? (
              <>
                <Input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder={t("users.password")}
                  className="h-7 w-40 text-xs"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (newPw.length < 8) return;
                    onResetPassword(newPw);
                    setNewPw("");
                    setResetting(false);
                  }}
                >
                  {t("common.save")}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setResetting(false)}>
                  {t("common.cancel")}
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" onClick={() => setResetting(true)}>
                  {t("users.resetPassword")}
                </Button>
                {isStaff && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowPrefs((v) => !v)}
                  >
                    {showPrefs ? t("common.close") : t("users.preferences")}
                  </Button>
                )}
              </>
            )}
          </div>
        </td>
      </tr>
      {showPrefs && isStaff && (
        <tr className="bg-slate-50 dark:bg-slate-900/40">
          <td colSpan={9} className="px-4 py-3">
            <PreferencesPanel
              title={t("preferences.staffTitle", { name: user.fullName })}
              queryKey={["staff-preferences", user.id]}
              loadPreferences={() => getStaffPreferences(user.id)}
              savePreferences={(ids) => updateStaffPreferences(user.id, ids)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

function CreateUserForm({
  onCancel,
  onSubmit,
  submitting,
}: {
  onCancel: () => void;
  onSubmit: (v: CreateUserInput) => void;
  submitting: boolean;
}) {
  const t = useT();
  const [v, setV] = useState<CreateUserInput>({
    username: "",
    email: "",
    password: "",
    fullName: "",
    role: "REQUESTER",
  });

  return (
    <Card>
      <CardHeader>
        <h2 className="text-sm font-semibold">{t("users.new")}</h2>
      </CardHeader>
      <CardBody>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label={t("users.username")} required>
            <Input
              value={v.username}
              onChange={(e) => setV({ ...v, username: e.target.value })}
            />
          </Field>
          <Field label={t("users.fullName")} required>
            <Input
              value={v.fullName}
              onChange={(e) => setV({ ...v, fullName: e.target.value })}
            />
          </Field>
          <Field label={t("users.email")} required>
            <Input
              type="email"
              value={v.email}
              onChange={(e) => setV({ ...v, email: e.target.value })}
            />
          </Field>
          <Field label={t("users.password")} required hint="≥ 8 chars">
            <Input
              type="password"
              value={v.password}
              onChange={(e) => setV({ ...v, password: e.target.value })}
            />
          </Field>
          <Field label={t("users.role")} required>
            <Select value={v.role} onChange={(e) => setV({ ...v, role: e.target.value as Role })}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`role.${r}`)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={submitting}>
            {t("common.cancel")}
          </Button>
          <Button onClick={() => onSubmit(v)} disabled={submitting}>
            {submitting ? <Spinner className="mr-2" /> : null}
            {t("common.create")}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
