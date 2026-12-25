package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
import com.risingstar10x.content.MediaType;
import com.risingstar10x.media.UploadedImageRepository;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import com.risingstar10x.yoga.YogaDtos.UpdateYogaScheduleRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase10MediaUploadIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private UploadedImageRepository uploadedImageRepository;

    private static final byte[] SAMPLE_PNG = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52
    };

    @Test
    void adminUploadsImageStoredInDatabaseAndServedPublicly() throws Exception {
        User admin = createUser("p10-admin@risingstar10x.com", "9900000101", true, AccountStatus.ACTIVE);
        User member = createUser("p10-member@risingstar10x.com", "9900000102", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Phase 10 test");

        String adminJwt = login("p10-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("p10-member@risingstar10x.com", "Pass@10x");

        MockMultipartFile validPng = new MockMultipartFile(
                "file",
                "placeholder.png",
                "image/png",
                SAMPLE_PNG
        );

        // Unauthenticated and non-admin uploads are blocked
        mockMvc.perform(multipart("/api/admin/media/images").file(validPng))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(multipart("/api/admin/media/images")
                        .file(validPng)
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isForbidden());

        // Unsupported or disguised files are rejected
        MockMultipartFile svgFile = new MockMultipartFile(
                "file",
                "bad.svg",
                "image/svg+xml",
                "<svg></svg>".getBytes()
        );
        mockMvc.perform(multipart("/api/admin/media/images")
                        .file(svgFile)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("UNSUPPORTED_IMAGE_TYPE"));

        MockMultipartFile spoofedPng = new MockMultipartFile(
                "file",
                "spoof.png",
                "image/png",
                "not-a-real-png".getBytes()
        );
        mockMvc.perform(multipart("/api/admin/media/images")
                        .file(spoofedPng)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_IMAGE_FILE"));

        // Valid admin upload persists in DB and returns retrievable URL
        MvcResult uploadResult = mockMvc.perform(multipart("/api/admin/media/images")
                        .file(validPng)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.url").isNotEmpty())
                .andExpect(jsonPath("$.contentType").value("image/png"))
                .andExpect(jsonPath("$.originalFilename").value("placeholder.png"))
                .andReturn();

        JsonNode uploadJson = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        UUID imageId = UUID.fromString(uploadJson.get("id").asText());
        String imageUrl = uploadJson.get("url").asText();
        assertTrue(uploadedImageRepository.existsById(imageId));

        // Stored image can be loaded directly by <img> without auth header
        MvcResult fetchResult = mockMvc.perform(get(imageUrl))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn();
        assertArrayEquals(SAMPLE_PNG, fetchResult.getResponse().getContentAsByteArray());

        // Stored URL works as a thumbnailUrl in Yoga schedule update
        UpdateYogaScheduleRequest yogaUpdate = new UpdateYogaScheduleRequest(
                "Monday Flow",
                "Morning breathwork",
                "Practice slowly",
                MediaType.IMAGE_PLACEHOLDER,
                imageUrl,
                null
        );
        mockMvc.perform(put("/api/admin/yoga/schedules/1")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(yogaUpdate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.thumbnailUrl").value(imageUrl));
    }

    private User createUser(String email, String mobile, boolean admin, AccountStatus status) {
        Role role = roleRepository.findByName(admin ? RoleName.ROLE_ADMIN : RoleName.ROLE_USER)
                .orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName(admin ? "Admin Ten" : "Member Ten");
        u.setEmail(email);
        u.setMobileNumber(mobile);
        u.setPasswordHash(passwordEncoder.encode("Pass@10x"));
        u.setEmailVerified(true);
        u.setMobileVerified(true);
        u.setAccountStatus(status);
        u.setRoles(Set.of(role));
        OffsetDateTime now = OffsetDateTime.now();
        u.setCreatedAt(now);
        u.setUpdatedAt(now);
        return userRepository.save(u);
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }
}
