package com.risingstar10x.auth;

import com.risingstar10x.user.UserProfileResponse;
import jakarta.validation.constraints.*;

public final class AuthDtos {

    private AuthDtos() {}

    public record SignupRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be between 2 and 120 characters")
            String fullName,

            @NotBlank(message = "Username is required")
            @Size(min = 3, max = 60, message = "Username must be between 3 and 60 characters")
            @Pattern(regexp = "^[a-zA-Z0-9._-]+$", message = "Username can only contain letters, numbers, dots, underscores, and hyphens")
            String username,

            @NotBlank(message = "Email address is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 180, message = "Email address cannot exceed 180 characters")
            String email,

            @NotBlank(message = "Coach name is required")
            @Size(max = 120, message = "Coach name cannot exceed 120 characters")
            String coachName,

            @NotBlank(message = "AP name is required")
            @Size(max = 120, message = "AP name cannot exceed 120 characters")
            String apName,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 72, message = "Password must be at least 8 characters")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).+$",
                    message = "Password must include uppercase, lowercase, number, and special character"
            )
            String password,

            @NotBlank(message = "Confirm password is required")
            String confirmPassword,

            @AssertTrue(message = "You must accept the terms and conditions")
            boolean acceptTerms
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email or username is required")
            String identifier,

            @NotBlank(message = "Password is required")
            String password
    ) {}

    public record AuthResponse(
            String accessToken,
            String tokenType,
            long expiresInMs,
            UserProfileResponse user
    ) {}

    public record VerifyEmailRequest(
            @NotBlank(message = "Email address is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "OTP is required")
            @Pattern(regexp = "^[0-9]{6}$", message = "Enter the 6-digit OTP sent to your email")
            String otp
    ) {}

    public record ResendVerificationRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 180, message = "Email address cannot exceed 180 characters")
            String email
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email or username is required")
            String identifier
    ) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required")
            String token,

            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 72, message = "Password must be at least 8 characters")
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z0-9]).+$",
                    message = "Password must include uppercase, lowercase, number, and special character"
            )
            String newPassword,

            @NotBlank(message = "Confirm password is required")
            String confirmPassword
    ) {}

    public record MessageResponse(String message) {}
}
