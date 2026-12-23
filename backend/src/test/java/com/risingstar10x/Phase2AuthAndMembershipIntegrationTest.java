package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.auth.AuthDtos.*;
import com.risingstar10x.auth.TokenHasher;
import com.risingstar10x.auth.VerificationToken;
import com.risingstar10x.auth.VerificationTokenRepository;
import com.risingstar10x.membership.Membership;
import com.risingstar10x.membership.MembershipDtos.ReviewReactivationRequest;
import com.risingstar10x.membership.MembershipDtos.SubmitReactivationRequest;
import com.risingstar10x.membership.MembershipRepository;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase2AuthAndMembershipIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private CoachApRepository coachApRepository;
    @Autowired private VerificationTokenRepository verificationTokenRepository;
    @Autowired private MembershipRepository membershipRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void fullAuthMembershipExpiryAndReactivationFlow() throws Exception {
        // Seed Coach & AP for signup
        CoachApEntry coach = new CoachApEntry();
        coach.setId(UUID.randomUUID());
        coach.setEntryType(CoachApType.COACH);
        coach.setName("Coach Vikram");
        coach.setCreatedAt(OffsetDateTime.now());
        coachApRepository.save(coach);

        CoachApEntry ap = new CoachApEntry();
        ap.setId(UUID.randomUUID());
        ap.setEntryType(CoachApType.AP);
        ap.setName("AP Meera");
        ap.setCreatedAt(OffsetDateTime.now());
        coachApRepository.save(ap);

        // 1. Signup
        SignupRequest signup = new SignupRequest(
                "Aarav Sharma",
                "aarav_10x",
                "aarav@example.com",
                "Coach Vikram",
                "AP Meera",
                "Wellness@10x",
                "Wellness@10x",
                true
        );
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accountStatus").value("PENDING_VERIFICATION"))
                .andExpect(jsonPath("$.coachName").value("Coach Vikram"))
                .andExpect(jsonPath("$.apName").value("AP Meera"));

        // 2. Reject duplicate email and duplicate username
        SignupRequest dupEmail = new SignupRequest(
                "Other User", "other_user", "aarav@example.com", "Coach Vikram", "AP Meera", "Wellness@10x", "Wellness@10x", true);
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupEmail)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EMAIL_EXISTS"));

        SignupRequest dupUsername = new SignupRequest(
                "Other User", "aarav_10x", "other@example.com", "Coach Vikram", "AP Meera", "Wellness@10x", "Wellness@10x", true);
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dupUsername)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("USERNAME_EXISTS"));

        // 3. Unverified user cannot log in
        LoginRequest loginBeforeVerify = new LoginRequest("aarav@example.com", "Wellness@10x");
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginBeforeVerify)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("EMAIL_NOT_VERIFIED"));

        // 4. Verify email with 6-digit OTP -> status becomes PENDING_APPROVAL
        User user = userRepository.findByEmailIgnoreCase("aarav@example.com").orElseThrow();
        String testOtp = "123456";
        VerificationToken vt = new VerificationToken();
        vt.setId(UUID.randomUUID());
        vt.setUserId(user.getId());
        vt.setTokenHash(TokenHasher.sha256("aarav@example.com:" + testOtp));
        vt.setTokenType("EMAIL_VERIFICATION");
        vt.setExpiresAt(OffsetDateTime.now().plusMinutes(10));
        vt.setCreatedAt(OffsetDateTime.now());
        verificationTokenRepository.save(vt);

        mockMvc.perform(post("/api/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VerifyEmailRequest("aarav@example.com", testOtp))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailVerified").value(true))
                .andExpect(jsonPath("$.accountStatus").value("PENDING_APPROVAL"));

        // 5. Login via username succeeds
        MvcResult userLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("aarav_10x", "Wellness@10x"))))
                .andExpect(status().isOk())
                .andReturn();
        String userJwt = objectMapper.readTree(userLoginRes.getResponse().getContentAsString()).get("accessToken").asText();

        // 6. Regular user cannot access admin endpoints
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + userJwt))
                .andExpect(status().isForbidden());

        // 7. Create Admin user and approve initial activation request
        User admin = createVerifiedAdmin("admin@risingstar10x.com", "9000000001");
        MvcResult adminLoginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@risingstar10x.com", "Admin@10x"))))
                .andExpect(status().isOk())
                .andReturn();
        String adminJwt = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString()).get("accessToken").asText();

        MvcResult pendingRes = mockMvc.perform(get("/api/admin/reactivations?status=PENDING")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode pendingNode = objectMapper.readTree(pendingRes.getResponse().getContentAsString());
        String requestId = pendingNode.get("content").get(0).get("id").asText();

        ReviewReactivationRequest approveReq = new ReviewReactivationRequest(
                ReviewReactivationRequest.Decision.APPROVED, 30, "Welcome aboard");
        mockMvc.perform(patch("/api/admin/reactivations/" + requestId)
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(approveReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        // 8. Membership is now ACTIVE and dashboard returns 9 categories
        mockMvc.perform(get("/api/membership/me")
                        .header("Authorization", "Bearer " + userJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + userJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories.length()").value(9));

        // 9. Simulate expiry & run scheduler
        Membership membership = membershipRepository.findTopByUserIdOrderByCreatedAtDesc(user.getId()).orElseThrow();
        membership.setStartAt(OffsetDateTime.now().minusDays(30));
        membership.setExpiresAt(OffsetDateTime.now().minusMinutes(5));
        membershipRepository.save(membership);

        int expiredCount = membershipService.expireDueMemberships();
        assertThat(expiredCount).isEqualTo(1);

        // Expired user is blocked from dashboard
        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + userJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("MEMBERSHIP_EXPIRED"));

        // 10. Expired user can still log in and submit reactivation request
        mockMvc.perform(post("/api/membership/reactivation")
                        .header("Authorization", "Bearer " + userJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SubmitReactivationRequest("Please renew"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    private User createVerifiedAdmin(String email, String mobile) {
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        User admin = new User();
        admin.setId(UUID.randomUUID());
        admin.setFullName("Platform Admin");
        admin.setEmail(email);
        admin.setMobileNumber(mobile);
        admin.setPasswordHash(passwordEncoder.encode("Admin@10x"));
        admin.setEmailVerified(true);
        admin.setMobileVerified(true);
        admin.setAccountStatus(AccountStatus.ACTIVE);
        admin.setCreatedAt(OffsetDateTime.now());
        admin.setUpdatedAt(OffsetDateTime.now());
        admin.setRoles(Set.of(adminRole, userRole));
        return userRepository.save(admin);
    }
}
