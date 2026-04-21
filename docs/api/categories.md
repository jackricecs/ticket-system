# Categories

Categories classify tickets (Hardware, Network, Account, Software, etc.).

## Category object

```json
{
  "id": 10,
  "name": "Hardware",
  "description": "Laptops, monitors, peripherals, printers",
  "active": true,
  "sortOrder": 10
}
```

---

## GET `/categories` — active list

Used by the "New ticket" form. Returns only `active = true` categories, sorted by `sortOrder` then `name`.

**Auth:** any authenticated user.

**Response 200:**

```json
{
  "success": true,
  "data": [
    { "id": 10, "name": "Hardware", "description": "...", "active": true, "sortOrder": 10 },
    { "id": 20, "name": "Network",  "description": "...", "active": true, "sortOrder": 20 }
  ]
}
```

---

## GET `/admin/categories` — full list

Includes inactive categories.

**Auth:** `ADMIN`.

**Response 200:** same shape as above, including `active: false` rows.

---

## POST `/admin/categories`

**Auth:** `ADMIN`.

**Request:**

```json
{
  "name": "Printer",
  "description": "Printer & copier issues",
  "active": true,
  "sortOrder": 15
}
```

| Field | Rules |
| --- | --- |
| `name` | required, 1–64 chars, unique |
| `description` | optional, ≤1000 chars |
| `active` | optional, default `true` |
| `sortOrder` | optional, default `0` |

**Response 201:** the created category.

**Errors:**
- `400 VALIDATION_FAILED`
- `409 CONFLICT` — name already exists

---

## PATCH `/admin/categories/{id}`

Replace category attributes. `name` must still be provided (required by the validator); other fields optional.

**Auth:** `ADMIN`.

**Request:**

```json
{
  "name": "Printer",
  "description": "Printers, copiers, scanners",
  "active": true,
  "sortOrder": 15
}
```

**Response 200:** the updated category.

**Errors:**
- `404 CATEGORY_NOT_FOUND`
- `409 CONFLICT` — name collides with another category
