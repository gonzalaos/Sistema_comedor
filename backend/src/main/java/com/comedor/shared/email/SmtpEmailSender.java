package com.comedor.shared.email;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "app.mail", name = "enabled", havingValue = "true")
@ConditionalOnBean(JavaMailSender.class)
public class SmtpEmailSender implements EmailSender {

    private final JavaMailSender mailSender;
    private final String fromAddress;

    public SmtpEmailSender(
            JavaMailSender mailSender,
            @Value("${app.mail.from:no-reply@sistemacomedor.local}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    @Override
    public void sendStaffCredentials(
            String recipientEmail,
            String firstName,
            String establishmentName,
            String roleLabel,
            String corporateEmail,
            String temporaryPassword
    ) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(recipientEmail);
        message.setSubject("Credenciales de acceso - " + establishmentName);
        message.setText(buildBody(firstName, establishmentName, roleLabel, corporateEmail, temporaryPassword));
        mailSender.send(message);
    }

    private String buildBody(
            String firstName,
            String establishmentName,
            String roleLabel,
            String corporateEmail,
            String temporaryPassword
    ) {
        return "Hola " + firstName + ",\n\n"
                + "Se ha creado tu cuenta de personal en Sistema Comedor para " + establishmentName + ".\n\n"
                + "Rol asignado: " + roleLabel + "\n"
                + "Correo corporativo de acceso: " + corporateEmail + "\n"
                + "Contraseña temporal: " + temporaryPassword + "\n\n"
                + "Puedes iniciar sesión desde el portal de personal (/staff/login).\n"
                + "Tu correo personal permanece libre para registrarte como comensal si lo deseas.\n";
    }
}
