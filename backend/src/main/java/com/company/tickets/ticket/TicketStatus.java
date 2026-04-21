package com.company.tickets.ticket;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

public enum TicketStatus {
    NEW, OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED, CANCELLED;

    // Allowed forward transitions per DESIGN.md §4.1.
    private static final Map<TicketStatus, Set<TicketStatus>> ALLOWED = Map.of(
            NEW,         EnumSet.of(OPEN, CANCELLED),
            OPEN,        EnumSet.of(IN_PROGRESS, ON_HOLD, CANCELLED),
            IN_PROGRESS, EnumSet.of(ON_HOLD, RESOLVED, CANCELLED),
            ON_HOLD,     EnumSet.of(IN_PROGRESS, CANCELLED),
            RESOLVED,    EnumSet.of(CLOSED, OPEN),   // requester can reopen
            CLOSED,      EnumSet.of(OPEN),
            CANCELLED,   EnumSet.noneOf(TicketStatus.class)
    );

    public static TicketStatus parse(String value) {
        try {
            return TicketStatus.valueOf(value);
        } catch (IllegalArgumentException ex) {
            throw new ApiException(ErrorCode.BAD_REQUEST, "Invalid status: " + value);
        }
    }

    public boolean canTransitionTo(TicketStatus next) {
        if (this == next) return true;
        return ALLOWED.getOrDefault(this, Set.of()).contains(next);
    }
}
