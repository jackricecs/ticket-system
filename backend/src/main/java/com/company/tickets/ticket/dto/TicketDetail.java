package com.company.tickets.ticket.dto;

import com.company.tickets.ticket.Ticket;

import java.time.OffsetDateTime;
import java.util.List;

public record TicketDetail(
        long id,
        String code,
        String title,
        String description,
        long categoryId,
        String priority,
        String status,
        long requesterId,
        Long assigneeId,
        OffsetDateTime dueAt,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt,
        OffsetDateTime resolvedAt,
        OffsetDateTime closedAt,
        List<CommentDto> comments,
        List<HistoryEventDto> history,
        List<AttachmentDto> attachments
) {
    public static TicketDetail from(Ticket t,
                                    List<CommentDto> comments,
                                    List<HistoryEventDto> history,
                                    List<AttachmentDto> attachments) {
        return new TicketDetail(t.getId(), t.getCode(), t.getTitle(), t.getDescription(),
                t.getCategoryId(), t.getPriority(), t.getStatus(), t.getRequesterId(),
                t.getAssigneeId(), t.getDueAt(), t.getCreatedAt(), t.getUpdatedAt(),
                t.getResolvedAt(), t.getClosedAt(), comments, history, attachments);
    }
}
