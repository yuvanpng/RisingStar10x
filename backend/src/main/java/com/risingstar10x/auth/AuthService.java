package com.risingstar10x.auth;

import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.notification.NotificationService;
import com.risingstar10x.security.JwtService;
import com.risingstar10x.user.*;
import com.risingstar10x.user.CoachApDtos.CoachApItem;
import com.risingstar10x.user.CoachApDtos.CoachApOptionsResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static com.risingstar10x.auth.AuthDtos.*;

@Service
public class AuthService {

    private static final String EMAIL_TOKEN_TYPE = "EMAIL_VERIFICATION";
    private static final SecureRandom OTP_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CoachApRepository coachApRepository;
    private final VerificationTokenRepository verificationTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailSender emailSender;
    private final MembershipService membershipService;
    private final NotificationService notificationService;
    private final Clock clock;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            CoachApRepository coachApRepository,
            VerificationTokenRepository verificationTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            EmailSender emailSender,
            MembershipService membershipService,
            NotificationService notificationService,
            Clock clock
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.coachApRepository = coachApRepository;
        this.verificationTokenRepository = verificationTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailSender = emailSender;
        this.membershipService = membershipService;
        this.notificationService = notificationService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public CoachApOptionsResponse getRegistrationOptions() {
        List<CoachApItem> coaches = coachApRepository.findByEntryTypeOrderByNameAsc(CoachApType.COACH).stream()
                .map(CoachApItem::from)
                .toList();
        List<CoachApItem> aps = coachApRepository.findByEntryTypeOrderByNameAsc(CoachApType.AP).stream()
                .map(CoachApItem::from)
                .toList();
        return new CoachApOptionsResponse(coaches, aps);
    }

    @Transactional
    public UserProfileResponse signup(SignupRequest request) {
        if (!request.password().equals(request.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_MISMATCH", "Passwords do not match.");
        }

        String email = request.email().trim().toLowerCase();
        String username = request.username().trim().toLowerCase();

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS", "An account with this email already exists.");
        }
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "USERNAME_EXISTS", "An account with this username already exists.");
        }

        CoachApEntry coachEntry = coachApRepository.findByEntryTypeAndNameIgnoreCase(CoachApType.COACH, request.coachName().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_COACH", "Please select a valid Coach from the list."));
        CoachApEntry apEntry = coachApRepository.findByEntryTypeAndNameIgnoreCase(CoachApType.AP, request.apName().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_AP", "Please select a valid AP from the list."));

        Role userRole = roleRepository.findByName(RoleName.ROLE_USER)
                .orElseThrow(() -> new IllegalStateException("ROLE_USER not seeded in database"));

        OffsetDateTime now = OffsetDateTime.now(clock);
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setFullName(request.fullName().trim());
        user.setUsername(username);
        user.setEmail(email);
        user.setMobileNumber(null);
        user.setCoachName(coachEntry.getName());
        user.setApName(apEntry.getName());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setEmailVerified(false);
        user.setMobileVerified(false);
        user.setAccountStatus(AccountStatus.PENDING_VERIFICATION);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        user.setRoles(Set.of(userRole));
        userRepository.save(user);

        issueEmailVerificationOtp(user, now);

        return UserProfileResponse.from(user);
    }

    @Transactional
    public UserProfileResponse verifyEmail(VerifyEmailRequest request) {
        String email = request.email().trim().toLowerCase();
        String otp = request.otp().trim();
        String hash = TokenHasher.sha256(email + ":" + otp);
        VerificationToken token = verificationTokenRepository.findByTokenHashAndTokenType(hash, EMAIL_TOKEN_TYPE)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_OTP", "Invalid OTP. Please check the code and try again."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        if (token.getUsedAt() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP_USED", "This OTP has already been used.");
        }
        if (!token.getExpiresAt().isAfter(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP_EXPIRED", "This OTP has expired. Please request a new one.");
        }

        User user = userRepository.findById(token.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        token.setUsedAt(now);
        verificationTokenRepository.save(token);

        user.setEmailVerified(true);
        if (user.getAccountStatus() == AccountStatus.PENDING_VERIFICATION) {
            user.setAccountStatus(AccountStatus.PENDING_APPROVAL);
        }
        user.setUpdatedAt(now);
        userRepository.save(user);

        membershipService.createInitialApprovalRequest(user.getId());
        notificationService.notifyUser(user.getId(), "Email Verified",
                "Your email is verified! Your account is now awaiting administrator approval.",
                "EMAIL_VERIFIED");

        return UserProfileResponse.from(user);
    }

    @Transactional
    public MessageResponse resendVerification(ResendVerificationRequest request) {
        userRepository.findByEmailIgnoreCase(request.email().trim()).ifPresent(user -> {
            if (!user.isEmailVerified()) {
                issueEmailVerificationOtp(user, OffsetDateTime.now(clock));
            }
        });
        return new MessageResponse("If an unverified account exists for that email, a verification OTP has been sent.");
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmailOrUsername(request.identifier().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email/username or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email/username or password.");
        }

        if (!user.isEmailVerified()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "EMAIL_NOT_VERIFIED",
                    "Please verify your email address before logging in.");
        }

        if (user.getAccountStatus() == AccountStatus.DEACTIVATED) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DEACTIVATED",
                    "Your account has been deactivated. Please contact support.");
        }

        List<String> roles = user.getRoles().stream()
                .map(r -> r.getName().name())
                .sorted()
                .toList();

        String jwt = jwtService.generateToken(user.getId(), user.getEmail(), roles);
        return new AuthResponse(jwt, "Bearer", jwtService.getExpirationMs(), UserProfileResponse.from(user));
    }

    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest request) {
        userRepository.findByEmailOrUsername(request.identifier().trim()).ifPresent(user -> {
            OffsetDateTime now = OffsetDateTime.now(clock);
            passwordResetTokenRepository.invalidateUnusedTokens(user.getId(), now);

            String rawToken = TokenHasher.generateRawToken();
            PasswordResetToken resetToken = new PasswordResetToken();
            resetToken.setId(UUID.randomUUID());
            resetToken.setUserId(user.getId());
            resetToken.setTokenHash(TokenHasher.sha256(rawToken));
            resetToken.setExpiresAt(now.plusMinutes(30));
            resetToken.setCreatedAt(now);
            passwordResetTokenRepository.save(resetToken);

            emailSender.sendPasswordResetEmail(user.getEmail(), user.getFullName(), rawToken);
        });
        return new MessageResponse("If an account matches that identifier, a password reset link has been sent to the registered email.");
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request) {
        if (!request.newPassword().equals(request.confirmPassword())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PASSWORD_MISMATCH", "Passwords do not match.");
        }

        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(TokenHasher.sha256(request.token().trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "Invalid password reset token."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        if (resetToken.getUsedAt() != null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOKEN_USED", "Password reset link has already been used.");
        }
        if (!resetToken.getExpiresAt().isAfter(now)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "TOKEN_EXPIRED", "Password reset link has expired.");
        }

        User user = userRepository.findById(resetToken.getUserId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        resetToken.setUsedAt(now);
        passwordResetTokenRepository.save(resetToken);

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setUpdatedAt(now);
        userRepository.save(user);

        return new MessageResponse("Your password has been reset successfully. You can now log in.");
    }

    private void issueEmailVerificationOtp(User user, OffsetDateTime now) {
        verificationTokenRepository.invalidateUnusedTokens(user.getId(), EMAIL_TOKEN_TYPE, now);

        String otp = String.format("%06d", OTP_RANDOM.nextInt(1_000_000));
        VerificationToken token = new VerificationToken();
        token.setId(UUID.randomUUID());
        token.setUserId(user.getId());
        token.setTokenHash(TokenHasher.sha256(user.getEmail().toLowerCase() + ":" + otp));
        token.setTokenType(EMAIL_TOKEN_TYPE);
        token.setExpiresAt(now.plusMinutes(10));
        token.setCreatedAt(now);
        verificationTokenRepository.save(token);

        emailSender.sendVerificationEmail(user.getEmail(), user.getFullName(), otp);
    }
}
