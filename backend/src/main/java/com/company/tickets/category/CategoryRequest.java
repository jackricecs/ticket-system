package com.company.tickets.category;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryRequest(
        @NotBlank @Size(max = 64) String name,
        @Size(max = 1000) String description,
        Boolean active,
        Integer sortOrder
) {
}
