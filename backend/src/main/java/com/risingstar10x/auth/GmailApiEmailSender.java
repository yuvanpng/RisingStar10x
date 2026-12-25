package com.risingstar10x.auth;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

/**
 * Sends transactional emails via the Gmail REST API (HTTPS/443) using OAuth2 refresh tokens.
 * When app.mail.enabled=false, logs verification/reset details for local development and tests.
 */
@Service
public class GmailApiEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(GmailApiEmailSender.class);

    private final RestClient restClient;
    private final boolean mailEnabled;
    private final String clientId;
    private final String clientSecret;
    private final String refreshToken;
    private final String tokenUrl;
    private final String gmailSendUrl;
    private final String fromAddress;
    private final String frontendUrl;

    private String cachedAccessToken;
    private Instant accessTokenExpiresAt = Instant.EPOCH;

    @Autowired
    public GmailApiEmailSender(
            RestClient.Builder restClientBuilder,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.gmail.client-id:}") String clientId,
            @Value("${app.mail.gmail.client-secret:}") String clientSecret,
            @Value("${app.mail.gmail.refresh-token:}") String refreshToken,
            @Value("${app.mail.gmail.token-url:https://oauth2.googleapis.com/token}") String tokenUrl,
            @Value("${app.mail.gmail.send-url:https://gmail.googleapis.com/gmail/v1/users/me/messages/send}") String gmailSendUrl,
            @Value("${app.mail.from:RisingStar10x <yuvan11th@gmail.com>}") String fromAddress,
            @Value("${app.frontend-url}") String frontendUrl
    ) {
        this(
                restClientBuilder.build(),
                mailEnabled,
                clientId,
                clientSecret,
                refreshToken,
                tokenUrl,
                gmailSendUrl,
                fromAddress,
                frontendUrl
        );
    }

    GmailApiEmailSender(
            RestClient restClient,
            boolean mailEnabled,
            String clientId,
            String clientSecret,
            String refreshToken,
            String tokenUrl,
            String gmailSendUrl,
            String fromAddress,
            String frontendUrl
    ) {
        this.restClient = restClient;
        this.mailEnabled = mailEnabled;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.refreshToken = refreshToken;
        this.tokenUrl = tokenUrl;
        this.gmailSendUrl = gmailSendUrl;
        this.fromAddress = fromAddress;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void sendVerificationEmail(String toEmail, String fullName, String otp) {
        EmailTemplateRenderer.RenderedEmail email = EmailTemplateRenderer.verificationOtp(fullName, otp);
        dispatch(toEmail, email, "OTP=" + otp);
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String fullName, String rawToken) {
        String link = frontendUrl + "/reset-password?token=" + rawToken;
        EmailTemplateRenderer.RenderedEmail email = EmailTemplateRenderer.passwordReset(fullName, link);
        dispatch(toEmail, email, link);
    }

    private void dispatch(String to, EmailTemplateRenderer.RenderedEmail email, String devLink) {
        if (!mailEnabled) {
            log.info("[DEV MAIL DISABLED] To: {} | Subject: {} | Link: {}", to, email.subject(), devLink);
            return;
        }
        validateCredentials();

        String accessToken = getAccessToken();
        String rawMime = buildRawMimeMessage(fromAddress, to, email.subject(), email.text(), email.html());

        restClient.post()
                .uri(gmailSendUrl)
                .header("Authorization", "Bearer " + accessToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("raw", rawMime))
                .retrieve()
                .toBodilessEntity();
    }

    private void validateCredentials() {
        if (isBlank(clientId) || isBlank(clientSecret) || isBlank(refreshToken)) {
            throw new IllegalStateException(
                    "Gmail API OAuth2 credentials are not configured (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN)"
            );
        }
    }

    private synchronized String getAccessToken() {
        if (cachedAccessToken != null && Instant.now().isBefore(accessTokenExpiresAt.minusSeconds(60))) {
            return cachedAccessToken;
        }

        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("refresh_token", refreshToken);
        form.add("grant_type", "refresh_token");

        TokenResponse response = restClient.post()
                .uri(tokenUrl)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(TokenResponse.class);

        if (response == null || isBlank(response.access_token())) {
            throw new IllegalStateException("Failed to obtain Gmail API access token from Google OAuth2");
        }

        long expiresIn = response.expires_in() > 0 ? response.expires_in() : 3600;
        this.cachedAccessToken = response.access_token();
        this.accessTokenExpiresAt = Instant.now().plusSeconds(expiresIn);
        return this.cachedAccessToken;
    }

    private static String buildRawMimeMessage(
            String from,
            String to,
            String subject,
            String textBody,
            String htmlBody
    ) {
        String boundary = "----=_Part_" + UUID.randomUUID();
        String encodedSubject = "=?UTF-8?B?" + Base64.getEncoder().encodeToString(subject.getBytes(StandardCharsets.UTF_8)) + "?=";

        String mime = "From: " + from + "\r\n"
                + "To: " + to + "\r\n"
                + "Subject: " + encodedSubject + "\r\n"
                + "MIME-Version: 1.0\r\n"
                + "Content-Type: multipart/alternative; boundary=\"" + boundary + "\"\r\n"
                + "\r\n"
                + "--" + boundary + "\r\n"
                + "Content-Type: text/plain; charset=UTF-8\r\n"
                + "Content-Transfer-Encoding: base64\r\n"
                + "\r\n"
                + Base64.getMimeEncoder(76, "\r\n".getBytes(StandardCharsets.UTF_8))
                        .encodeToString(textBody.getBytes(StandardCharsets.UTF_8))
                + "\r\n"
                + "--" + boundary + "\r\n"
                + "Content-Type: text/html; charset=UTF-8\r\n"
                + "Content-Transfer-Encoding: base64\r\n"
                + "\r\n"
                + Base64.getMimeEncoder(76, "\r\n".getBytes(StandardCharsets.UTF_8))
                        .encodeToString(htmlBody.getBytes(StandardCharsets.UTF_8))
                + "\r\n"
                + "--" + boundary + "--\r\n";

        return Base64.getUrlEncoder().withoutPadding().encodeToString(mime.getBytes(StandardCharsets.UTF_8));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private record TokenResponse(String access_token, long expires_in, String token_type) {
    }
}
