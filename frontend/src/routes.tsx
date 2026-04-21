import { createBrowserRouter, Navigate } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { LoginPage } from "@/features/auth/LoginPage";
import { TicketListPage } from "@/features/tickets/TicketListPage";
import { NewTicketPage } from "@/features/tickets/NewTicketPage";
import { TicketDetailPage } from "@/features/tickets/TicketDetailPage";
import { DashboardPage } from "@/features/dashboard/DashboardPage";
import { UsersPage } from "@/features/users/UsersPage";
import { CategoriesPage } from "@/features/categories/CategoriesPage";
import { ProfilePage } from "@/features/profile/ProfilePage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  {
    path: "/",
    element: (
      <RequireAuth>
        <Layout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <Navigate to="/tickets" replace /> },
      { path: "tickets", element: <TicketListPage /> },
      { path: "tickets/new", element: <NewTicketPage /> },
      { path: "tickets/:code", element: <TicketDetailPage /> },
      {
        path: "dashboard",
        element: (
          <RequireAuth roles={["IT_STAFF", "ADMIN"]}>
            <DashboardPage />
          </RequireAuth>
        ),
      },
      {
        path: "admin/users",
        element: (
          <RequireAuth roles={["ADMIN"]}>
            <UsersPage />
          </RequireAuth>
        ),
      },
      {
        path: "admin/categories",
        element: (
          <RequireAuth roles={["ADMIN"]}>
            <CategoriesPage />
          </RequireAuth>
        ),
      },
      { path: "profile", element: <ProfilePage /> },
    ],
  },
  { path: "*", element: <Navigate to="/tickets" replace /> },
]);
