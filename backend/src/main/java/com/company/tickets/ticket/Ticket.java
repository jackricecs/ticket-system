package com.company.tickets.ticket;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class Ticket {
    private Long id;
    private String code;
    private String title;
    private String description;
    private Long categoryId;
    private String priority;
    private String status;
    private Long requesterId;
    private Long assigneeId;
    private OffsetDateTime dueAt;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private OffsetDateTime resolvedAt;
    private OffsetDateTime closedAt;
}
