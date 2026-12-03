package com.comedor.shared.email;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class BrevoHttpEmailSenderTest {

    @Test
    void sendsTransactionalEmailPayloadToBrevoHttpsEndpoint() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://api.brevo.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        BrevoHttpEmailSender sender = new BrevoHttpEmailSender(
                builder.build(),
                "xkeysib-test-key",
                "no-reply@comedor.local"
        );

        server.expect(requestTo("https://api.brevo.com/v3/smtp/email"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("api-key", "xkeysib-test-key"))
                .andExpect(jsonPath("$.sender.email").value("no-reply@comedor.local"))
                .andExpect(jsonPath("$.to[0].email").value("jorge.personal@gmail.com"))
                .andExpect(jsonPath("$.subject").value("Credenciales de acceso - Comedor Central"))
                .andRespond(withSuccess("{\"messageId\":\"123\"}", MediaType.APPLICATION_JSON));

        sender.sendStaffCredentials(
                "jorge.personal@gmail.com",
                "Jorge",
                "Comedor Central",
                "Chef",
                "jorge.chef@comedor-central.local",
                "TempPass123"
        );

        server.verify();
    }

    @Test
    void throwsIllegalStateWhenApiKeyIsBlank() {
        RestClient client = RestClient.builder().baseUrl("https://api.brevo.com").build();
        BrevoHttpEmailSender sender = new BrevoHttpEmailSender(client, "   ", "no-reply@comedor.local");

        assertThatThrownBy(() -> sender.sendStaffCredentials(
                "jorge.personal@gmail.com",
                "Jorge",
                "Comedor Central",
                "Chef",
                "jorge.chef@comedor-central.local",
                "TempPass123"
        )).isInstanceOf(IllegalStateException.class);
    }
}
