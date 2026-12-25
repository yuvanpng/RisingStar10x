package com.risingstar10x.auth;

import static org.hamcrest.Matchers.notNullValue;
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

class GmailApiEmailSenderTest {

    @Test
    void refreshesTokenOnceAndSendsEmailsViaGmailApi() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        GmailApiEmailSender sender = new GmailApiEmailSender(
                builder.build(),
                true,
                "client-id",
                "client-secret",
                "refresh-token",
                "https://oauth2.googleapis.com/token",
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                "RisingStar10x <yuvan11th@gmail.com>",
                "https://risingstar10x.vercel.app"
        );

        server.expect(requestTo("https://oauth2.googleapis.com/token"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"access_token\":\"ya29.test_token\",\"expires_in\":3600,\"token_type\":\"Bearer\"}", MediaType.APPLICATION_JSON));

        server.expect(requestTo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer ya29.test_token"))
                .andExpect(jsonPath("$.raw", notNullValue()))
                .andRespond(withSuccess("{\"id\":\"msg_123\"}", MediaType.APPLICATION_JSON));

        server.expect(requestTo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer ya29.test_token"))
                .andExpect(jsonPath("$.raw", notNullValue()))
                .andRespond(withSuccess("{\"id\":\"msg_456\"}", MediaType.APPLICATION_JSON));

        sender.sendVerificationEmail("user@example.com", "Alice", "123456");
        sender.sendPasswordResetEmail("user@example.com", "Alice", "tok_abc");

        server.verify();
    }

    @Test
    void skipsHttpCallsWhenMailIsDisabled() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();

        GmailApiEmailSender sender = new GmailApiEmailSender(
                builder.build(),
                false,
                "",
                "",
                "",
                "https://oauth2.googleapis.com/token",
                "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                "RisingStar10x <yuvan11th@gmail.com>",
                "https://risingstar10x.vercel.app"
        );

        sender.sendVerificationEmail("user@example.com", "Alice", "123456");
        sender.sendPasswordResetEmail("user@example.com", "Alice", "tok_abc");

        server.verify();
    }
}
