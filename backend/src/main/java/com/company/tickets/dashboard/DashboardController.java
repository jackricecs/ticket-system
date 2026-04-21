package com.company.tickets.dashboard;

import com.company.tickets.common.ApiResponse;
import com.company.tickets.dashboard.dto.AssigneeLoadRow;
import com.company.tickets.dashboard.dto.SummaryDto;
import com.company.tickets.dashboard.dto.TrendDto;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dashboard")
@PreAuthorize("hasAnyRole('IT_STAFF', 'ADMIN')")
public class DashboardController {
    private final DashboardService service;

    public DashboardController(DashboardService service) {
        this.service = service;
    }

    @GetMapping("/summary")
    public ApiResponse<SummaryDto> summary() {
        return ApiResponse.ok(service.summary());
    }

    @GetMapping("/by-assignee")
    public ApiResponse<List<AssigneeLoadRow>> byAssignee() {
        return ApiResponse.ok(service.byAssignee());
    }

    @GetMapping("/trend")
    public ApiResponse<TrendDto> trend(@RequestParam(defaultValue = "14") int days) {
        return ApiResponse.ok(service.trend(days));
    }
}
