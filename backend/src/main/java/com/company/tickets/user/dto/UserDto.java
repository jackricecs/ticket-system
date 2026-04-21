package com.company.tickets.user.dto;

import com.company.tickets.user.User;

import java.time.OffsetDateTime;

public record UserDto(
        long id,
        String username,
        String email,
        String fullName,
        String role,
        boolean active,
        OffsetDateTime createdAt
) {
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getUsername(), u.getEmail(),
                u.getFullName(), u.getRole(), u.isActive(), u.getCreatedAt());
    }
}
