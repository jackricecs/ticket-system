package com.company.tickets.assign;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AutoAssignServiceTest {

    private static StaffCandidate staff(long id, int threshold) {
        return new StaffCandidate(id, threshold, true);
    }

    private static StaffCandidate disabled(long id, int threshold) {
        return new StaffCandidate(id, threshold, false);
    }

    @Test
    void preferenceMatchBeatsOtherwiseLighterLoad() {
        // staff 1 has a much lighter load but no preference.
        // staff 2 has preference for the category and is still under its cap — should win.
        var candidates = List.of(staff(1, 10), staff(2, 10));
        var loads = Map.of(1L, 1, 2L, 4);
        var preferred = Set.of(2L);

        assertEquals(Optional.of(2L), AutoAssignService.choose(candidates, loads, preferred));
    }

    @Test
    void leastLoadedAmongMultiplePreferredWins() {
        var candidates = List.of(staff(1, 10), staff(2, 10), staff(3, 10));
        var loads = Map.of(1L, 5, 2L, 2, 3L, 3);
        var preferred = Set.of(1L, 2L, 3L);

        assertEquals(Optional.of(2L), AutoAssignService.choose(candidates, loads, preferred));
    }

    @Test
    void fallsBackToLeastLoadedWhenNoPreferredUnderCap() {
        // Preferred staff (id=1) is at cap. Staff 2 and 3 are under cap but don't match category.
        // Expect the least-loaded non-preferred under-cap staff.
        var candidates = List.of(staff(1, 2), staff(2, 10), staff(3, 10));
        var loads = Map.of(1L, 2, 2L, 4, 3L, 1);
        var preferred = Set.of(1L);

        assertEquals(Optional.of(3L), AutoAssignService.choose(candidates, loads, preferred));
    }

    @Test
    void emptyWhenAllStaffAtOrAboveThreshold() {
        var candidates = List.of(staff(1, 5), staff(2, 5));
        var loads = Map.of(1L, 5, 2L, 6);
        var preferred = Set.of(1L, 2L);

        assertTrue(AutoAssignService.choose(candidates, loads, preferred).isEmpty());
    }

    @Test
    void emptyWhenNoCandidates() {
        assertTrue(AutoAssignService.choose(List.of(), Map.of(), Set.of()).isEmpty());
    }

    @Test
    void ignoresStaffWithAutoAssignDisabled() {
        var candidates = List.of(disabled(1, 10), staff(2, 10));
        var loads = Map.of(1L, 0, 2L, 5);
        var preferred = Set.of(1L);

        // Even though staff 1 has preference and lower load, auto_assign_enabled=false excludes them.
        assertEquals(Optional.of(2L), AutoAssignService.choose(candidates, loads, preferred));
    }

    @Test
    void thresholdZeroMeansAlwaysAtCap() {
        // Staff 1 has threshold=0 (opt-out). Staff 2 takes it.
        var candidates = List.of(staff(1, 0), staff(2, 10));
        var loads = Map.of(1L, 0, 2L, 3);

        assertEquals(Optional.of(2L), AutoAssignService.choose(candidates, loads, Set.of()));
    }

    @Test
    void zeroLoadWhenStaffHasNoTicketsRecorded() {
        // No load entries at all — treat every staff as load=0.
        var candidates = List.of(staff(1, 10), staff(2, 10));
        assertEquals(Optional.of(1L),
                AutoAssignService.choose(candidates, Map.of(), Set.of()));
    }

    @Test
    void tieBreaksBySmallestUserId() {
        var candidates = List.of(staff(10, 10), staff(5, 10), staff(8, 10));
        var loads = Map.of(10L, 2, 5L, 2, 8L, 2);

        assertEquals(Optional.of(5L),
                AutoAssignService.choose(candidates, loads, Set.of()));
    }
}
