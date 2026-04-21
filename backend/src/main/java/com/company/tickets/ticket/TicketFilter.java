package com.company.tickets.ticket;

import java.util.List;

public record TicketFilter(
        List<String> statuses,
        Long assigneeId,
        Long requesterId,
        Long categoryId,
        String priority,
        String query,
        Boolean unassigned,
        String sort
) {
    public static Builder builder() { return new Builder(); }

    public static final class Builder {
        private List<String> statuses;
        private Long assigneeId;
        private Long requesterId;
        private Long categoryId;
        private String priority;
        private String query;
        private Boolean unassigned;
        private String sort = "created_at DESC";

        public Builder statuses(List<String> v) { this.statuses = v; return this; }
        public Builder assigneeId(Long v) { this.assigneeId = v; return this; }
        public Builder requesterId(Long v) { this.requesterId = v; return this; }
        public Builder categoryId(Long v) { this.categoryId = v; return this; }
        public Builder priority(String v) { this.priority = v; return this; }
        public Builder query(String v) { this.query = v; return this; }
        public Builder unassigned(Boolean v) { this.unassigned = v; return this; }
        public Builder sort(String v) { if (v != null) this.sort = v; return this; }

        public TicketFilter build() {
            return new TicketFilter(statuses, assigneeId, requesterId, categoryId,
                    priority, query, unassigned, sort);
        }
    }
}
