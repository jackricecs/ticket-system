package com.company.tickets.dashboard.dto;

import lombok.Data;

@Data
public class AssigneeLoadRow {
    private Long assigneeId;
    private String assigneeName;
    private long open;
    private long inProgress;
    private long onHold;
}
