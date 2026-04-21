package com.company.tickets.user;

public enum UserRole {
    REQUESTER, IT_STAFF, ADMIN;

    public static boolean isValid(String value) {
        if (value == null) return false;
        for (UserRole r : values()) if (r.name().equals(value)) return true;
        return false;
    }
}
