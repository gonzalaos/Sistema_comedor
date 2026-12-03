package com.comedor.shared.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "false", matchIfMissing = true)
public class LoggingFallbackEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(LoggingFallbackEmailSender.class);

    @Override
    public void sendStaffCredentials(
            String recipientEmail,
            String firstName,
            String establishmentName,
            String roleLabel,
            String corporateEmail,
            String temporaryPassword
    ) {
        // Omit temporaryPassword from logs to prevent credential leakage
        log.info(
                "SMTP disabled; skipped credential email to {} for {} ({}) at {}",
                recipientEmail,
                corporateEmail,
                roleLabel,
                establishmentName
        );
    }
}
