package com.company.tickets.ticket.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateTicketRequest(
        @Size(max = 200) String title,
        @Size(max = 20000) String description,
        Long categoryId,
        @Pattern(regexp = "^(LOW|NORMAL|HIGH|URGENT)$") String priority,
        @Pattern(regexp = "^(NEW|OPEN|IN_PROGRESS|ON_HOLD|RESOLVED|CLOSED|CANCELLED)$") String status,
        AssigneeUpdate assignee
) {
    // Optional envelope: { "id": 42 } sets assignee; { "id": null } unassigns; absent = no change.
    public record AssigneeUpdate(Long id) {}
}
