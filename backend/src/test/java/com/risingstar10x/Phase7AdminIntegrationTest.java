package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.admin.AdminController.SendNotificationRequest;
import com.risingstar10x.admin.AdminController.UpdateUserRequest;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
import com.risingstar10x.auth.AuthDtos.SignupRequest;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import com.risingstar10x.user.CoachApDtos.CreateCoachApRequest;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase7AdminIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void adminOverviewProgressNotificationsAndAuditLogs() throws Exception {
        User admin = createUser("p7-admin@risingstar10x.com", "9444444401", true, AccountStatus.ACTIVE);
        User member = createUser("p7-member@risingstar10x.com", "9444444402", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Phase 7 test");

        String adminJwt = login("p7-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("p7-member@risingstar10x.com", "Pass@10x");

        // 1. Admin overview includes Mastery courses count
        mockMvc.perform(get("/api/admin/dashboard").header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMasteryCourses").value(3));

        // 2. Admin can inspect user progress
        mockMvc.perform(get("/api/admin/users/" + member.getId() + "/progress")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.email").value("p7-member@risingstar10x.com"))
                .andExpect(jsonPath("$.masteryProgress.length()").value(3));

        // 3. Admin sends notification -> recorded in audit logs
        mockMvc.perform(post("/api/admin/notifications")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new SendNotificationRequest(member.getId(), "Welcome", "Keep going!"))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/admin/audit-logs").header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].action").value("NOTIFICATION_SENT"));

        // 4. Member cannot access admin progress or audit logs
        mockMvc.perform(get("/api/admin/audit-logs").header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminCanManageCoachesApsAndDeleteUserToAllowResignup() throws Exception {
        createUser("p7-coach-admin@risingstar10x.com", "9444444403", true, AccountStatus.ACTIVE);
        String adminJwt = login("p7-coach-admin@risingstar10x.com", "Pass@10x");

        // 1. Admin adds a Coach and an AP
        mockMvc.perform(post("/api/admin/coaches-aps")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateCoachApRequest(CoachApType.COACH, "Coach Ananya"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Coach Ananya"));

        mockMvc.perform(post("/api/admin/coaches-aps")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateCoachApRequest(CoachApType.AP, "AP Rohan"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("AP Rohan"));

        // 2. Public registration options return both
        mockMvc.perform(get("/api/auth/coaches-aps"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.coaches[?(@.name == 'Coach Ananya')]").exists())
                .andExpect(jsonPath("$.aps[?(@.name == 'AP Rohan')]").exists());

        // 3. Customer signs up selecting Coach Ananya and AP Rohan
        SignupRequest signup = new SignupRequest(
                "Kiran Patel", "kiran_patel", "kiran@example.com", "Coach Ananya", "AP Rohan",
                "Wellness@10x", "Wellness@10x", true
        );
        MvcResult signupRes = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.coachName").value("Coach Ananya"))
                .andExpect(jsonPath("$.apName").value("AP Rohan"))
                .andReturn();
        String userId = objectMapper.readTree(signupRes.getResponse().getContentAsString()).get("id").asText();

        // 4. Admin deletes the user
        mockMvc.perform(delete("/api/admin/users/" + userId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());

        // 5. Deleted user can sign up again with the same email & username
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(signup)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("kiran@example.com"));
    }

    @Test
    void adminCanUpdateUserProfileCoachApAndRoles() throws Exception {
        User admin = createUser("p7-edit-admin@risingstar10x.com", "9444444404", true, AccountStatus.ACTIVE);
        User member = createUser("p7-edit-member@risingstar10x.com", "9444444405", false, AccountStatus.ACTIVE);
        String adminJwt = login("p7-edit-admin@risingstar10x.com", "Pass@10x");

        mockMvc.perform(post("/api/admin/coaches-aps")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateCoachApRequest(CoachApType.COACH, "Coach Meera"))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/admin/coaches-aps")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateCoachApRequest(CoachApType.AP, "AP Vikram"))))
                .andExpect(status().isCreated());

        // 1. Update member's full name, Coach, AP, and promote to ROLE_ADMIN
        mockMvc.perform(put("/api/admin/users/" + member.getId())
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateUserRequest(
                                "Updated Member Name",
                                "Coach Meera",
                                "AP Vikram",
                                java.util.List.of(RoleName.ROLE_USER, RoleName.ROLE_ADMIN)
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Updated Member Name"))
                .andExpect(jsonPath("$.coachName").value("Coach Meera"))
                .andExpect(jsonPath("$.apName").value("AP Vikram"))
                .andExpect(jsonPath("$.roles.length()").value(2));

        // 2. Admin cannot remove ROLE_ADMIN from their own account
        mockMvc.perform(put("/api/admin/users/" + admin.getId())
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateUserRequest(
                                "Self Admin",
                                null,
                                null,
                                java.util.List.of(RoleName.ROLE_USER)
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("SELF_DEMOTION_BLOCKED"));
    }

    private User createUser(String email, String mobile, boolean isAdmin, AccountStatus status) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName("Admin Test User");
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode("Pass@10x"));
        u.setEmailVerified(true);
        u.setMobileVerified(true);
        u.setAccountStatus(status);
        u.setCreatedAt(OffsetDateTime.now());
        u.setUpdatedAt(OffsetDateTime.now());
        u.setRoles(isAdmin ? Set.of(adminRole, userRole) : Set.of(userRole));
        return userRepository.save(u);
    }

    private String login(String identifier, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(identifier, password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("accessToken").asText();
    }
}
