import { useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuthStore } from "./authStore";
import { api } from "@/lib/api";
import type { LoginResponse } from "@/lib/types";
import { Button, ErrorBanner, Field, Input, Spinner } from "@/components/ui";
import { useT, useLocale } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";

interface LoginForm {
  username: string;
  password: string;
}

export function LoginPage() {
  const t = useT();
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const login = useAuthStore((s) => s.login);

  const { register, handleSubmit, formState } = useForm<LoginForm>({
    defaultValues: { username: "", password: "" },
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    const dest = (location.state as { from?: string } | null)?.from ?? "/tickets";
    return <Navigate to={dest} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<LoginResponse>("/auth/login", values);
      login(res);
      const dest = (location.state as { from?: string } | null)?.from ?? "/tickets";
      navigate(dest, { replace: true });
    } catch (e) {
      setError(formatApiError(e, t));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-sm space-y-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded bg-brand-600 font-bold text-white">
            IT
          </div>
          <h1 className="text-lg font-semibold">{t("app.title")}</h1>
          <p className="text-xs text-slate-500">{t("app.tagline")}</p>
        </div>

        <form className="space-y-3" onSubmit={onSubmit}>
          {error && <ErrorBanner message={error} />}
          <Field label={t("login.username")} required>
            <Input
              autoComplete="username"
              autoFocus
              {...register("username", { required: true })}
            />
          </Field>
          <Field label={t("login.password")} required>
            <Input
              type="password"
              autoComplete="current-password"
              {...register("password", { required: true })}
            />
          </Field>
          <Button type="submit" className="w-full" disabled={submitting || formState.isSubmitting}>
            {submitting ? <Spinner className="mr-2" /> : null}
            {t("login.submit")}
          </Button>
        </form>

        <div className="text-center">
          <button
            type="button"
            className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            onClick={() => setLocale(locale === "zh-CN" ? "en" : "zh-CN")}
          >
            {locale === "zh-CN" ? "English" : "中文"}
          </button>
        </div>
      </div>
    </div>
  );
}
