package com.company.tickets.user.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
        @Email @Size(max = 255) String email,
        @Size(max = 128) String fullName,
        @Pattern(regexp = "^(REQUESTER|IT_STAFF|ADMIN)$") String role,
        Boolean active
) {
}
