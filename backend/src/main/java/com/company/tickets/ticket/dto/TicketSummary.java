package com.company.tickets.ticket.dto;

import com.company.tickets.ticket.Ticket;

import java.time.OffsetDateTime;

public record TicketSummary(
        long id,
        String code,
        String title,
        long categoryId,
        String priority,
        String status,
        long requesterId,
        Long assigneeId,
        OffsetDateTime dueAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static TicketSummary from(Ticket t) {
        return new TicketSummary(t.getId(), t.getCode(), t.getTitle(), t.getCategoryId(),
                t.getPriority(), t.getStatus(), t.getRequesterId(), t.getAssigneeId(),
                t.getDueAt(), t.getCreatedAt(), t.getUpdatedAt());
    }
}
