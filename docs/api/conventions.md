# Conventions

## Response envelope

Every JSON response — success or failure — uses the same envelope:

```json
{
  "success": true,
  "data":    { ... },
  "error":   null,
  "meta":    null
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `success` | boolean | `true` on 2xx, `false` otherwise |
| `data` | any \| null | Present on success; payload described per-endpoint |
| `error` | object \| null | Present on failure: `{ "code": string, "message": string }` |
| `meta` | object \| null | Pagination metadata when applicable (see below) |

Error example:

```json
{
  "success": false,
  "data": null,
  "error": { "code": "TICKET_NOT_FOUND", "message": "Ticket not found" },
  "meta": null
}
```

## Authentication

- Mutating and read endpoints require a Bearer access token:
  `Authorization: Bearer <accessToken>`
- Access tokens are JWTs (HS256, 8h TTL). Claims: `sub` (user id), `username`, `role`, `iss`, `iat`, `exp`.
- A refresh token is issued as an httpOnly `refresh_token` cookie scoped to `/api/v1/auth`. Rotated on every refresh.
- Roles: `REQUESTER`, `IT_STAFF`, `ADMIN`.

Clients should:
1. Call `POST /api/v1/auth/login` and store `accessToken` in memory.
2. Send `Authorization: Bearer <accessToken>` on every request.
3. On HTTP 401 with code `UNAUTHORIZED`, call `POST /api/v1/auth/refresh` (browser sends the cookie automatically) and retry.

## Pagination

List endpoints accept `page` and `size` query params and return `meta`:

```
GET /api/v1/tickets?page=0&size=20
```

```json
{
  "success": true,
  "data": [ /* items */ ],
  "error": null,
  "meta": { "page": 0, "size": 20, "total": 137 }
}
```

- `page` is zero-indexed. Default `0`.
- `size` default `20`, capped at `100`, minimum `1`.

## Sorting

Where sorting is supported, the endpoint lists allowed `sort` keys. Unknown keys fall back to the endpoint's default — they are never passed through to SQL raw.

## Timestamps

All timestamps are ISO-8601 with offset (e.g. `2026-04-21T13:18:42Z`). Server stores as `TIMESTAMPTZ` (UTC).

## HTTP status → error code

| HTTP | Error code(s) | Meaning |
| --- | --- | --- |
| 400 | `BAD_REQUEST`, `VALIDATION_FAILED` | Malformed request / failed validation |
| 401 | `UNAUTHORIZED`, `INVALID_CREDENTIALS` | Not authenticated or bad credentials |
| 403 | `FORBIDDEN` | Authenticated but not allowed |
| 404 | `NOT_FOUND`, `TICKET_NOT_FOUND`, `USER_NOT_FOUND`, `CATEGORY_NOT_FOUND` | Resource missing |
| 409 | `CONFLICT`, `USERNAME_TAKEN`, `EMAIL_TAKEN`, `INVALID_STATUS_TRANSITION` | Business rule / uniqueness |
| 413 | `PAYLOAD_TOO_LARGE` | Upload over `app.upload.max-file-size-bytes` |
| 429 | `RATE_LIMITED` | Too many login attempts (10/min/IP) |
| 500 | `INTERNAL_ERROR` | Unhandled server error |

`VALIDATION_FAILED` messages include field names:

```json
{ "code": "VALIDATION_FAILED", "message": "title: must not be blank; priority: must match \"^(LOW|NORMAL|HIGH|URGENT)$\"" }
```

## CORS

Origins are configured via `app.cors.allowed-origins` (see `backend/src/main/resources/application.yml`). Credentials are enabled so the refresh cookie works cross-origin during development.

## Content types

- JSON endpoints: `application/json` request and response.
- File uploads: `multipart/form-data` (attachment part name is `file`).
- Downloads: original content type with `Content-Disposition: attachment`.
