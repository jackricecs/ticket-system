package com.company.tickets.ticket;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TicketHistoryMapper {
    void insert(TicketHistory event);
    List<TicketHistory> findByTicket(@Param("ticketId") long ticketId);
}
