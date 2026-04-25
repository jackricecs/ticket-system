# Preferences & auto-assignment

Covers the endpoints that drive the preference-aware auto-assignment engine.
Background: see `DESIGN.md §4.5`.

## Concepts

- **Preferences**: a set of categories an IT staff member prefers to handle.
  When a ticket's category matches any candidate's preferences, that staff
  is chosen over non-preferred candidates — unless they are at the
  concurrent-ticket cap, in which case the algorithm falls back to the
  least-loaded staff whose cap still has room.
- **Threshold**: the concurrent cap per staff (`users.concurrent_threshold`).
  `null` means "use the global default" (`app.auto-assign.default-threshold`,
  default `10`). `0` means "opt out" — the staff is never auto-picked.
- **auto_assign_enabled**: a per-user kill switch. `FALSE` removes the
  staff from the auto-assignment pool without blocking manual assignment.
- **SYSTEM actor**: a seeded inactive user (`username = 'system'`) used as
  `actor_id` for the `ASSIGNED` / `STATUS_CHANGED` history events emitted by
  an auto-assignment. The account cannot log in.

## `StaffPreferences` object

```json
{
  "userId": 7,
  "categoryIds": [10, 20],
  "concurrentThreshold": null,
  "effectiveThreshold": 10,
  "autoAssignEnabled": true,
  "currentLoad": 3
}
```

- `concurrentThreshold` — the raw per-user override. `null` means "use default".
- `effectiveThreshold` — the resolved cap after applying the default.
- `currentLoad` — count of tickets currently assigned to the user with
  `status IN (NEW, OPEN, IN_PROGRESS, ON_HOLD)`.

---

## GET `/me/preferences`

**Auth:** `IT_STAFF` or `ADMIN`.

**Response 200:** a `StaffPreferences` for the current user.

**Errors:**
- `400 BAD_REQUEST` — the caller is a requester (no preferences available).

---

## PUT `/me/preferences`

Replace the current user's preferred categories.

**Auth:** `IT_STAFF` or `ADMIN`.

**Request:**

```json
{ "categoryIds": [10, 20] }
```

- `categoryIds`: required. Empty array clears all preferences. Duplicates are
  de-duplicated. Each id must reference an active category.

**Response 200:** the updated `StaffPreferences`.

**Errors:**
- `400 VALIDATION_FAILED` — `categoryIds` missing.
- `400 BAD_REQUEST` — category is inactive.
- `404 CATEGORY_NOT_FOUND`.

---

## GET `/admin/staff/{userId}/preferences`

**Auth:** `ADMIN`.

**Response 200:** `StaffPreferences` for the given user.

**Errors:**
- `404 USER_NOT_FOUND`.
- `400 BAD_REQUEST` — user is not IT staff / admin.

---

## PUT `/admin/staff/{userId}/preferences`

Replace the target staff's preferred categories.

**Auth:** `ADMIN`.

**Request / Response:** same shape as `PUT /me/preferences`.

---

## Changes to existing endpoints

### `PATCH /admin/users/{id}`

Accepts two new optional fields:

```json
{
  "concurrentThreshold": 8,
  "autoAssignEnabled": true
}
```

- `concurrentThreshold`: integer 0–1000, or `null` to reset to the global default.
- `autoAssignEnabled`: boolean, removes the staff from the candidate pool when `false`.

### `UserDto`

Now includes:

```json
{
  "concurrentThreshold": 8,
  "autoAssignEnabled": true
}
```

---

## Auto-assignment at ticket creation

`POST /tickets` runs the auto-assignment engine inside the same transaction
as ticket insertion. On success the response body already reflects the new
`assigneeId` and the auto-transition `NEW → OPEN`. The history array will
contain two extra events with `actorId` equal to the SYSTEM user id:

```json
[
  { "eventType": "CREATED",        "actorId": 17, ... },
  { "eventType": "ASSIGNED",       "actorId":  2, "field": "assignee_id", "oldValue": null, "newValue": "7" },
  { "eventType": "STATUS_CHANGED", "actorId":  2, "field": "status",      "oldValue": "NEW", "newValue": "OPEN" }
]
```

If no eligible staff is found (all over threshold, or all disabled), the
ticket stays `NEW`/unassigned — identical to the pre-v1.1 behaviour.

### Configuration

| Property | Env var | Default |
| --- | --- | --- |
| `app.auto-assign.enabled` | `APP_AUTO_ASSIGN_ENABLED` | `true` |
| `app.auto-assign.default-threshold` | `APP_AUTO_ASSIGN_DEFAULT_THRESHOLD` | `10` |
