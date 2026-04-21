package com.company.tickets.auth;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class RefreshToken {
    private Long id;
    private Long userId;
    private String tokenHash;
    private OffsetDateTime expiresAt;
    private boolean revoked;
    private OffsetDateTime createdAt;
}
