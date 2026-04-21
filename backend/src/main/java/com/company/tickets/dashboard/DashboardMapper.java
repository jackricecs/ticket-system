package com.company.tickets.dashboard;

import com.company.tickets.dashboard.dto.AssigneeLoadRow;
import com.company.tickets.dashboard.dto.StatusCountRow;
import com.company.tickets.dashboard.dto.TrendPointRow;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.OffsetDateTime;
import java.util.List;

@Mapper
public interface DashboardMapper {
    List<StatusCountRow> countsByStatus();
    long countOverdue(@Param("now") OffsetDateTime now);
    long countClosedSince(@Param("since") OffsetDateTime since);
    long countCreatedSince(@Param("since") OffsetDateTime since);
    List<AssigneeLoadRow> loadByAssignee();
    List<TrendPointRow> trendCreated(@Param("since") OffsetDateTime since);
    List<TrendPointRow> trendClosed(@Param("since") OffsetDateTime since);
}
