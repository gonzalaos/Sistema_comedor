package com.comedor.shared.email;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
@ConditionalOnExpression("'${app.mail.enabled:false}' == 'true' && '${app.mail.provider:smtp}' == 'brevo-api'")
public class BrevoHttpEmailSender implements EmailSender {

    private final RestClient restClient;
    private final String apiKey;
    private final String fromAddress;

    @Autowired
    public BrevoHttpEmailSender(
            RestClient.Builder restClientBuilder,
            @Value("${app.mail.brevo.base-url:https://api.brevo.com}") String baseUrl,
            @Value("${app.mail.brevo.api-key:}") String apiKey,
            @Value("${app.mail.from:no-reply@sistemacomedor.local}") String fromAddress
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.fromAddress = fromAddress;
    }

    BrevoHttpEmailSender(RestClient restClient, String apiKey, String fromAddress) {
        this.restClient = restClient;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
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
        if (apiKey.isEmpty()) {
            throw new IllegalStateException("BREVO_API_KEY is missing while app.mail.provider=brevo-api");
        }

        Map<String, Object> payload = Map.of(
                "sender", Map.of("email", fromAddress, "name", "Sistema Comedor"),
                "to", List.of(Map.of("email", recipientEmail, "name", firstName)),
                "subject", StaffCredentialEmailContent.subject(establishmentName),
                "textContent", StaffCredentialEmailContent.body(
                        firstName,
                        establishmentName,
                        roleLabel,
                        corporateEmail,
                        temporaryPassword
                )
        );

        restClient.post()
                .uri("/v3/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
    }
}
