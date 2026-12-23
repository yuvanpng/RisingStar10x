package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.admin.AdminController.UpdateUserStatusRequest;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
import com.risingstar10x.content.ContentDtos.UpsertContentRequest;
import com.risingstar10x.content.MediaType;
import com.risingstar10x.content.PublicationStatus;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import com.risingstar10x.yoga.YogaDtos.CompleteYogaRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase8AuditAndHardeningIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void adminContentCrudAndHardeningChecks() throws Exception {
        User admin = createUser("p8-admin@risingstar10x.com", "9555555501", true, AccountStatus.ACTIVE);
        User member = createUser("p8-member@risingstar10x.com", "9555555502", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Phase 8 test");

        String adminJwt = login("p8-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("p8-member@risingstar10x.com", "Pass@10x");

        // 1. AdminContentController: list categories & create/update/archive content
        MvcResult catRes = mockMvc.perform(get("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").exists())
                .andReturn();
        String categoryId = objectMapper.readTree(catRes.getResponse().getContentAsString()).get(0).get("id").asText();

        UpsertContentRequest createReq = new UpsertContentRequest(
                UUID.fromString(categoryId),
                "QA Test Article",
                "Short summary",
                "Detailed summary",
                "Educational body",
                MediaType.VIDEO,
                "https://images.unsplash.com/photo-1559757175-5700dde675bc",
                "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                null,
                10,
                PublicationStatus.PUBLISHED
        );

        MvcResult created = mockMvc.perform(post("/api/admin/content")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("QA Test Article"))
                .andExpect(jsonPath("$.mediaType").value("VIDEO"))
                .andReturn();
        String contentId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asText();

        mockMvc.perform(get("/api/admin/content")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(delete("/api/admin/content/" + contentId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());

        // 2. DashboardService reflects real yoga streak and completion
        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + memberJwt)
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(LocalDate.now()))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessDateIst").exists())
                .andExpect(jsonPath("$.learningProgress.yogaStreakDays").value(1))
                .andExpect(jsonPath("$.learningProgress.totalAvailableSessions").value(9))
                .andExpect(jsonPath("$.todayActivities[0].progressPercent").value(100));

        // 3. Notifications mark-all-read
        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadNotificationsCount").value(0));

        // 4. Pagination lower-bound safety & GlobalExceptionHandler 400s
        mockMvc.perform(get("/api/admin/users?page=-5&size=0")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0));

        mockMvc.perform(get("/api/admin/users/not-a-uuid")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_PARAMETER"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(APPLICATION_JSON)
                        .content("{bad json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_REQUEST_BODY"));

        // 5. Deactivated user cannot use existing JWT or login again, and admin can still view progress
        mockMvc.perform(patch("/api/admin/users/" + member.getId() + "/status")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateUserStatusRequest(AccountStatus.DEACTIVATED, "QA deactivation"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accountStatus").value("DEACTIVATED"));

        // Existing JWT must be rejected immediately
        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isUnauthorized());

        // Login must be blocked
        mockMvc.perform(post("/api/auth/login")
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("p8-member@risingstar10x.com", "Pass@10x"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("ACCOUNT_DEACTIVATED"));

        // Admin can still inspect historical yoga logs even after deactivation
        mockMvc.perform(get("/api/admin/users/" + member.getId() + "/progress")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.recentYogaLogs.length()").value(1));
    }

    private User createUser(String email, String mobile, boolean admin, AccountStatus status) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName("QA User");
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode("Pass@10x"));
        u.setEmailVerified(true);
        u.setMobileVerified(true);
        u.setAccountStatus(status);
        u.setCreatedAt(OffsetDateTime.now());
        u.setUpdatedAt(OffsetDateTime.now());
        u.setRoles(admin ? Set.of(userRole, adminRole) : Set.of(userRole));
        return userRepository.save(u);
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }
}
