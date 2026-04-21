package com.company.tickets.ticket;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class TicketComment {
    private Long id;
    private Long ticketId;
    private Long authorId;
    private String body;
    private boolean internal;
    private OffsetDateTime createdAt;
}
