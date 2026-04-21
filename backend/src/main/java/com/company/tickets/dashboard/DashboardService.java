package com.company.tickets.dashboard;

import com.company.tickets.dashboard.dto.AssigneeLoadRow;
import com.company.tickets.dashboard.dto.SummaryDto;
import com.company.tickets.dashboard.dto.TrendDto;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DashboardService {
    private final DashboardMapper mapper;

    public DashboardService(DashboardMapper mapper) {
        this.mapper = mapper;
    }

    public SummaryDto summary() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        mapper.countsByStatus().forEach(r -> byStatus.put(r.getStatus(), r.getTotal()));

        OffsetDateTime now = OffsetDateTime.now();
        OffsetDateTime startOfToday = LocalDate.now().atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime weekAgo = now.minusDays(7);

        long overdue = mapper.countOverdue(now);
        long closedToday = mapper.countClosedSince(startOfToday);
        long createdThisWeek = mapper.countCreatedSince(weekAgo);

        return new SummaryDto(byStatus, overdue, closedToday, createdThisWeek);
    }

    public List<AssigneeLoadRow> byAssignee() {
        return mapper.loadByAssignee();
    }

    public TrendDto trend(int days) {
        int capped = Math.min(Math.max(days, 1), 90);
        LocalDate to = LocalDate.now();
        LocalDate from = to.minusDays(capped - 1L);
        OffsetDateTime since = from.atStartOfDay().atOffset(ZoneOffset.UTC);
        List<TrendDto.TrendPoint> created = mapper.trendCreated(since).stream()
                .map(TrendDto.TrendPoint::from).toList();
        List<TrendDto.TrendPoint> closed = mapper.trendClosed(since).stream()
                .map(TrendDto.TrendPoint::from).toList();
        return new TrendDto(from, to, created, closed);
    }
}
