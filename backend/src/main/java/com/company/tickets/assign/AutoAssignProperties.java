package com.company.tickets.assign;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auto-assign")
public record AutoAssignProperties(
        boolean enabled,
        int defaultThreshold
) {
    public AutoAssignProperties {
        if (defaultThreshold <= 0) defaultThreshold = 10;
    }
}
