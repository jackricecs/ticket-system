# Users

Admin endpoints for user management plus two self-service helpers. All endpoints require authentication.

## User object

```json
{
  "id": 42,
  "username": "alice",
  "email": "alice@company.local",
  "fullName": "Alice Chen",
  "role": "IT_STAFF",
  "active": true,
  "createdAt": "2026-04-10T09:12:03Z",
  "concurrentThreshold": null,
  "autoAssignEnabled": true
}
```

`role` ∈ `REQUESTER`, `IT_STAFF`, `ADMIN`.

`concurrentThreshold` — per-user cap for the auto-assignment engine, or `null`
to inherit `app.auto-assign.default-threshold`. Only meaningful for staff.
See [`preferences.md`](./preferences.md).

`autoAssignEnabled` — per-user switch for the auto-assignment engine.
When `false`, the staff is never auto-picked (manual assignment still works).

---

## GET `/admin/users` — list

**Auth:** `ADMIN`.

**Query:**

| Param | Type | Notes |
| --- | --- | --- |
| `q` | string | Case-insensitive match against username/email/full name |
| `role` | enum | `REQUESTER` \| `IT_STAFF` \| `ADMIN` |
| `active` | boolean | Filter by active flag |
| `page` | int | Default `0` |
| `size` | int | Default `20`, max `100` |

**Response 200:**

```json
{
  "success": true,
  "data": [ /* UserDto[] */ ],
  "meta": { "page": 0, "size": 20, "total": 5 }
}
```

---

## GET `/admin/users/{id}`

**Auth:** `ADMIN`.

**Response 200:** the user object.

**Errors:** `404 USER_NOT_FOUND`.

---

## POST `/admin/users`

Create a user. Password is BCrypt-hashed server-side.

**Auth:** `ADMIN`.

**Request:**

```json
{
  "username": "bob",
  "email": "bob@company.local",
  "password": "at-least-8-chars",
  "fullName": "Bob Wu",
  "role": "REQUESTER"
}
```

| Field | Rules |
| --- | --- |
| `username` | 3–64 chars, `[a-zA-Z0-9._-]`, unique |
| `email` | valid email, ≤255 chars, unique |
| `password` | 8–128 chars |
| `fullName` | 1–128 chars |
| `role` | `REQUESTER` \| `IT_STAFF` \| `ADMIN` |

**Response 201:** the created user object.

**Errors:**
- `400 VALIDATION_FAILED`
- `409 USERNAME_TAKEN`
- `409 EMAIL_TAKEN`

---

## PATCH `/admin/users/{id}`

Partial update. Omit any field to leave it unchanged.

**Auth:** `ADMIN`.

**Request (all fields optional):**

```json
{
  "email": "bob.new@company.local",
  "fullName": "Robert Wu",
  "role": "IT_STAFF",
  "active": false,
  "concurrentThreshold": 8,
  "autoAssignEnabled": true
}
```

| Field | Rules |
| --- | --- |
| `concurrentThreshold` | optional int 0–1000, or `null` to reset to the global default |
| `autoAssignEnabled` | optional boolean |

**Response 200:** the updated user object.

**Errors:**
- `404 USER_NOT_FOUND`
- `409 EMAIL_TAKEN`
- `400 VALIDATION_FAILED` — threshold out of range

---

## POST `/admin/users/{id}/password-reset`

Admin sets a new password on behalf of a user. Password is re-hashed.

**Auth:** `ADMIN`.

**Request:**

```json
{ "newPassword": "at-least-8-chars" }
```

**Response 200:** `data: null`.

**Errors:**
- `404 USER_NOT_FOUND`
- `400 VALIDATION_FAILED`

---

## GET `/users/staff`

Return active IT staff (role `IT_STAFF` or `ADMIN`) — useful for populating the assignee picker.

**Auth:** `IT_STAFF` or `ADMIN`.

**Response 200:**

```json
{
  "success": true,
  "data": [
    { "id": 3, "username": "admin", "email": "...", "fullName": "System Administrator", "role": "ADMIN", "active": true, "createdAt": "..." },
    { "id": 7, "username": "alice", "email": "...", "fullName": "Alice Chen",           "role": "IT_STAFF", "active": true, "createdAt": "..." }
  ]
}
```

---

## POST `/me/password`

Change your own password. Requires the current password as a basic re-auth check.

**Auth:** any authenticated user.

**Request:**

```json
{
  "currentPassword": "old-one",
  "newPassword": "new-one-8-plus"
}
```

**Response 200:** `data: null`.

**Errors:**
- `401 INVALID_CREDENTIALS` — `currentPassword` doesn't match
- `400 VALIDATION_FAILED`
