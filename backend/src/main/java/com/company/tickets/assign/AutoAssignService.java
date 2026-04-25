package com.company.tickets.assign;

import com.company.tickets.preference.StaffPreferenceMapper;
import com.company.tickets.ticket.AssigneeLoad;
import com.company.tickets.ticket.TicketMapper;
import com.company.tickets.user.User;
import com.company.tickets.user.UserMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;

/**
 * Picks the best-fit IT staff member for a freshly-created ticket.
 *
 * Rules (in order):
 *   1. Candidates = active IT_STAFF/ADMIN with auto_assign_enabled = TRUE,
 *      excluding the requester and the seeded SYSTEM user.
 *   2. underCap = candidates whose current active-ticket load is strictly
 *      below their threshold (per-user; falls back to app.auto-assign.default-threshold).
 *   3. If underCap is empty -> return Optional.empty() (ticket stays unassigned).
 *   4. Prefer members of underCap whose preferences contain the ticket's category.
 *      If none match, fall back to the full underCap pool (load wins over preference).
 *   5. From the chosen pool, pick the least-loaded staff. Tie-break by user id asc.
 */
@Service
public class AutoAssignService {
    private static final Logger log = LoggerFactory.getLogger(AutoAssignService.class);

    private final UserMapper userMapper;
    private final TicketMapper ticketMapper;
    private final StaffPreferenceMapper preferenceMapper;
    private final AutoAssignProperties props;

    public AutoAssignService(UserMapper userMapper,
                             TicketMapper ticketMapper,
                             StaffPreferenceMapper preferenceMapper,
                             AutoAssignProperties props) {
        this.userMapper = userMapper;
        this.ticketMapper = ticketMapper;
        this.preferenceMapper = preferenceMapper;
        this.props = props;
    }

    public boolean enabled() {
        return props.enabled();
    }

    public Optional<Long> selectAssignee(long categoryId, Long requesterId) {
        if (!props.enabled()) return Optional.empty();

        List<User> staff = userMapper.findActiveStaff();
        List<StaffCandidate> candidates = staff.stream()
                .filter(u -> !Objects.equals(u.getId(), requesterId))
                .map(u -> new StaffCandidate(
                        u.getId(),
                        u.getConcurrentThreshold() != null
                                ? u.getConcurrentThreshold()
                                : props.defaultThreshold(),
                        u.isAutoAssignEnabled()))
                .toList();

        Map<Long, Integer> loads = new HashMap<>();
        for (AssigneeLoad row : ticketMapper.findActiveLoad()) {
            loads.put(row.userId(), row.activeCount());
        }

        Set<Long> preferred = new HashSet<>(preferenceMapper.findUserIdsByCategory(categoryId));

        Optional<Long> pick = choose(candidates, loads, preferred);
        pick.ifPresentOrElse(
                id -> log.debug("auto-assign: category={} requester={} -> user={}",
                        categoryId, requesterId, id),
                () -> log.debug("auto-assign: category={} requester={} -> no eligible candidate",
                        categoryId, requesterId));
        return pick;
    }

    /**
     * Pure selection logic. No Spring, no I/O. Unit-testable in isolation.
     */
    static Optional<Long> choose(List<StaffCandidate> candidates,
                                 Map<Long, Integer> loads,
                                 Set<Long> preferred) {
        List<StaffCandidate> enabled = candidates.stream()
                .filter(StaffCandidate::autoAssignEnabled)
                .toList();

        List<StaffCandidate> underCap = enabled.stream()
                .filter(c -> loadOf(loads, c.userId()) < c.threshold())
                .toList();

        if (underCap.isEmpty()) return Optional.empty();

        List<StaffCandidate> preferredPool = underCap.stream()
                .filter(c -> preferred.contains(c.userId()))
                .toList();

        List<StaffCandidate> pool = preferredPool.isEmpty() ? underCap : preferredPool;

        return pool.stream()
                .min(Comparator
                        .comparingInt((StaffCandidate c) -> loadOf(loads, c.userId()))
                        .thenComparingLong(StaffCandidate::userId))
                .map(StaffCandidate::userId);
    }

    private static int loadOf(Map<Long, Integer> loads, long userId) {
        Integer v = loads.get(userId);
        return v == null ? 0 : v;
    }
}
