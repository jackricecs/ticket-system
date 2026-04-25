package com.company.tickets.assign;

/**
 * Pure value object used by the auto-assignment algorithm. Lets the selection
 * logic be unit-tested without spinning up Spring or a database.
 */
public record StaffCandidate(long userId, int threshold, boolean autoAssignEnabled) {
}
