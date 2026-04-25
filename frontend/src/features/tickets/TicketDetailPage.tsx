import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addComment,
  downloadAttachment,
  getTicket,
  listActiveCategories,
  listStaff,
  patchTicket,
  uploadAttachment,
} from "./api";
import type { Priority, TicketStatus, User } from "@/lib/types";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Field,
  Input,
  Label,
  Select,
  Spinner,
  TextArea,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatDateTime } from "@/lib/dates";
import { formatApiError, formatFileSize } from "@/lib/utils";
import { PriorityBadge, StatusBadge } from "./badges";
import { Timeline } from "./Timeline";
import { useCurrentUser, useHasRole } from "@/features/auth/authStore";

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

export function TicketDetailPage() {
  const t = useT();
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isStaff = useHasRole("IT_STAFF", "ADMIN");
  const me = useCurrentUser();

  const ticketQ = useQuery({
    queryKey: ["ticket", code],
    queryFn: () => getTicket(code!),
    enabled: !!code,
  });

  const staffQ = useQuery({
    queryKey: ["staff"],
    queryFn: listStaff,
    enabled: isStaff,
  });

  const categoriesQ = useQuery({
    queryKey: ["categories", "active"],
    queryFn: listActiveCategories,
  });

  const usersById = useMemo(() => {
    const map = new Map<number, User>();
    if (me) map.set(me.id, me);
    for (const s of staffQ.data ?? []) map.set(s.id, s);
    if (ticketQ.data && !map.has(ticketQ.data.requesterId)) {
      // requester may not be staff; create a stub so we render something
      map.set(ticketQ.data.requesterId, {
        id: ticketQ.data.requesterId,
        username: `#${ticketQ.data.requesterId}`,
        email: "",
        fullName: `#${ticketQ.data.requesterId}`,
        role: "REQUESTER",
        active: true,
        createdAt: "",
        concurrentThreshold: null,
        autoAssignEnabled: false,
      });
    }
    return map;
  }, [staffQ.data, me, ticketQ.data]);

  const [mutationError, setMutationError] = useState<string | null>(null);
  const patchMut = useMutation({
    mutationFn: (body: Parameters<typeof patchTicket>[1]) => patchTicket(code!, body),
    onSuccess: (data) => {
      setMutationError(null);
      qc.setQueryData(["ticket", code], data);
      qc.invalidateQueries({ queryKey: ["tickets"] });
    },
    onError: (e) => setMutationError(formatApiError(e, t)),
  });

  const commentMut = useMutation({
    mutationFn: (v: { body: string; internal: boolean }) => addComment(code!, v.body, v.internal),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", code] });
    },
    onError: (e) => setMutationError(formatApiError(e, t)),
  });

  const uploadMut = useMutation({
    mutationFn: (file: File) => uploadAttachment(code!, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ticket", code] });
    },
    onError: (e) => setMutationError(formatApiError(e, t)),
  });

  const [newComment, setNewComment] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (ticketQ.isLoading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="h-6 w-6 text-slate-500" />
      </div>
    );
  }
  if (ticketQ.isError || !ticketQ.data) {
    return <ErrorBanner message={formatApiError(ticketQ.error, t)} />;
  }

  const ticket = ticketQ.data;
  const category = categoriesQ.data?.find((c) => c.id === ticket.categoryId);
  const isOwnRequester = me?.id === ticket.requesterId;
  const canEditDetails = isStaff || isOwnRequester;
  const canChangeStatus = isStaff || (isOwnRequester && ticket.status === "RESOLVED");

  const statusOptions: TicketStatus[] = isStaff
    ? ALL_STATUSES
    : ticket.status === "RESOLVED"
      ? ["RESOLVED", "OPEN"]
      : [ticket.status];

  const submitComment = () => {
    const body = newComment.trim();
    if (!body) return;
    commentMut.mutate(
      { body, internal: isInternal },
      {
        onSuccess: () => {
          setNewComment("");
          setIsInternal(false);
        },
      },
    );
  };

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fs = Array.from(e.target.files ?? []);
    for (const f of fs) {
      await uploadMut.mutateAsync(f).catch(() => {});
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs font-mono text-slate-500">{ticket.code}</div>
          <h1 className="truncate text-lg font-semibold">{ticket.title}</h1>
        </div>
        <Button variant="ghost" onClick={() => navigate(-1)}>
          {t("common.back")}
        </Button>
      </div>

      {mutationError && <ErrorBanner message={mutationError} />}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">{t("ticket.description")}</h2>
            </CardHeader>
            <CardBody>
              <DescriptionEditor
                value={ticket.description}
                canEdit={canEditDetails}
                onSave={(v) => patchMut.mutate({ description: v })}
                saving={patchMut.isPending}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">
                {t("ticket.comments")} / {t("ticket.history")}
              </h2>
            </CardHeader>
            <CardBody>
              <Timeline
                comments={ticket.comments}
                history={ticket.history}
                usersById={usersById}
              />
              <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <TextArea
                  placeholder={t("ticket.addComment")}
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <div className="flex items-center justify-between">
                  {isStaff ? (
                    <label className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={isInternal}
                        onChange={(e) => setIsInternal(e.target.checked)}
                      />
                      {t("ticket.internalNote")}
                    </label>
                  ) : (
                    <span />
                  )}
                  <Button
                    size="sm"
                    onClick={submitComment}
                    disabled={commentMut.isPending || !newComment.trim()}
                  >
                    {commentMut.isPending ? <Spinner className="mr-2" /> : null}
                    {t("ticket.addComment")}
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">{t("ticket.attachments")}</h2>
            </CardHeader>
            <CardBody>
              {ticket.attachments.length === 0 ? (
                <p className="text-sm text-slate-500">{t("common.empty")}</p>
              ) : (
                <ul className="space-y-1 text-sm">
                  {ticket.attachments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between">
                      <button
                        className="truncate text-brand-600 hover:underline"
                        onClick={() =>
                          downloadAttachment(ticket.id, a.id, a.originalName).catch((e) =>
                            setMutationError(formatApiError(e, t)),
                          )
                        }
                      >
                        {a.originalName}
                      </button>
                      <span className="ml-4 shrink-0 text-xs text-slate-500">
                        {formatFileSize(a.sizeBytes)} · {formatDateTime(a.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="text-sm"
                  onChange={onFileChange}
                  multiple
                />
                {uploadMut.isPending && <Spinner />}
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">{t("ticket.status")}</h2>
            </CardHeader>
            <CardBody className="space-y-3">
              <div className="flex items-center gap-2">
                <StatusBadge status={ticket.status} />
                <PriorityBadge priority={ticket.priority} />
              </div>

              <Field label={t("ticket.status")}>
                <Select
                  disabled={!canChangeStatus || patchMut.isPending}
                  value={ticket.status}
                  onChange={(e) => patchMut.mutate({ status: e.target.value as TicketStatus })}
                >
                  {statusOptions.map((s) => (
                    <option key={s} value={s}>
                      {t(`status.${s}`)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t("ticket.priority")}>
                <Select
                  disabled={!isStaff || patchMut.isPending}
                  value={ticket.priority}
                  onChange={(e) => patchMut.mutate({ priority: e.target.value as Priority })}
                >
                  {ALL_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`priority.${p}`)}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t("ticket.assignee")}>
                <Select
                  disabled={!isStaff || patchMut.isPending}
                  value={ticket.assigneeId ?? ""}
                  onChange={(e) => {
                    const v = e.target.value;
                    patchMut.mutate({ assignee: { id: v ? Number(v) : null } });
                  }}
                >
                  <option value="">{t("common.unassigned")}</option>
                  {staffQ.data?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label={t("ticket.category")}>
                <Select
                  disabled={!canEditDetails || patchMut.isPending}
                  value={ticket.categoryId}
                  onChange={(e) => patchMut.mutate({ categoryId: Number(e.target.value) })}
                >
                  {categoriesQ.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold">{t("common.actions")}</h2>
            </CardHeader>
            <CardBody className="space-y-1 text-xs">
              <Meta label={t("ticket.requester")}>
                {usersById.get(ticket.requesterId)?.fullName ?? `#${ticket.requesterId}`}
              </Meta>
              <Meta label={t("ticket.assignee")}>
                {ticket.assigneeId
                  ? usersById.get(ticket.assigneeId)?.fullName ?? `#${ticket.assigneeId}`
                  : t("common.unassigned")}
              </Meta>
              <Meta label={t("ticket.category")}>{category?.name ?? `#${ticket.categoryId}`}</Meta>
              <Meta label={t("ticket.createdAt")}>{formatDateTime(ticket.createdAt)}</Meta>
              <Meta label={t("ticket.updatedAt")}>{formatDateTime(ticket.updatedAt)}</Meta>
              <Meta label={t("ticket.dueAt")}>{formatDateTime(ticket.dueAt)}</Meta>
              <Meta label={t("ticket.resolvedAt")}>{formatDateTime(ticket.resolvedAt)}</Meta>
              <Meta label={t("ticket.closedAt")}>{formatDateTime(ticket.closedAt)}</Meta>
            </CardBody>
          </Card>

          {canEditDetails && (
            <Card>
              <CardHeader>
                <h2 className="text-sm font-semibold">{t("ticket.title")}</h2>
              </CardHeader>
              <CardBody>
                <TitleEditor
                  value={ticket.title}
                  saving={patchMut.isPending}
                  onSave={(v) => patchMut.mutate({ title: v })}
                />
              </CardBody>
            </Card>
          )}

          <div className="text-xs">
            <Link className="text-brand-600 hover:underline" to="/tickets">
              ← {t("ticket.list")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-1 last:border-0 dark:border-slate-800">
      <Label>{label}</Label>
      <span className="text-slate-700 dark:text-slate-200">{children}</span>
    </div>
  );
}

function TitleEditor({
  value,
  onSave,
  saving,
}: {
  value: string;
  onSave: (v: string) => void;
  saving: boolean;
}) {
  const t = useT();
  const [draft, setDraft] = useState(value);
  const dirty = draft !== value;
  return (
    <div className="space-y-2">
      <Input value={draft} onChange={(e) => setDraft(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setDraft(value)} disabled={!dirty}>
          {t("common.reset")}
        </Button>
        <Button size="sm" onClick={() => onSave(draft.trim())} disabled={!dirty || saving}>
          {saving ? <Spinner className="mr-2" /> : null}
          {t("common.save")}
        </Button>
      </div>
    </div>
  );
}

function DescriptionEditor({
  value,
  onSave,
  saving,
  canEdit,
}: {
  value: string;
  onSave: (v: string) => void;
  saving: boolean;
  canEdit: boolean;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <div className="space-y-2">
        <p className="whitespace-pre-wrap break-words text-sm text-slate-800 dark:text-slate-100">
          {value}
        </p>
        {canEdit && (
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDraft(value);
                setEditing(true);
              }}
            >
              {t("common.edit")}
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <TextArea rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} />
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
          {t("common.cancel")}
        </Button>
        <Button
          size="sm"
          onClick={() => {
            onSave(draft);
            setEditing(false);
          }}
          disabled={saving}
        >
          {saving ? <Spinner className="mr-2" /> : null}
          {t("common.save")}
        </Button>
      </div>
    </div>
  );
}
