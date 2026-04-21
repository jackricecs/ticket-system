package com.company.tickets.ticket;

import lombok.Data;

import java.time.OffsetDateTime;

@Data
public class Attachment {
    private Long id;
    private Long ticketId;
    private Long commentId;
    private Long uploaderId;
    private String filePath;
    private String originalName;
    private long sizeBytes;
    private String mime;
    private OffsetDateTime createdAt;
}
