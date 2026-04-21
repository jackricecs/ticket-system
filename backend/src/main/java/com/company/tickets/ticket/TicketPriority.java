package com.company.tickets.ticket;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;

import java.time.Duration;

public enum TicketPriority {
    LOW(Duration.ofDays(7)),
    NORMAL(Duration.ofDays(3)),
    HIGH(Duration.ofHours(24)),
    URGENT(Duration.ofHours(4));

    private final Duration sla;

    TicketPriority(Duration sla) {
        this.sla = sla;
    }

    public Duration sla() {
        return sla;
    }

    public static TicketPriority parse(String value) {
        try {
            return TicketPriority.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Invalid priority: " + value);
        }
    }
}
