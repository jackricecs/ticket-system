package com.company.tickets.mail;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * v1 stub. Replace with an SMTP- or API-backed implementation when email intake lands.
 */
@Component
public class NoopMailSender implements MailSender {
    private static final Logger log = LoggerFactory.getLogger(NoopMailSender.class);

    @Override
    public void send(String to, String subject, String body) {
        log.info("[mail-noop] to={} subject={}", to, subject);
    }
}
