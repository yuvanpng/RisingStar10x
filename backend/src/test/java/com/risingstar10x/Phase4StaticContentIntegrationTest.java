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
class Phase4StaticContentIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;

    @Test
    void staticContentBrowsingRequiresActiveMembership() throws Exception {
        User admin = createUser("content-admin@risingstar10x.com", "9111111101", true, AccountStatus.ACTIVE);
        User member = createUser("content-member@risingstar10x.com", "9111111102", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Test active");

        String memberJwt = login("content-member@risingstar10x.com", "Pass@10x");

        // Active member can browse seeded Body Anatomy content
        MvcResult listRes = mockMvc.perform(get("/api/categories/body-anatomy/content")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2))
                .andReturn();

        String firstContentId = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .get("content").get(0).get("id").asText();

        mockMvc.perform(get("/api/content/" + firstContentId)
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mediaType").value("IMAGE_PLACEHOLDER"));

        // Pending approval user is blocked
        createUser("pending-member@risingstar10x.com", "9111111103", false, AccountStatus.PENDING_APPROVAL);
        String pendingJwt = login("pending-member@risingstar10x.com", "Pass@10x");
        mockMvc.perform(get("/api/categories/body-anatomy/content")
                        .header("Authorization", "Bearer " + pendingJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("MEMBERSHIP_EXPIRED"));
    }

    private User createUser(String email, String mobile, boolean isAdmin, AccountStatus status) {
        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElseThrow();
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName("Test User");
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
