package com.company.tickets.ticket.dto;

import com.company.tickets.ticket.TicketComment;

import java.time.OffsetDateTime;

public record CommentDto(
        long id,
        long ticketId,
        long authorId,
        String body,
        boolean internal,
        OffsetDateTime createdAt
) {
    public static CommentDto from(TicketComment c) {
        return new CommentDto(c.getId(), c.getTicketId(), c.getAuthorId(),
                c.getBody(), c.isInternal(), c.getCreatedAt());
    }
}
