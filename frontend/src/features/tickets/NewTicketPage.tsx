import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { createTicket, listActiveCategories, uploadAttachment } from "./api";
import type { Priority } from "@/lib/types";
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  Field,
  Input,
  Select,
  Spinner,
  TextArea,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";

interface FormValues {
  title: string;
  description: string;
  categoryId: string;
  priority: Priority;
}

const PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH", "URGENT"];

export function NewTicketPage() {
  const t = useT();
  const navigate = useNavigate();
  const categoriesQ = useQuery({
    queryKey: ["categories", "active"],
    queryFn: listActiveCategories,
  });

  const { register, handleSubmit, formState } = useForm<FormValues>({
    defaultValues: { title: "", description: "", categoryId: "", priority: "NORMAL" },
  });

  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = handleSubmit(async (values) => {
    setSubmitting(true);
    setError(null);
    try {
      if (!values.categoryId) {
        setError(t("error.VALIDATION_FAILED"));
        return;
      }
      const created = await createTicket({
        title: values.title.trim(),
        description: values.description,
        categoryId: Number(values.categoryId),
        priority: values.priority,
      });
      for (const f of files) {
        try {
          await uploadAttachment(created.id, f);
        } catch (e) {
          // show but continue — the ticket itself is created
          setError(formatApiError(e, t));
        }
      }
      navigate(`/tickets/${created.code}`);
    } catch (e) {
      setError(formatApiError(e, t));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-lg font-semibold">{t("ticket.new")}</h1>
      <Card>
        <CardBody>
          <form className="space-y-4" onSubmit={onSubmit}>
            {error && <ErrorBanner message={error} />}
            <Field label={t("ticket.title")} required>
              <Input maxLength={200} {...register("title", { required: true, maxLength: 200 })} />
            </Field>
            <Field label={t("ticket.description")} required hint="Markdown">
              <TextArea
                rows={8}
                maxLength={20000}
                {...register("description", { required: true })}
              />
            </Field>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={t("ticket.category")} required>
                <Select {...register("categoryId", { required: true })}>
                  <option value="">—</option>
                  {categoriesQ.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t("ticket.priority")} required>
                <Select {...register("priority", { required: true })}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`priority.${p}`)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label={t("ticket.attachments")}>
              <input
                type="file"
                multiple
                className="text-sm"
                onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
              />
              {files.length > 0 && (
                <ul className="mt-1 text-xs text-slate-500">
                  {files.map((f) => (
                    <li key={f.name}>
                      {f.name} ({(f.size / 1024).toFixed(1)} KB)
                    </li>
                  ))}
                </ul>
              )}
            </Field>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => navigate(-1)}
                disabled={submitting}
              >
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={submitting || formState.isSubmitting}>
                {submitting ? <Spinner className="mr-2" /> : null}
                {t("ticket.create.submit")}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
