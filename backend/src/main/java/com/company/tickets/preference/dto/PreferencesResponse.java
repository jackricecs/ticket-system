package com.company.tickets.preference.dto;

import java.util.List;

public record PreferencesResponse(
        long userId,
        List<Long> categoryIds,
        Integer concurrentThreshold,
        int effectiveThreshold,
        boolean autoAssignEnabled,
        int currentLoad
) {
}
