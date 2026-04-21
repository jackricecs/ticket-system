package com.company.tickets.ticket;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class TicketHistory {
    private Long id;
    private Long ticketId;
    private Long actorId;
    private String eventType;
    private String field;
    private String oldValue;
    private String newValue;
    private OffsetDateTime createdAt;
}
