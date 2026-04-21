package com.company.tickets.auth.dto;

import com.company.tickets.user.dto.UserDto;

public record LoginResponse(
        String accessToken,
        long expiresInSeconds,
        UserDto user
) {
}
