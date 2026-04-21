# Frontend — Ticket System

React 18 + Vite + TypeScript + Tailwind CSS + TanStack Query + Recharts.

## Scripts

- `npm run dev` — Vite dev server on `:5173`, proxies `/api` → `VITE_DEV_BACKEND` (default `http://localhost:8080`).
- `npm run build` — type-check + production build → `dist/`.
- `npm run preview` — preview the built SPA locally.

## Layout

```
src/
├── main.tsx, App.tsx, routes.tsx, index.css
├── lib/             api client, types, query client, i18n, date utils
├── components/      shared UI primitives (Button, Input, Card, …) + Layout
└── features/
    ├── auth/        login, auth store (zustand), RequireAuth guard
    ├── tickets/     list, detail, new ticket, timeline, badges, api
    ├── dashboard/   summary, by-assignee, trend charts
    ├── users/       admin user CRUD + my password
    ├── categories/  admin category CRUD
    └── profile/     current-user profile and change password
```

The API client (`src/lib/api.ts`) handles:
- `Authorization: Bearer <accessToken>` on every call
- Envelope unwrapping (`{ success, data, error, meta }`)
- Single-flight refresh on 401 (calls `/auth/refresh` once, retries, or
  clears the session if refresh fails)
- Multipart upload (`uploadAttachment`) and raw download
  (`downloadAttachment`) helpers

## Dev loop against the Docker backend

If you want to run only the backend in Docker and the SPA on the host:

```bash
docker compose up -d db backend
cd frontend
VITE_DEV_BACKEND=http://localhost:8080 npm run dev  # if backend port is published
```

Alternatively, build the SPA and serve via nginx:

```bash
docker compose up -d --build web
```
