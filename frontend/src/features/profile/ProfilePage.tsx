import { useState } from "react";
import { useCurrentUser } from "@/features/auth/authStore";
import { changeMyPassword } from "@/features/users/api";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorBanner,
  Field,
  Input,
  Spinner,
} from "@/components/ui";
import { useT } from "@/lib/i18n";
import { formatApiError } from "@/lib/utils";
import { PreferencesPanel } from "@/features/preferences/PreferencesPanel";
import { getMyPreferences, updateMyPreferences } from "@/features/preferences/api";

export function ProfilePage() {
  const t = useT();
  const user = useCurrentUser();

  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    setSuccess(null);
    if (newPw.length < 8) {
      setError(t("error.VALIDATION_FAILED"));
      return;
    }
    setSubmitting(true);
    try {
      await changeMyPassword(curPw, newPw);
      setCurPw("");
      setNewPw("");
      setSuccess(t("profile.updated"));
    } catch (e) {
      setError(formatApiError(e, t));
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) return null;

  const isStaff = user.role === "IT_STAFF" || user.role === "ADMIN";

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <h1 className="text-lg font-semibold">{t("profile.title")}</h1>

      <Card>
        <CardBody className="space-y-1 text-sm">
          <Row label={t("users.username")}>{user.username}</Row>
          <Row label={t("users.fullName")}>{user.fullName}</Row>
          <Row label={t("users.email")}>{user.email}</Row>
          <Row label={t("users.role")}>{t(`role.${user.role}`)}</Row>
        </CardBody>
      </Card>

      {isStaff && (
        <PreferencesPanel
          title={t("preferences.myTitle")}
          queryKey={["me-preferences"]}
          loadPreferences={getMyPreferences}
          savePreferences={updateMyPreferences}
        />
      )}

      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold">{t("profile.changePassword")}</h2>
        </CardHeader>
        <CardBody className="space-y-3">
          {error && <ErrorBanner message={error} />}
          {success && (
            <div className="rounded-md border border-green-200 bg-green-50 p-2 text-xs text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-200">
              {success}
            </div>
          )}
          <Field label={t("profile.currentPassword")} required>
            <Input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} />
          </Field>
          <Field label={t("profile.newPassword")} required hint="≥ 8 chars">
            <Input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </Field>
          <div className="flex justify-end">
            <Button onClick={submit} disabled={submitting}>
              {submitting ? <Spinner className="mr-2" /> : null}
              {t("common.save")}
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 py-1 last:border-0 dark:border-slate-800">
      <span className="text-xs text-slate-500">{label}</span>
      <span>{children}</span>
    </div>
  );
}
