package com.company.tickets.dashboard.dto;

import lombok.Data;

import java.time.LocalDate;

@Data
public class TrendPointRow {
    private LocalDate bucketDate;
    private long total;
}
