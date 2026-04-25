# Internal IT Ticket System — Design Document

**Version:** 0.1 (Draft)
**Date:** 2026-04-21
**Owner:** IT Department
**Status:** Proposed

---

## 1. Overview

A lightweight, self-hosted ticket-tracking system for internal use. Company staff submit IT support requests as tickets; the 4–5 IT staff pick them up, reply, work on them, and close them. A dashboard gives IT leads visibility into backlog, throughput, and individual workload.

The system is designed to run on a single Linux VM via Docker Compose. It is **not** an Internet-facing product — it assumes a trusted corporate network (VPN or LAN) with all users already known to the company.

---

## 2. Goals & Non-Goals

### Goals

- Any employee can submit a ticket with a title, description, priority, and category.
- IT staff can claim tickets, reply, change status, and close them.
- Full audit trail: every status change, assignment, and comment is recorded.
- Dashboard showing open/in-progress/closed counts, per-assignee load, and SLA breaches.
- Admin can manually create users (username + password) for now.
- One-command Linux deploy: `docker compose up -d`.
- Clean internal APIs so an email-intake service can be added later without refactors.

### Non-Goals (v1)

- Email submission / email notifications (stub the interface; implement later).
- SSO / LDAP / SAML (planned, not v1).
- Customer-facing portal, SLA billing, or multi-tenancy.
- Mobile apps (responsive web is enough).
- Kanban drag-and-drop (list + filters are enough for v1).

---

## 3. User Roles

Three roles, enforced by Spring Security method-level checks:

| Role        | Capabilities                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------ |
| `REQUESTER` | Create tickets, view own tickets, comment on own tickets.                                        |
| `IT_STAFF`  | All REQUESTER rights + view all tickets, claim/assign, reply, change status, add internal notes. |
| `ADMIN`     | All IT_STAFF rights + manage users, manage categories, view audit logs, system settings.         |

Every user has exactly one role. IT staff are REQUESTERs for their own tickets (e.g., submitting a laptop request) by virtue of role inheritance in code.

---

## 4. Core Features

### 4.1 Ticket lifecycle

```
    NEW ──► OPEN ──► IN_PROGRESS ──► RESOLVED ──► CLOSED
                │          │             │
                │          └── ON_HOLD ──┘
                └──► CANCELLED
```

- **NEW**: just created, unassigned.
- **OPEN**: triaged, assigned to an IT staff member.
- **IN_PROGRESS**: staff is actively working.
- **ON_HOLD**: blocked (waiting on requester, vendor, parts).
- **RESOLVED**: IT believes it is fixed; requester can reopen or confirm.
- **CLOSED**: confirmed complete (auto-close after N days of no activity post-resolution).
- **CANCELLED**: withdrawn by requester or duplicate.

### 4.2 Ticket fields

| Field        | Type              | Notes                                                   |
| ------------ | ----------------- | ------------------------------------------------------- |
| id           | bigserial PK      |                                                         |
| code         | varchar(16)       | Human-readable, e.g. `IT-2026-0042`. Unique.            |
| title        | varchar(200)      | Required.                                               |
| description  | text              | Markdown. Required.                                     |
| category_id  | FK categories     | e.g., Hardware, Network, Account, Software.             |
| priority     | enum              | LOW / NORMAL / HIGH / URGENT.                           |
| status       | enum              | See lifecycle above.                                    |
| requester_id | FK users          | Who created it.                                         |
| assignee_id  | FK users, null    | Current IT owner.                                       |
| due_at       | timestamptz, null | Optional SLA deadline, computed from priority + policy. |
| created_at   | timestamptz       |                                                         |
| updated_at   | timestamptz       |                                                         |
| resolved_at  | timestamptz, null |                                                         |
| closed_at    | timestamptz, null |                                                         |

### 4.3 Comments & history

- **Comments** are threaded under a ticket. Each comment has an `is_internal` flag — internal notes are visible only to `IT_STAFF`/`ADMIN`.
- **History events** are immutable audit rows auto-written whenever status, assignee, priority, or category changes. Rendered in the UI inline with comments, like GitHub's issue timeline.

### 4.4 Attachments

- Files stored on the server filesystem at `/var/lib/ticket-system/attachments/<ticket_id>/<uuid>_<original_name>`.
- Size cap: 25 MB/file, configurable. Virus scanning is out of scope for v1 (note in roadmap).
- Path and metadata stored in `attachments` table; never serve user-supplied filenames directly in URLs (UUID-based routes).

### 4.5 Auto-assignment

New tickets are automatically routed to an IT staff member based on per-staff
preferences and a concurrent-ticket threshold. Manual assignment via
`PATCH /api/v1/tickets/{id}` always overrides the auto pick.

**Algorithm** (runs inside the same transaction as ticket creation):

1. Candidates = active `IT_STAFF` / `ADMIN` users with `auto_assign_enabled = TRUE`,
   excluding the requester and the seeded `system` actor.
2. `underCap` = candidates whose current *active* ticket count
   (`status IN (NEW, OPEN, IN_PROGRESS, ON_HOLD)`) is strictly below their
   threshold. Threshold is per-user (`users.concurrent_threshold`); if NULL,
   falls back to `app.auto-assign.default-threshold`.
3. If `underCap` is empty → ticket stays `NEW`/unassigned.
4. Prefer members of `underCap` whose `staff_preferences` row contains the
   ticket's category. If none match, fall back to the whole `underCap` pool
   (load wins over preference).
5. Pick the least-loaded staff from that pool. Tie-break by smallest `user_id`.

On a successful auto-assign the service writes two history events attributed
to the seeded `system` user: `ASSIGNED` and `STATUS_CHANGED (NEW → OPEN)`.

**Opt-out:** setting `users.auto_assign_enabled = FALSE`, or setting
`concurrent_threshold = 0`, removes a staff from the candidate pool without
affecting their ability to be manually assigned.

**Self-service:** staff manage their own preferences at
`PUT /api/v1/me/preferences`. Admins may override via
`PUT /api/v1/admin/staff/{id}/preferences`.

Kill switch: set `app.auto-assign.enabled=false` (env
`APP_AUTO_ASSIGN_ENABLED=false`) to disable auto-assignment globally. Tickets
will then always be created as `NEW`/unassigned.

### 4.6 Dashboard

Two views:

- **My Work** (default for IT staff): tickets assigned to me, grouped by status; overdue highlighted.
- **Team Dashboard** (IT_STAFF/ADMIN): stat cards (Open, In Progress, Overdue, Closed today), a per-assignee bar chart, a "New this week" trend line, and a backlog-aging histogram.

All dashboard data comes from a few pre-built SQL aggregate queries — no separate reporting DB needed at this scale.

---

## 5. Architecture

```
┌─────────────┐    HTTPS    ┌──────────────────────────────┐
│   Browser   │ ──────────► │       Nginx (reverse proxy)  │
│  React SPA  │             │  /          → static files   │
└─────────────┘             │  /api/*     → backend:8080   │
                            │  /uploads/* → backend:8080   │
                            └──────────┬───────────────────┘
                                       │
                                       ▼
                            ┌──────────────────────┐
                            │  Spring Boot 4 API   │
                            │  (Java 21, MyBatis)  │
                            └──────────┬───────────┘
                                       │ JDBC
                                       ▼
                            ┌──────────────────────┐
                            │   PostgreSQL 16      │
                            └──────────────────────┘

All three services run as containers on one Linux host, orchestrated by docker compose.
File uploads live on a host-mounted volume so attachments survive container rebuilds.
```

### 5.1 Stack choices

**Backend: Spring Boot 4 + Java 21 + MyBatis + PostgreSQL 16**

- Spring Boot 4 for the HTTP layer, security, validation, config.
- MyBatis (per your requirement) for SQL. We use mapper XML files in `src/main/resources/mapper/` — keeps queries reviewable and lets us tune without fighting an ORM.
- Flyway for schema migrations (checked into `src/main/resources/db/migration/`).
- Spring Security + JWT (HS256, 8h access token, refresh token in httpOnly cookie).
- BCrypt for password hashing.

**Frontend: React 18 + Vite + TypeScript + Tailwind CSS**

- Why React (not Vue): larger ecosystem for admin/data-grid components, your team is more likely to find hires familiar with it, and TanStack Query + React Router cover everything we need.
- Routing: React Router v6.
- Data fetching/caching: TanStack Query (handles optimistic updates for status changes cleanly).
- Forms: React Hook Form + Zod for schema validation.
- UI primitives: shadcn/ui (Radix-based, copy-into-repo, Tailwind-styled — no runtime dep lock-in).
- Charts: Recharts (small, works well for the dashboard).

### 5.2 Module layout (backend)

```
backend/
├── build.gradle.kts
├── src/main/java/com/company/tickets/
│   ├── TicketsApplication.java
│   ├── config/               # SecurityConfig, CorsConfig, JwtConfig
│   ├── auth/                 # login, refresh, /me endpoints
│   ├── user/                 # User CRUD (admin), role management
│   ├── ticket/               # tickets, comments, history, attachments
│   ├── category/
│   ├── dashboard/            # aggregate queries
│   ├── common/               # ApiResponse, error handling, pagination
│   └── mail/                 # MailSender interface + NoopMailSender (stub for v1)
└── src/main/resources/
    ├── application.yml
    ├── mapper/               # MyBatis XML mappers, one per domain
    └── db/migration/         # Flyway V1__init.sql, V2__..., etc.
```

Each domain folder contains: `*Controller`, `*Service`, `*Mapper` (MyBatis interface), `*Dto`, `*Entity`. Flat and predictable — no clever abstractions.

### 5.3 Module layout (frontend)

```
frontend/
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── routes/               # route components, one file per page
│   ├── features/
│   │   ├── auth/             # login page, auth store, useAuth hook
│   │   ├── tickets/          # list, detail, create, comments, history
│   │   ├── dashboard/
│   │   ├── users/            # admin-only user management
│   │   └── categories/
│   ├── components/           # shared UI (Button, Input, Dialog, DataTable, ...)
│   ├── lib/                  # api client, date utils, zod schemas
│   └── styles/index.css      # tailwind directives
```

---

## 6. Data Model

### 6.1 ERD (text)

```
users (id, username, email, password_hash, full_name, role, active, created_at,
       concurrent_threshold, auto_assign_enabled)
  │
  │ 1..N (requester_id, assignee_id)
  ▼
tickets (id, code, title, description, category_id,
         priority, status, requester_id, assignee_id,
         due_at, created_at, updated_at, resolved_at, closed_at)
  │
  ├── 1..N ticket_comments (id, ticket_id, author_id, body, is_internal, created_at)
  ├── 1..N ticket_history  (id, ticket_id, actor_id, event_type,
  │                         field, old_value, new_value, created_at)
  └── 1..N attachments     (id, ticket_id, comment_id?, uploader_id,
                            file_path, original_name, size_bytes, mime, created_at)

categories (id, name, description, active, sort_order)

staff_preferences (user_id, category_id, created_at)          -- N:N staff ↔ category
```

### 6.2 Initial migration (V1\_\_init.sql, sketch)

```sql
CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    username        VARCHAR(64)  NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    full_name       VARCHAR(128) NOT NULL,
    role            VARCHAR(16)  NOT NULL CHECK (role IN ('REQUESTER','IT_STAFF','ADMIN')),
    active          BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(64)  NOT NULL UNIQUE,
    description TEXT,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order  INT          NOT NULL DEFAULT 0
);

CREATE TABLE tickets (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(16)  NOT NULL UNIQUE,
    title         VARCHAR(200) NOT NULL,
    description   TEXT         NOT NULL,
    category_id   BIGINT       NOT NULL REFERENCES categories(id),
    priority      VARCHAR(16)  NOT NULL CHECK (priority IN ('LOW','NORMAL','HIGH','URGENT')),
    status        VARCHAR(16)  NOT NULL CHECK (status IN
                    ('NEW','OPEN','IN_PROGRESS','ON_HOLD','RESOLVED','CLOSED','CANCELLED')),
    requester_id  BIGINT       NOT NULL REFERENCES users(id),
    assignee_id   BIGINT       REFERENCES users(id),
    due_at        TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    resolved_at   TIMESTAMPTZ,
    closed_at     TIMESTAMPTZ
);
CREATE INDEX idx_tickets_status       ON tickets(status);
CREATE INDEX idx_tickets_assignee     ON tickets(assignee_id) WHERE assignee_id IS NOT NULL;
CREATE INDEX idx_tickets_requester    ON tickets(requester_id);
CREATE INDEX idx_tickets_created_at   ON tickets(created_at DESC);

CREATE TABLE ticket_comments (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id   BIGINT       NOT NULL REFERENCES users(id),
    body        TEXT         NOT NULL,
    is_internal BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_ticket ON ticket_comments(ticket_id);

CREATE TABLE ticket_history (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    actor_id    BIGINT       NOT NULL REFERENCES users(id),
    event_type  VARCHAR(32)  NOT NULL,  -- CREATED, STATUS_CHANGED, ASSIGNED, PRIORITY_CHANGED, ...
    field       VARCHAR(32),
    old_value   TEXT,
    new_value   TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_history_ticket ON ticket_history(ticket_id);

CREATE TABLE attachments (
    id             BIGSERIAL PRIMARY KEY,
    ticket_id      BIGINT       NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    comment_id     BIGINT       REFERENCES ticket_comments(id) ON DELETE SET NULL,
    uploader_id    BIGINT       NOT NULL REFERENCES users(id),
    file_path      VARCHAR(512) NOT NULL,
    original_name  VARCHAR(255) NOT NULL,
    size_bytes     BIGINT       NOT NULL,
    mime           VARCHAR(128) NOT NULL,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
```

Ticket `code` is generated by the service layer: `IT-<YYYY>-<zero-padded sequence per year>`. A small `ticket_sequence` helper table (or a PostgreSQL sequence per year) keeps it monotonic without locking.

---

## 7. API Design

All endpoints are under `/api/v1`. Response envelope:

```json
{ "success": true, "data": { ... }, "error": null, "meta": { "page": 0, "size": 20, "total": 137 } }
```

Errors:

```json
{
  "success": false,
  "data": null,
  "error": { "code": "TICKET_NOT_FOUND", "message": "..." }
}
```

### Auth

- `POST /api/v1/auth/login` → `{ accessToken, user }` (refresh token in httpOnly cookie)
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET  /api/v1/auth/me`

### Tickets

- `GET    /api/v1/tickets?status=&assigneeId=&categoryId=&priority=&q=&page=&size=&sort=`
- `POST   /api/v1/tickets`
- `GET    /api/v1/tickets/{id}` (full detail, comments, history, attachments)
- `PATCH  /api/v1/tickets/{id}` (status/priority/category/assignee)
- `POST   /api/v1/tickets/{id}/comments`
- `POST   /api/v1/tickets/{id}/attachments` (multipart)
- `GET    /api/v1/tickets/{id}/attachments/{attId}` (download, checks access)

### Dashboard

- `GET /api/v1/dashboard/summary` → stat cards
- `GET /api/v1/dashboard/by-assignee`
- `GET /api/v1/dashboard/trend?days=14`

### Admin

- `GET    /api/v1/admin/users`
- `POST   /api/v1/admin/users`
- `PATCH  /api/v1/admin/users/{id}` (change role, deactivate, reset password)
- `GET    /api/v1/admin/categories`
- `POST   /api/v1/admin/categories`
- `PATCH  /api/v1/admin/categories/{id}`

Authorization is enforced via `@PreAuthorize("hasRole('ADMIN')")` on controller methods; ticket-scoped checks (requester can only see own) live in the service layer.

---

## 8. Frontend Design

### Pages

1. **Login** — username + password.
2. **Ticket List** (`/tickets`) — filterable table, role-aware default filter (`my open` vs `all open`).
3. **Ticket Detail** (`/tickets/:code`) — left: title/description/metadata; right sidebar: status, priority, assignee, category controls; below: unified timeline of comments + history events; composer at the bottom with "Internal note" toggle (IT only).
4. **New Ticket** (`/tickets/new`) — form with title, description (markdown editor), category, priority, attachments.
5. **Dashboard** (`/dashboard`) — stat cards + charts. IT_STAFF/ADMIN only.
6. **Admin › Users** (`/admin/users`) — CRUD, password reset.
7. **Admin › Categories** (`/admin/categories`).
8. **Profile** (`/me`) — change own password.

### Cross-cutting

- Layout: top nav (logo, search, user menu), left sidebar (role-filtered links), main content area.
- Dark mode via Tailwind `dark:` classes + user preference in localStorage.
- Toasts for action feedback (shadcn `sonner`).
- i18n ready: all strings go through a `t()` helper; we ship one locale in v1 but wire the plumbing.

---

## 9. Deployment

Single host, three containers, one `docker-compose.yml`. Target: any modern Linux (Ubuntu 22.04/24.04, Debian 12, Rocky 9) with Docker 24+ installed.

### 9.1 docker-compose.yml (sketch)

```yaml
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_DB: tickets
      POSTGRES_USER: tickets
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    volumes:
      - db-data:/var/lib/postgresql/data
    secrets: [db_password]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U tickets"]
      interval: 10s

  backend:
    image: ticket-system/backend:${VERSION:-latest}
    restart: unless-stopped
    depends_on:
      db: { condition: service_healthy }
    environment:
      SPRING_PROFILES_ACTIVE: prod
      SPRING_DATASOURCE_URL: jdbc:postgresql://db:5432/tickets
      SPRING_DATASOURCE_USERNAME: tickets
      SPRING_DATASOURCE_PASSWORD_FILE: /run/secrets/db_password
      APP_JWT_SECRET_FILE: /run/secrets/jwt_secret
      APP_UPLOAD_DIR: /data/attachments
    volumes:
      - attachments:/data/attachments
    secrets: [db_password, jwt_secret]

  web:
    image: ticket-system/web:${VERSION:-latest} # nginx + built static SPA
    restart: unless-stopped
    depends_on: [backend]
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/certs:/etc/nginx/certs:ro

volumes:
  db-data:
  attachments:

secrets:
  db_password:
    file: ./secrets/db_password.txt
  jwt_secret:
    file: ./secrets/jwt_secret.txt
```

### 9.2 Deploy steps

```bash
# on a fresh Linux host
git clone <repo> /opt/ticket-system && cd /opt/ticket-system
mkdir -p secrets
openssl rand -base64 32 > secrets/db_password.txt
openssl rand -base64 64 > secrets/jwt_secret.txt
chmod 600 secrets/*
docker compose pull
docker compose up -d
docker compose exec backend java -jar app.jar --create-admin  # one-time admin bootstrap
```

### 9.3 Build & release

- Backend image: multi-stage Dockerfile (gradle build → eclipse-temurin:21-jre runtime).
- Frontend image: multi-stage (node:20-alpine build → nginx:1.27-alpine runtime with our `nginx.conf`).
- CI (GitHub Actions or company GitLab) publishes versioned tags; prod pins to a tag, not `latest`.

### 9.4 Backups

- `pg_dump` nightly via a sidecar cron container writing to `/var/backups/tickets/`.
- `attachments` volume rsynced to off-box storage nightly.
- Document restore procedure in `docs/OPERATIONS.md` (separate file, written alongside first deploy).

### 9.5 Observability

- Backend exposes `/actuator/health` and `/actuator/metrics` (Prometheus format).
- Structured JSON logs to stdout, collected by the host's log agent (journald or whatever is already in place).
- No APM in v1; revisit if traffic grows.

---

## 10. Security

- HTTPS terminated at nginx; HTTP redirects to HTTPS.
- Passwords: BCrypt cost 12. Password reset by admin only in v1.
- JWT access token 8 h, refresh token 7 d; refresh token is httpOnly, Secure, SameSite=Lax cookie.
- CSRF: SPA uses `Bearer` token header for mutating calls, so stateless CSRF; refresh endpoint uses double-submit cookie.
- CORS locked to the deployed origin.
- SQL: MyBatis parameter binding everywhere — **no string concatenation in mappers** (lint rule + code review).
- File uploads: whitelist mime types, enforce size cap, store under UUID names, serve with `Content-Disposition: attachment`.
- Rate limiting: Bucket4j on `/auth/login` (10/min/IP) and on ticket creation (30/min/user).
- Audit: every admin action (user create, role change, password reset) is written to `ticket_history`-style audit table.
- Secrets only via Docker secrets / env files, never in the image.

---

## 11. Future Work / Roadmap

1. **Email intake** — implement `MailSender` and add an IMAP poller that converts incoming mail to tickets, threading on `In-Reply-To`.
2. **Notifications** — in-app + email on assignment, status change, new comment.
3. **SSO** — OIDC (Google Workspace / Azure AD) to replace manual user creation.
4. **SLA policies** — configurable per priority/category, with breach alerts.
5. **Saved views & bulk actions** on the ticket list.
6. **Knowledge base / canned responses** linked from the reply composer.
7. **Virus scan on attachments** (ClamAV sidecar).
8. **Export** — CSV export of tickets for auditors.

---

## 12. Open Questions

- Do we need Chinese localization on day 1, or is English-only acceptable while we validate the workflow? (Affects v1 scope for i18n content, not plumbing.)
- Authentication: is plain username/password acceptable for v1, or does IT policy require MFA (TOTP) before rollout?
- Attachment retention: keep forever, or purge after ticket-close + N months?
- Who owns ticket reopens — only the original requester, or any IT staff too?

Please mark answers inline before we move to the implementation plan.

Question Answer:

1. We need Chinese localization
2. Plain username and password is fine
3. keep forever
4. Any IT staff

We can add some local s3 file storage if needed.
