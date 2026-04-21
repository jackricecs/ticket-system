import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore, useCurrentUser, useHasRole } from "@/features/auth/authStore";
import { useLocale, useT } from "@/lib/i18n";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

export function Layout() {
  const t = useT();
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  const isStaff = useHasRole("IT_STAFF", "ADMIN");
  const isAdmin = useHasRole("ADMIN");

  const links: Array<{ to: string; label: string; show: boolean }> = [
    { to: "/tickets", label: t("nav.tickets"), show: true },
    { to: "/tickets/new", label: t("nav.newTicket"), show: true },
    { to: "/dashboard", label: t("nav.dashboard"), show: isStaff },
    { to: "/admin/users", label: t("nav.users"), show: isAdmin },
    { to: "/admin/categories", label: t("nav.categories"), show: isAdmin },
    { to: "/profile", label: t("nav.profile"), show: true },
  ];

  const onLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded bg-brand-600 font-bold text-white">
              IT
            </div>
            <div className="text-sm font-semibold">{t("app.title")}</div>
          </div>
          <div className="flex items-center gap-3">
            <LocaleSwitcher />
            {user && (
              <span className="hidden text-xs text-slate-500 md:inline">
                {user.fullName} · {t(`role.${user.role}`)}
              </span>
            )}
            <Button variant="ghost" size="sm" onClick={onLogout}>
              {t("nav.logout")}
            </Button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-48 shrink-0 md:block">
          <nav className="flex flex-col gap-1">
            {links
              .filter((l) => l.show)
              .map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.to === "/tickets"}
                  className={({ isActive }) =>
                    cn(
                      "rounded-md px-3 py-2 text-sm",
                      isActive
                        ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-800/30 dark:text-brand-200"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                    )
                  }
                >
                  {l.label}
                </NavLink>
              ))}
          </nav>
        </aside>
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function LocaleSwitcher() {
  const t = useT();
  const locale = useLocale((s) => s.locale);
  const setLocale = useLocale((s) => s.setLocale);
  return (
    <label className="flex items-center gap-1 text-xs text-slate-500">
      <span className="sr-only">{t("nav.language")}</span>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as "zh-CN" | "en")}
        className="rounded border border-slate-300 bg-white px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
      >
        <option value="zh-CN">中文</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}
