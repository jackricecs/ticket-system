# Tickets

Core of the system. Endpoints cover list, create, read, update (status/priority/assignee/category/title/description), comments, and attachments.

Paths accept either the numeric `id` or the human `code` (`IT-2026-0042`) as `{idOrCode}` — both are resolved transparently.

## Access model

- `REQUESTER` sees and edits only tickets where `requesterId == self.id`.
- `IT_STAFF` and `ADMIN` see and edit everything.
- Status/priority/assignee changes require `IT_STAFF`+, except **requesters may reopen their own `RESOLVED` ticket** (i.e. transition `RESOLVED → OPEN`).
- Internal notes (`internal: true` on comments) are only visible to `IT_STAFF`+ and only postable by `IT_STAFF`+.

## Enums

- **Priority:** `LOW`, `NORMAL`, `HIGH`, `URGENT` (SLA: 7d / 3d / 24h / 4h; drives `dueAt`).
- **Status:** `NEW`, `OPEN`, `IN_PROGRESS`, `ON_HOLD`, `RESOLVED`, `CLOSED`, `CANCELLED`.

### Allowed transitions

| From | → Allowed |
| --- | --- |
| `NEW` | `OPEN`, `CANCELLED` |
| `OPEN` | `IN_PROGRESS`, `ON_HOLD`, `CANCELLED` |
| `IN_PROGRESS` | `ON_HOLD`, `RESOLVED`, `CANCELLED` |
| `ON_HOLD` | `IN_PROGRESS`, `CANCELLED` |
| `RESOLVED` | `CLOSED`, `OPEN` (reopen) |
| `CLOSED` | `OPEN` (reopen) |
| `CANCELLED` | — (terminal) |

Illegal transitions return `409 INVALID_STATUS_TRANSITION`.

---

## Ticket summary (list items)

```json
{
  "id": 42,
  "code": "IT-2026-0042",
  "title": "VPN disconnects every 30 minutes",
  "categoryId": 20,
  "priority": "HIGH",
  "status": "IN_PROGRESS",
  "requesterId": 17,
  "assigneeId": 7,
  "dueAt": "2026-04-22T13:18:42Z",
  "createdAt": "2026-04-21T13:18:42Z",
  "updatedAt": "2026-04-21T14:02:11Z"
}
```

## Ticket detail

```json
{
  "id": 42,
  "code": "IT-2026-0042",
  "title": "VPN disconnects every 30 minutes",
  "description": "…markdown…",
  "categoryId": 20,
  "priority": "HIGH",
  "status": "IN_PROGRESS",
  "requesterId": 17,
  "assigneeId": 7,
  "dueAt": "2026-04-22T13:18:42Z",
  "createdAt": "2026-04-21T13:18:42Z",
  "updatedAt": "2026-04-21T14:02:11Z",
  "resolvedAt": null,
  "closedAt": null,
  "comments":    [ /* CommentDto[] */ ],
  "history":     [ /* HistoryEventDto[] */ ],
  "attachments": [ /* AttachmentDto[] */ ]
}
```

### `CommentDto`

```json
{
  "id": 100,
  "ticketId": 42,
  "authorId": 7,
  "body": "Replaced the wireless driver, will monitor.",
  "internal": false,
  "createdAt": "2026-04-21T14:02:11Z"
}
```

### `HistoryEventDto`

```json
{
  "id": 200,
  "ticketId": 42,
  "actorId": 7,
  "eventType": "STATUS_CHANGED",
  "field": "status",
  "oldValue": "OPEN",
  "newValue": "IN_PROGRESS",
  "createdAt": "2026-04-21T13:45:00Z"
}
```

Event types emitted: `CREATED`, `STATUS_CHANGED`, `ASSIGNED`, `PRIORITY_CHANGED`, `CATEGORY_CHANGED`, `FIELD_CHANGED`, `COMMENTED`.

### `AttachmentDto`

```json
{
  "id": 300,
  "ticketId": 42,
  "commentId": null,
  "uploaderId": 17,
  "originalName": "wifi-log.txt",
  "sizeBytes": 18432,
  "mime": "text/plain",
  "createdAt": "2026-04-21T13:20:00Z"
}
```

---

## GET `/tickets`

**Auth:** any authenticated user. Result set is automatically scoped: requesters see only their own tickets.

**Query:**

| Param | Type | Notes |
| --- | --- | --- |
| `status` | csv of statuses | e.g. `OPEN,IN_PROGRESS` |
| `assigneeId` | long | Exact match |
| `requesterId` | long | Exact match (ignored/overridden for requesters) |
| `categoryId` | long | |
| `priority` | enum | |
| `q` | string | Matches title/description/code (case-insensitive) |
| `unassigned` | boolean | `true` to only show `assignee_id IS NULL` |
| `page` | int | Default `0` |
| `size` | int | Default `20`, max `100` |
| `sort` | key | See below |

**Allowed `sort` keys:** `created_desc` (default), `created_asc`, `updated_desc`, `updated_asc`, `priority_desc`, `due_asc`. Unknown keys silently fall back to `created_desc`.

**Response 200:** `data: TicketSummary[]` with `meta` pagination.

---

## POST `/tickets`

**Auth:** any authenticated user.

**Request:**

```json
{
  "title": "VPN disconnects every 30 minutes",
  "description": "Started on Monday after the IT update…",
  "categoryId": 20,
  "priority": "HIGH"
}
```

| Field | Rules |
| --- | --- |
| `title` | 1–200 chars |
| `description` | 1–20000 chars (Markdown) |
| `categoryId` | required; category must be `active` |
| `priority` | `LOW` \| `NORMAL` \| `HIGH` \| `URGENT` |

Server-set fields:
- `code` = `IT-<year>-<4-digit seq>` (monotonic per year)
- `status` = `NEW`
- `requesterId` = current user
- `dueAt` = `now + SLA(priority)`
- A `CREATED` history event is written.

**Auto-assignment** (see [`preferences.md`](./preferences.md)): if
`app.auto-assign.enabled=true` (the default) and at least one eligible staff
is under their concurrent cap, the ticket is immediately assigned and
transitioned to `OPEN`. The response body already reflects the new
`assigneeId`, `status`, and the two additional history events attributed to
the seeded `system` user (`ASSIGNED` + `STATUS_CHANGED`).

**Response 201:** the full ticket detail object.

**Errors:**
- `400 VALIDATION_FAILED` / `400 BAD_REQUEST` (inactive category)
- `404 CATEGORY_NOT_FOUND`

---

## GET `/tickets/{idOrCode}`

**Auth:** any authenticated user (requesters must own the ticket).

**Response 200:** the full ticket detail object.

**Errors:**
- `404 TICKET_NOT_FOUND`
- `403 FORBIDDEN` — requester trying to read someone else's ticket

---

## PATCH `/tickets/{idOrCode}`

Partial update. Any field omitted leaves that attribute unchanged. Every actual change emits a history event.

**Auth:** any authenticated user (scoped). Field-level rules:

| Field | Who may change |
| --- | --- |
| `title`, `description`, `categoryId` | requester (own ticket) or staff |
| `priority` | `IT_STAFF`+ only |
| `assignee` | `IT_STAFF`+ only; assignee must be active staff |
| `status` | `IT_STAFF`+ only; **except** requester may `RESOLVED → OPEN` on own ticket |

**Request (all fields optional):**

```json
{
  "title": "VPN disconnects every 30 minutes on laptop A7",
  "description": "…",
  "categoryId": 20,
  "priority": "URGENT",
  "status": "IN_PROGRESS",
  "assignee": { "id": 7 }
}
```

Unassign a ticket by setting `"assignee": { "id": null }`. Omit the `assignee` field entirely to leave the assignment alone.

**Side effects:**
- First assignment out of `NEW` auto-transitions the ticket to `OPEN` (unless `status` is also being set in the same request).
- Transitioning to `RESOLVED` sets `resolvedAt`; to `CLOSED` sets `closedAt`; reopening clears `resolvedAt`.
- Priority changes recompute `dueAt` from `now + SLA(priority)`.

**Response 200:** the full ticket detail object.

**Errors:**
- `403 FORBIDDEN` — insufficient role for the attempted change
- `404 TICKET_NOT_FOUND` / `404 CATEGORY_NOT_FOUND`
- `409 INVALID_STATUS_TRANSITION`
- `400 BAD_REQUEST` — invalid assignee (inactive or non-staff)

---

## POST `/tickets/{idOrCode}/comments`

Append a comment to the timeline. Bumps the ticket's `updatedAt`. Emits a `COMMENTED` history event.

**Auth:** any authenticated user (scoped). `internal: true` requires `IT_STAFF`+.

**Request:**

```json
{
  "body": "I tried rebooting, still broken.",
  "internal": false
}
```

| Field | Rules |
| --- | --- |
| `body` | 1–20000 chars |
| `internal` | optional boolean, defaults to `false` |

**Response 201:** the created `CommentDto`.

**Errors:**
- `403 FORBIDDEN` — non-staff tried `internal: true`, or requester commented on someone else's ticket

---

## POST `/tickets/{idOrCode}/attachments`

Upload a file against a ticket. Multipart with field name `file`.

**Auth:** any authenticated user (scoped).

**Request:** `multipart/form-data` with a `file` part.

**Constraints:**
- Max size: `app.upload.max-file-size-bytes` (default 25 MB).
- Allowed MIME types: PNG, JPEG, GIF, WebP, PDF, plain text, CSV, ZIP, Office (docx/xlsx/pptx/doc/xls), and `application/octet-stream`.
- File is stored under `<upload-dir>/<ticketId>/<uuid>_<sanitized-name>`. The sanitized name keeps only `[A-Za-z0-9._-]`.

**Response 201:** the created `AttachmentDto`.

**Errors:**
- `400 BAD_REQUEST` — empty file or disallowed MIME
- `413 PAYLOAD_TOO_LARGE`

Example (curl):

```bash
curl -X POST http://localhost:8080/api/v1/tickets/IT-2026-0042/attachments \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@./wifi-log.txt"
```

---

## GET `/tickets/{idOrCode}/attachments/{attId}`

Stream the stored file back to the caller.

**Auth:** any authenticated user (scoped — requester must own the ticket).

**Response 200:**
- `Content-Type` = stored MIME
- `Content-Length` = stored size
- `Content-Disposition: attachment; filename="<ascii-safe>"; filename*=UTF-8''<rfc5987>`

**Errors:**
- `404 NOT_FOUND` — attachment not found or belongs to a different ticket
- `403 FORBIDDEN` — requester without read access
