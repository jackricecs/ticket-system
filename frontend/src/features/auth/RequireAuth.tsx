import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore, useHasRole } from "./authStore";
import { Spinner } from "@/components/ui";

export function RequireAuth({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: Array<"REQUESTER" | "IT_STAFF" | "ADMIN">;
}) {
  const bootstrapped = useAuthStore((s) => s.bootstrapped);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  const hasRequiredRole = useHasRole(...(roles ?? ["REQUESTER", "IT_STAFF", "ADMIN"]));

  if (!bootstrapped) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="h-6 w-6 text-slate-500" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !hasRequiredRole) {
    return <Navigate to="/tickets" replace />;
  }

  return <>{children}</>;
}
