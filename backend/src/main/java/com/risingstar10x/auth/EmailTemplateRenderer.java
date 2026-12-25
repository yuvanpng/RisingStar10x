package com.risingstar10x.auth;

import org.springframework.web.util.HtmlUtils;

/**
 * Renders HTML and plain-text transactional email templates for authentication flows.
 */
final class EmailTemplateRenderer {

    private EmailTemplateRenderer() {
    }

    record RenderedEmail(String subject, String html, String text) {
    }

    static RenderedEmail verificationOtp(String fullName, String otp) {
        String safeName = escape(fullName);
        String safeOtp = escape(otp);
        String subject = "Your RisingStar10x Verification OTP";

        String html = wrapLayout(
                "Verify your email address",
                """
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                  Hi %s,
                </p>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#334155;">
                  Welcome to <strong>RisingStar10x</strong>! Use the 6-digit verification code below to verify your email address and complete your signup:
                </p>
                <div style="margin:24px 0;padding:18px 24px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;text-align:center;">
                  <span style="display:inline-block;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#0f172a;">%s</span>
                </div>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#475569;">
                  This code expires in <strong>10 minutes</strong>.
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                  After verification, an administrator will review and activate your 30-day membership.
                </p>
                """.formatted(safeName, safeOtp)
        );

        String text = """
                Hi %s,

                Welcome to RisingStar10x! Your 6-digit email verification OTP is:

                %s

                This OTP expires in 10 minutes. Enter it on the verification screen to complete your signup.
                After verification, an administrator will review and activate your 30-day membership.
                """.formatted(fullName, otp);

        return new RenderedEmail(subject, html, text);
    }

    static RenderedEmail passwordReset(String fullName, String resetLink) {
        String safeName = escape(fullName);
        String safeLink = escape(resetLink);
        String subject = "Reset your RisingStar10x password";

        String html = wrapLayout(
                "Reset your password",
                """
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155;">
                  Hi %s,
                </p>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#334155;">
                  We received a request to reset your <strong>RisingStar10x</strong> password. Click the button below to choose a new password:
                </p>
                <div style="margin:24px 0;text-align:center;">
                  <a href="%s" style="display:inline-block;padding:12px 28px;background-color:#2563eb;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;border-radius:8px;">
                    Reset Password
                  </a>
                </div>
                <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#64748b;">
                  If the button does not work, copy and paste this link into your browser:<br>
                  <a href="%s" style="color:#2563eb;word-break:break-all;">%s</a>
                </p>
                <p style="margin:0;font-size:14px;line-height:1.6;color:#475569;">
                  This link expires in <strong>30 minutes</strong>. If you did not request a password reset, you can safely ignore this email.
                </p>
                """.formatted(safeName, safeLink, safeLink, safeLink)
        );

        String text = """
                Hi %s,

                We received a request to reset your RisingStar10x password. Click the link below to set a new password:
                %s

                This link expires in 30 minutes. If you did not request this, you can safely ignore this email.
                """.formatted(fullName, resetLink);

        return new RenderedEmail(subject, html, text);
    }

    private static String wrapLayout(String heading, String bodyContent) {
        return """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                  <meta charset="UTF-8">
                  <meta name="viewport" content="width=device-width, initial-scale=1.0">
                  <title>%s</title>
                </head>
                <body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
                  <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
                          <tr>
                            <td style="padding:24px 32px;background-color:#0f172a;">
                              <span style="font-size:20px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">RisingStar10x</span>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:32px;">
                              <h1 style="margin:0 0 20px;font-size:22px;font-weight:700;color:#0f172a;">%s</h1>
                              %s
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:20px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
                              This is an automated message from RisingStar10x. Please do not reply to this email.
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(escape(heading), escape(heading), bodyContent);
    }

    private static String escape(String value) {
        return value == null ? "" : HtmlUtils.htmlEscape(value);
    }
}
