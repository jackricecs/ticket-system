package com.company.tickets.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateTicketRequest(
        @NotBlank @Size(max = 200) String title,
        @NotBlank @Size(max = 20000) String description,
        @NotNull Long categoryId,
        @NotBlank @Pattern(regexp = "^(LOW|NORMAL|HIGH|URGENT)$") String priority
) {
}
