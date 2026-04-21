package com.company.tickets.dashboard.dto;

import java.time.LocalDate;
import java.util.List;

public record TrendDto(
        LocalDate from,
        LocalDate to,
        List<TrendPoint> created,
        List<TrendPoint> closed
) {
    public record TrendPoint(LocalDate date, long count) {
        public static TrendPoint from(TrendPointRow row) {
            return new TrendPoint(row.getBucketDate(), row.getTotal());
        }
    }
}
