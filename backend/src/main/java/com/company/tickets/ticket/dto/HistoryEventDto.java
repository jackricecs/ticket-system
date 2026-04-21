package com.company.tickets.ticket.dto;

import com.company.tickets.ticket.TicketHistory;

import java.time.OffsetDateTime;

public record HistoryEventDto(
        long id,
        long ticketId,
        long actorId,
        String eventType,
        String field,
        String oldValue,
        String newValue,
        OffsetDateTime createdAt
) {
    public static HistoryEventDto from(TicketHistory h) {
        return new HistoryEventDto(h.getId(), h.getTicketId(), h.getActorId(),
                h.getEventType(), h.getField(), h.getOldValue(), h.getNewValue(), h.getCreatedAt());
    }
}
