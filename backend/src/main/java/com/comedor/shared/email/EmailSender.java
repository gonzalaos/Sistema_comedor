package com.comedor.shared.email;

public interface EmailSender {

    void sendStaffCredentials(
            String recipientEmail,
            String firstName,
            String establishmentName,
            String roleLabel,
            String corporateEmail,
            String temporaryPassword
    );
}
