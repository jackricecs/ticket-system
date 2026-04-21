package com.company.tickets.ticket;

import org.springframework.stereotype.Component;

import java.time.Year;

@Component
public class TicketCodeGenerator {
    private final TicketMapper ticketMapper;

    public TicketCodeGenerator(TicketMapper ticketMapper) {
        this.ticketMapper = ticketMapper;
    }

    public String next() {
        int year = Year.now().getValue();
        long seq = ticketMapper.nextSequenceForYear(year);
        return String.format("IT-%d-%04d", year, seq);
    }
}
