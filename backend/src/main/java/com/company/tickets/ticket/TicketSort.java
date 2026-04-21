package com.company.tickets.ticket;

import java.util.Map;

public final class TicketSort {
    private static final Map<String, String> ALLOWED = Map.of(
            "created_desc",  "created_at DESC",
            "created_asc",   "created_at ASC",
            "updated_desc",  "updated_at DESC",
            "updated_asc",   "updated_at ASC",
            "priority_desc", "CASE priority WHEN 'URGENT' THEN 4 WHEN 'HIGH' THEN 3 WHEN 'NORMAL' THEN 2 ELSE 1 END DESC, created_at DESC",
            "due_asc",       "due_at ASC NULLS LAST, created_at DESC"
    );
    public static final String DEFAULT = "created_at DESC";

    private TicketSort() {}

    public static String resolve(String key) {
        if (key == null || key.isBlank()) return DEFAULT;
        return ALLOWED.getOrDefault(key, DEFAULT);
    }
}
