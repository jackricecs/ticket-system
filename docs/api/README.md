# API Reference

Base URL: `/api/v1`

All endpoints return JSON wrapped in a standard envelope and require a Bearer token unless explicitly noted.

| Doc | Scope |
| --- | --- |
| [conventions.md](./conventions.md) | Response envelope, auth, pagination, error codes |
| [auth.md](./auth.md) | Login, refresh, logout, current user |
| [users.md](./users.md) | Admin user CRUD, staff lookup, self password change |
| [categories.md](./categories.md) | Ticket categories |
| [tickets.md](./tickets.md) | Tickets, comments, attachments |
| [dashboard.md](./dashboard.md) | IT dashboard aggregates |
| [preferences.md](./preferences.md) | Staff preferences & auto-assignment |

## Quickstart

```bash
# 1. Log in (admin bootstrap password comes from APP_BOOTSTRAP_ADMIN_PASSWORD)
curl -sS -c cookies.txt -X POST http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"change-me-now"}'

# 2. Use the accessToken from the response
TOKEN=...
curl -sS http://localhost:8080/api/v1/tickets \
  -H "Authorization: Bearer $TOKEN"
```

## Endpoint index

| Method | Path | Auth | Doc |
| ------ | ---- | ---- | --- |
| POST | `/auth/login` | public | [auth](./auth.md) |
| POST | `/auth/refresh` | refresh cookie | [auth](./auth.md) |
| POST | `/auth/logout` | refresh cookie | [auth](./auth.md) |
| GET | `/auth/me` | any | [auth](./auth.md) |
| POST | `/me/password` | any | [users](./users.md) |
| GET | `/me/preferences` | staff+ | [preferences](./preferences.md) |
| PUT | `/me/preferences` | staff+ | [preferences](./preferences.md) |
| GET | `/users/staff` | staff+ | [users](./users.md) |
| GET | `/admin/staff/{userId}/preferences` | admin | [preferences](./preferences.md) |
| PUT | `/admin/staff/{userId}/preferences` | admin | [preferences](./preferences.md) |
| GET | `/admin/users` | admin | [users](./users.md) |
| GET | `/admin/users/{id}` | admin | [users](./users.md) |
| POST | `/admin/users` | admin | [users](./users.md) |
| PATCH | `/admin/users/{id}` | admin | [users](./users.md) |
| POST | `/admin/users/{id}/password-reset` | admin | [users](./users.md) |
| GET | `/categories` | any | [categories](./categories.md) |
| GET | `/admin/categories` | admin | [categories](./categories.md) |
| POST | `/admin/categories` | admin | [categories](./categories.md) |
| PATCH | `/admin/categories/{id}` | admin | [categories](./categories.md) |
| GET | `/tickets` | any | [tickets](./tickets.md) |
| POST | `/tickets` | any | [tickets](./tickets.md) |
| GET | `/tickets/{idOrCode}` | any (scoped) | [tickets](./tickets.md) |
| PATCH | `/tickets/{idOrCode}` | any (scoped) | [tickets](./tickets.md) |
| POST | `/tickets/{idOrCode}/comments` | any (scoped) | [tickets](./tickets.md) |
| POST | `/tickets/{idOrCode}/attachments` | any (scoped) | [tickets](./tickets.md) |
| GET | `/tickets/{idOrCode}/attachments/{attId}` | any (scoped) | [tickets](./tickets.md) |
| GET | `/dashboard/summary` | staff+ | [dashboard](./dashboard.md) |
| GET | `/dashboard/by-assignee` | staff+ | [dashboard](./dashboard.md) |
| GET | `/dashboard/trend` | staff+ | [dashboard](./dashboard.md) |
| GET | `/actuator/health` | public | — |

> **Auth levels**
> - `public` — no token required
> - `any` — any authenticated user
> - `scoped` — any authenticated user, but requesters only see tickets they created
> - `staff+` — `IT_STAFF` or `ADMIN`
> - `admin` — `ADMIN` only
