package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import com.risingstar10x.yoga.YogaDtos.CompleteYogaRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase5YogaIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private Clock clock;

    @Test
    void yogaTodayGraceRuleAndCompletionValidation() throws Exception {
        User admin = createUser("yoga-admin@risingstar10x.com", "9222222201", true, AccountStatus.ACTIVE);
        User member = createUser("yoga-member@risingstar10x.com", "9222222202", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Yoga test");

        String jwt = login("yoga-member@risingstar10x.com", "Pass@10x");
        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        LocalDate yesterday = today.minusDays(1);

        // 1. Both today and uncompleted yesterday appear
        mockMvc.perform(get("/api/yoga/today").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todaySession.state").value("AVAILABLE"))
                .andExpect(jsonPath("$.yesterdayPendingSession.state").value("PENDING"));

        // 2. Reject future date and 2-days-ago date
        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(today.plusDays(1)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("FUTURE_SESSION_NOT_ALLOWED"));

        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(today.minusDays(2)))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("MISSED_SESSION_EXPIRED"));

        // 3. Complete yesterday -> yesterdayPendingSession disappears
        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(yesterday))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/yoga/today").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.yesterdayPendingSession").doesNotExist());

        // 4. Complete today and reject duplicate completion
        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(today))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/yoga/logs")
                        .header("Authorization", "Bearer " + jwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CompleteYogaRequest(today))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ALREADY_COMPLETED"));

        // 5. History contains 2 completed logs
        mockMvc.perform(get("/api/yoga/logs").header("Authorization", "Bearer " + jwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
    }

    private User createUser(String email, String mobile, boolean isAdmin, AccountStatus status) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName("Yoga User");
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
