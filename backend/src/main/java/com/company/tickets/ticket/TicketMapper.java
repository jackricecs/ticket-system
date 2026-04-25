package com.company.tickets.ticket;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TicketMapper {
    Ticket findById(@Param("id") long id);
    Ticket findByCode(@Param("code") String code);

    List<Ticket> search(@Param("f") TicketFilter filter,
                        @Param("offset") int offset,
                        @Param("limit") int limit);

    long count(@Param("f") TicketFilter filter);

    void insert(Ticket ticket);

    int update(Ticket ticket);

    long nextSequenceForYear(@Param("year") int year);

    /**
     * Count of tickets per assignee that are still "active" (NEW, OPEN, IN_PROGRESS, ON_HOLD).
     * Rows returned only for staff who currently hold at least one active ticket.
     * Used by the auto-assignment algorithm.
     */
    List<AssigneeLoad> findActiveLoad();
}
