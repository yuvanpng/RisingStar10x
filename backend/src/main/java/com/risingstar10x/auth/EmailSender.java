package com.risingstar10x.auth;

public interface EmailSender {
    void sendVerificationEmail(String toEmail, String fullName, String rawToken);
    void sendPasswordResetEmail(String toEmail, String fullName, String rawToken);
}
