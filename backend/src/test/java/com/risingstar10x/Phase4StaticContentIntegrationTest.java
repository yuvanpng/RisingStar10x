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

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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

    @Test
    void adminCanEditAndLockCategoriesForAllUsers() throws Exception {
        User admin = createUser("cat-admin@risingstar10x.com", "9111111104", true, AccountStatus.ACTIVE);
        User member = createUser("cat-member@risingstar10x.com", "9111111105", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Test active");

        String adminJwt = login("cat-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("cat-member@risingstar10x.com", "Pass@10x");

        // Fetch categories as admin and locate exercise category
        MvcResult catsRes = mockMvc.perform(get("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode cats = objectMapper.readTree(catsRes.getResponse().getContentAsString());
        String exerciseId = null;
        for (JsonNode cat : cats) {
            if ("exercise".equals(cat.get("slug").asText())) {
                exerciseId = cat.get("id").asText();
                break;
            }
        }

        // Non-admin cannot edit or lock a category
        mockMvc.perform(patch("/api/admin/content/categories/" + exerciseId + "/lock")
                        .header("Authorization", "Bearer " + memberJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"locked\":true}"))
                .andExpect(status().isForbidden());

        // Admin edits category details and locks it
        mockMvc.perform(put("/api/admin/content/categories/" + exerciseId)
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Exercise & Mobility",
                                  "description": "Updated functional movement guides.",
                                  "thumbnailUrl": "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80",
                                  "accentColor": "peach",
                                  "displayOrder": 3,
                                  "locked": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Exercise & Mobility"))
                .andExpect(jsonPath("$.locked").value(true));

        // User dashboard still sees all categories, with exercise marked locked=true
        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[?(@.slug=='exercise')].title").value("Exercise & Mobility"))
                .andExpect(jsonPath("$.categories[?(@.slug=='exercise')].locked").value(true));

        // User cannot open locked category content
        mockMvc.perform(get("/api/categories/exercise/content")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("CATEGORY_LOCKED"));

        // Admin unlocks the category
        mockMvc.perform(patch("/api/admin/content/categories/" + exerciseId + "/lock")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"locked\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.locked").value(false));

        // User can now access the unlocked category content
        mockMvc.perform(get("/api/categories/exercise/content")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(2));
    }

    @Test
    void adminCanCreateAndDeleteCategories() throws Exception {
        User admin = createUser("cat-crud-admin@risingstar10x.com", "9111111106", true, AccountStatus.ACTIVE);
        User member = createUser("cat-crud-member@risingstar10x.com", "9111111107", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Test active");

        String adminJwt = login("cat-crud-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("cat-crud-member@risingstar10x.com", "Pass@10x");

        // Non-admin cannot create a category
        mockMvc.perform(post("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + memberJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Sleep Science",
                                  "moduleType": "STATIC",
                                  "description": "Deep sleep habits",
                                  "thumbnailUrl": "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80",
                                  "accentColor": "sky",
                                  "displayOrder": 10,
                                  "locked": false
                                }
                                """))
                .andExpect(status().isForbidden());

        // Admin creates a new STATIC category (auto-generating slug)
        MvcResult createStaticRes = mockMvc.perform(post("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Sleep Science",
                                  "moduleType": "STATIC",
                                  "description": "Deep sleep habits",
                                  "thumbnailUrl": "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80",
                                  "accentColor": "sky",
                                  "displayOrder": 10,
                                  "locked": false
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("sleep-science"))
                .andExpect(jsonPath("$.name").value("Sleep Science"))
                .andReturn();
        String staticCatId = objectMapper.readTree(createStaticRes.getResponse().getContentAsString()).get("id").asText();

        // Admin creates a new MASTERY category
        MvcResult createMasteryRes = mockMvc.perform(post("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Focus Mastery",
                                  "moduleType": "MASTERY",
                                  "description": "Deep work course",
                                  "thumbnailUrl": "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=800&q=80",
                                  "accentColor": "lime",
                                  "displayOrder": 11,
                                  "locked": false
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug").value("focus-mastery"))
                .andReturn();
        String masteryCatId = objectMapper.readTree(createMasteryRes.getResponse().getContentAsString()).get("id").asText();

        // User sees new categories on dashboard and can open the new mastery course
        mockMvc.perform(get("/api/users/me/dashboard")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[?(@.slug=='sleep-science')].title").value("Sleep Science"))
                .andExpect(jsonPath("$.categories[?(@.slug=='focus-mastery')].moduleType").value("MASTERY"));

        mockMvc.perform(get("/api/mastery/focus-mastery")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Focus Mastery"));

        // Admin deletes both created categories
        mockMvc.perform(delete("/api/admin/content/categories/" + staticCatId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/admin/content/categories/" + masteryCatId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());

        // Core Yoga category cannot be deleted
        MvcResult catsRes = mockMvc.perform(get("/api/admin/content/categories")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andReturn();
        String yogaId = null;
        for (JsonNode cat : objectMapper.readTree(catsRes.getResponse().getContentAsString())) {
            if ("yoga".equals(cat.get("slug").asText())) {
                yogaId = cat.get("id").asText();
                break;
            }
        }
        mockMvc.perform(delete("/api/admin/content/categories/" + yogaId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("CORE_CATEGORY_PROTECTED"));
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
