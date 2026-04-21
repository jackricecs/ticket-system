package com.company.tickets.ticket;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface AttachmentMapper {
    void insert(Attachment attachment);
    Attachment findById(@Param("id") long id);
    List<Attachment> findByTicket(@Param("ticketId") long ticketId);
}
