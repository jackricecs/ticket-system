package com.company.tickets.ticket;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TicketStatusTest {

    @Test
    void newToOpenAllowed() {
        assertTrue(TicketStatus.NEW.canTransitionTo(TicketStatus.OPEN));
    }

    @Test
    void newToResolvedRejected() {
        assertFalse(TicketStatus.NEW.canTransitionTo(TicketStatus.RESOLVED));
    }

    @Test
    void inProgressCycleWithOnHold() {
        assertTrue(TicketStatus.IN_PROGRESS.canTransitionTo(TicketStatus.ON_HOLD));
        assertTrue(TicketStatus.ON_HOLD.canTransitionTo(TicketStatus.IN_PROGRESS));
    }

    @Test
    void resolvedCanReopenAndClose() {
        assertTrue(TicketStatus.RESOLVED.canTransitionTo(TicketStatus.OPEN));
        assertTrue(TicketStatus.RESOLVED.canTransitionTo(TicketStatus.CLOSED));
    }

    @Test
    void cancelledIsTerminal() {
        for (TicketStatus next : TicketStatus.values()) {
            if (next == TicketStatus.CANCELLED) continue;
            assertFalse(TicketStatus.CANCELLED.canTransitionTo(next),
                    "CANCELLED should not transition to " + next);
        }
    }

    @Test
    void sameStatusIsNoop() {
        for (TicketStatus s : TicketStatus.values()) {
            assertTrue(s.canTransitionTo(s));
        }
    }
}
