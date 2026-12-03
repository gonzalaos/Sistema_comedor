package com.comedor.shared.email;

final class StaffCredentialEmailContent {

    private StaffCredentialEmailContent() {
    }

    static String subject(String establishmentName) {
        return "Credenciales de acceso - " + establishmentName;
    }

    static String body(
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
