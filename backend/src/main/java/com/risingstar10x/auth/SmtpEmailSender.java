package com.risingstar10x.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends transactional emails via SMTP when app.mail.enabled=true,
 * otherwise logs verification/reset links for local development.
 */
@Service
public class SmtpEmailSender implements EmailSender {

    private static final Logger log = LoggerFactory.getLogger(SmtpEmailSender.class);

    private final JavaMailSender mailSender;
    private final boolean mailEnabled;
    private final String fromAddress;
    private final String frontendUrl;

    public SmtpEmailSender(
            JavaMailSender mailSender,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from}") String fromAddress,
            @Value("${app.frontend-url}") String frontendUrl
    ) {
        this.mailSender = mailSender;
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
        this.frontendUrl = frontendUrl;
    }

    @Override
    public void sendVerificationEmail(String toEmail, String fullName, String otp) {
        String subject = "Your RisingStar10x Verification OTP";
        String body = """
                Hi %s,

                Welcome to RisingStar10x! Your 6-digit email verification OTP is:

                %s

                This OTP expires in 10 minutes. Enter it on the verification screen to complete your signup.
                After verification, an administrator will review and activate your 30-day membership.
                """.formatted(fullName, otp);

        dispatch(toEmail, subject, body, "OTP=" + otp);
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String fullName, String rawToken) {
        String link = frontendUrl + "/reset-password?token=" + rawToken;
        String subject = "Reset your RisingStar10x password";
        String body = """
                Hi %s,

                We received a request to reset your RisingStar10x password. Click the link below to set a new password:
                %s

                This link expires in 30 minutes. If you did not request this, you can safely ignore this email.
                """.formatted(fullName, link);

        dispatch(toEmail, subject, body, link);
    }

    private void dispatch(String to, String subject, String body, String devLink) {
        if (!mailEnabled) {
            log.info("[DEV MAIL DISABLED] To: {} | Subject: {} | Link: {}", to, subject, devLink);
            return;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);
    }
}
