package com.company.tickets.ticket;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface TicketCommentMapper {
    List<TicketComment> findByTicket(@Param("ticketId") long ticketId,
                                     @Param("includeInternal") boolean includeInternal);

    void insert(TicketComment comment);
}
