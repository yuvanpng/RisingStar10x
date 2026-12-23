package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase6MasteryIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void sequentialUnlockingAndLockedSessionProtection() throws Exception {
        User admin = createUser("mastery-admin@risingstar10x.com", "9333333301", true, AccountStatus.ACTIVE);
        User member = createUser("mastery-member@risingstar10x.com", "9333333302", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Mastery test");

        String jwt = login("mastery-member@risingstar10x.com", "Pass@10x");

        // 1. All 3 courses listed
        mockMvc.perform(get("/api/mastery").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));

        // 2. Life Mastery: Session 1 UNLOCKED, Session 2 LOCKED
        MvcResult courseRes = mockMvc.perform(get("/api/mastery/life-mastery")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions[0].unlockStatus").value("UNLOCKED"))
                .andExpect(jsonPath("$.sessions[1].unlockStatus").value("LOCKED"))
                .andReturn();

        JsonNode sessions = objectMapper.readTree(courseRes.getResponse().getContentAsString()).get("sessions");
        String session1Id = sessions.get(0).get("id").asText();
        String session2Id = sessions.get(1).get("id").asText();

        // 3. Direct access or completion of locked Session 2 is blocked (403)
        mockMvc.perform(get("/api/mastery/life-mastery/sessions/" + session2Id)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("SESSION_LOCKED"));

        mockMvc.perform(post("/api/mastery/sessions/" + session2Id + "/complete")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("SESSION_LOCKED"));

        // 4. Complete Session 1 -> unlocks Session 2
        mockMvc.perform(post("/api/mastery/sessions/" + session1Id + "/complete")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedSessions").value(1))
                .andExpect(jsonPath("$.progressPercent").value(33));

        mockMvc.perform(get("/api/mastery/life-mastery/sessions/" + session2Id)
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unlockStatus").value("UNLOCKED"));

        // 5. Duplicate completion rejected (409)
        mockMvc.perform(post("/api/mastery/sessions/" + session1Id + "/complete")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ALREADY_COMPLETED"));

        // 6. Money Mastery remains independent (Session 2 still LOCKED)
        mockMvc.perform(get("/api/mastery/money-mastery")
                        .header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions[0].unlockStatus").value("UNLOCKED"))
                .andExpect(jsonPath("$.sessions[1].unlockStatus").value("LOCKED"));
    }

    private User createUser(String email, String mobile, boolean isAdmin, AccountStatus status) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName("Mastery User");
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
