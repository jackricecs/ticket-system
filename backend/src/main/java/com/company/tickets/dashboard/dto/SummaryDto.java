package com.company.tickets.dashboard.dto;

import java.util.Map;

public record SummaryDto(
        Map<String, Long> byStatus,
        long overdue,
        long closedToday,
        long newThisWeek
) {
}
