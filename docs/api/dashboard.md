# Dashboard

Aggregate views for the IT team. All endpoints require `IT_STAFF` or `ADMIN`.

Backed by a handful of pre-built PostgreSQL aggregates over the `tickets` table — see `backend/src/main/resources/mapper/DashboardMapper.xml` for the actual SQL.

---

## GET `/dashboard/summary`

Top-line counters used for the dashboard stat cards.

**Auth:** `IT_STAFF` or `ADMIN`.

**Response 200:**

```json
{
  "success": true,
  "data": {
    "byStatus": {
      "NEW": 3,
      "OPEN": 12,
      "IN_PROGRESS": 5,
      "ON_HOLD": 2,
      "RESOLVED": 1,
      "CLOSED": 214,
      "CANCELLED": 7
    },
    "overdue": 4,
    "closedToday": 3,
    "newThisWeek": 18
  }
}
```

| Field | Definition |
| --- | --- |
| `byStatus` | Map of status → total rows. Statuses with zero rows are omitted. |
| `overdue` | Tickets with `due_at < now()` and status ∉ {`RESOLVED`, `CLOSED`, `CANCELLED`}. |
| `closedToday` | Tickets where `closed_at >= start of today (UTC)`. |
| `newThisWeek` | Tickets where `created_at >= now - 7 days`. |

---

## GET `/dashboard/by-assignee`

Open workload per IT staff member (one row per active `IT_STAFF` / `ADMIN`, even those with zero tickets).

**Auth:** `IT_STAFF` or `ADMIN`.

**Response 200:**

```json
{
  "success": true,
  "data": [
    { "assigneeId": 3, "assigneeName": "System Administrator", "open": 2, "inProgress": 1, "onHold": 0 },
    { "assigneeId": 7, "assigneeName": "Alice Chen",           "open": 4, "inProgress": 3, "onHold": 1 }
  ]
}
```

Counts only include `OPEN`, `IN_PROGRESS`, `ON_HOLD` — other statuses are considered not-current-workload.

---

## GET `/dashboard/trend`

Daily buckets of tickets created and closed over the last N days.

**Auth:** `IT_STAFF` or `ADMIN`.

**Query:**

| Param | Type | Notes |
| --- | --- | --- |
| `days` | int | Window size. Default `14`, min `1`, max `90`. |

**Response 200:**

```json
{
  "success": true,
  "data": {
    "from": "2026-04-08",
    "to":   "2026-04-21",
    "created": [
      { "date": "2026-04-08", "count": 3 },
      { "date": "2026-04-09", "count": 1 },
      { "date": "2026-04-10", "count": 5 }
    ],
    "closed": [
      { "date": "2026-04-08", "count": 2 },
      { "date": "2026-04-10", "count": 4 }
    ]
  }
}
```

**Notes:**
- Days with zero activity are **omitted** from the arrays — the client should fill gaps when rendering.
- `date` is a calendar day (UTC). `from` is inclusive, `to` is inclusive.
