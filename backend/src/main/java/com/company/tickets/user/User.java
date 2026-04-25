package com.company.tickets.user;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class User {
    private Long id;
    private String username;
    private String email;
    private String passwordHash;
    private String fullName;
    private String role;
    private boolean active;
    private OffsetDateTime createdAt;
    private Integer concurrentThreshold;
    private boolean autoAssignEnabled;
}
