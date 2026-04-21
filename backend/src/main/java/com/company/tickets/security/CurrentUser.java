package com.company.tickets.security;

import com.company.tickets.common.ApiException;
import com.company.tickets.common.ErrorCode;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class CurrentUser {
    private CurrentUser() {}

    public static UserPrincipal require() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal up)) {
            throw new ApiException(ErrorCode.UNAUTHORIZED, "Not authenticated");
        }
        return up;
    }

    public static boolean isStaff() {
        UserPrincipal p = require();
        return "IT_STAFF".equals(p.role()) || "ADMIN".equals(p.role());
    }

    public static boolean isAdmin() {
        return "ADMIN".equals(require().role());
    }
}
