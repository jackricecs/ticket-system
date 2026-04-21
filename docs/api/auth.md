# Auth

Base: `/api/v1/auth`

## POST `/auth/login`

Exchange username + password for an access token. Issues an httpOnly `refresh_token` cookie.

**Auth:** public. Rate-limited to 10 requests per minute per IP (HTTP 429 / `RATE_LIMITED`).

**Request:**
```json
{ "username": "alice",   "password": "••••••••" }
```

**Response 200:**
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresInSeconds": 28800,
    "user": {
      "id": 42,
      "username": "alice",
      "email": "alice@company.local",
      "fullName": "Alice Chen",
      "role": "IT_STAFF",
      "active": true,
      "createdAt": "2026-04-10T09:12:03Z"
    }
  }
}
```

Sets `Set-Cookie: refresh_token=...; HttpOnly; Secure; SameSite=Lax; Path=/api/v1/auth; Max-Age=604800`.

**Errors:**
- `401 INVALID_CREDENTIALS` — wrong username/password or inactive user
- `400 VALIDATION_FAILED` — missing fields
- `429 RATE_LIMITED` — too many attempts

---

## POST `/auth/refresh`

Rotate the refresh token and mint a fresh access token. The caller must send the `refresh_token` cookie issued at login.

**Auth:** cookie only — no `Authorization` header required.

**Request body:** none.

**Response 200:** identical to `/auth/login`.

Sets a new `refresh_token` cookie; the old one is revoked in the database.

**Errors:**
- `401 UNAUTHORIZED` — cookie missing, revoked, expired, or user deactivated

---

## POST `/auth/logout`

Revoke the caller's refresh token and clear the cookie. Safe to call even if already logged out.

**Auth:** cookie optional.

**Request body:** none.

**Response 200:**
```json
{ "success": true, "data": null, "error": null, "meta": null }
```

Sets `refresh_token=; Max-Age=0`.

> The access token itself is not revoked — clients should drop it from memory. It naturally expires within 8 hours.

---

## GET `/auth/me`

Return the current user's profile (same shape as the `user` field on login).

**Auth:** any authenticated user.

**Response 200:**
```json
{
  "success": true,
  "data": {
    "id": 42,
    "username": "alice",
    "email": "alice@company.local",
    "fullName": "Alice Chen",
    "role": "IT_STAFF",
    "active": true,
    "createdAt": "2026-04-10T09:12:03Z"
  }
}
```

**Errors:**
- `401 UNAUTHORIZED` — missing/invalid access token
