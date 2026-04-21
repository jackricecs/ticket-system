package com.company.tickets.ticket.dto;

import com.company.tickets.ticket.Attachment;

import java.time.OffsetDateTime;

public record AttachmentDto(
        long id,
        long ticketId,
        Long commentId,
        long uploaderId,
        String originalName,
        long sizeBytes,
        String mime,
        OffsetDateTime createdAt
) {
    public static AttachmentDto from(Attachment a) {
        return new AttachmentDto(a.getId(), a.getTicketId(), a.getCommentId(), a.getUploaderId(),
                a.getOriginalName(), a.getSizeBytes(), a.getMime(), a.getCreatedAt());
    }
}
