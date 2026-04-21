# Internal IT Ticket System

A lightweight, self-hosted ticket-tracking app for internal IT support.
See [`docs/DESIGN.md`](./docs/DESIGN.md) for the full design and
[`docs/api/`](./docs/api) for the API reference.

Stack:
- **Backend** — Spring Boot 3, Java 21, MyBatis, Flyway, PostgreSQL 16 ([`backend/`](./backend))
- **Frontend** — React 18 + Vite + TypeScript + Tailwind + TanStack Query + Recharts ([`frontend/`](./frontend))
- **Deploy** — single `docker-compose.yml` with three services: `db`, `backend`, `web` (nginx serves the SPA and proxies `/api` to the backend)

## Quick start

```bash
cp .env.example .env
# edit .env and change DB_PASSWORD / JWT_SECRET before running in production

docker compose up -d --build
```

Then open:
- Web UI → http://localhost:8081
- Default admin login — bootstrapped by the backend on first boot (see `backend/.../BootstrapRunner` or the `users` seed migration).

Stop & wipe:
```bash
docker compose down          # keep data
docker compose down -v       # also delete db + attachments volumes
```

## Ports

| Service | Container | Host |
| --- | --- | --- |
| `web` (nginx + SPA) | 80 | `${WEB_PORT:-8081}` |
| `backend` | 8080 | (not published; reverse-proxied via `web`) |
| `db` | 5432 | (not published) |

To reach the backend directly for debugging, uncomment the `ports:` block on
the `backend` service in `docker-compose.yml`.

## Local development

### Backend

```bash
cd backend
./gradlew bootRun
```

The backend listens on `:8080`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server listens on `:5173` and proxies `/api/*` to
`http://localhost:8080`. Override the target with
`VITE_DEV_BACKEND=http://other:8080 npm run dev`.

`http://localhost:5173` is pre-whitelisted in the backend's
`app.cors.allowed-origins` for local development.

## Localization

The UI ships with **简体中文** (default) and **English**. Switch in the top
nav; the preference is persisted in `localStorage` as `ticket-locale`.

## Notes on HTTPS

The backend issues the refresh cookie with `Secure: true`. Over plain HTTP
(e.g. `http://localhost:8081`) the browser will not store it, so the 7-day
refresh flow does not work — the 8 h access token still works fine.

For production you should terminate TLS in front of the `web` container
(e.g. with a reverse proxy like Traefik or Caddy, or by mounting a cert
into nginx and enabling `listen 443 ssl;`).

## Repo layout

```
ticket-system/
├── backend/                Spring Boot service (see backend/Dockerfile)
├── frontend/               React SPA (see frontend/Dockerfile)
├── docs/
│   ├── DESIGN.md
│   └── api/                per-domain API reference
├── docker-compose.yml
├── .env.example
└── README.md
```
