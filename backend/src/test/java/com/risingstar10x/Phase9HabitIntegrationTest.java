package com.risingstar10x;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.risingstar10x.auth.AuthDtos.LoginRequest;
import com.risingstar10x.config.TimeConfig;
import com.risingstar10x.habit.HabitDtos.CreateOrUpdateHabitRequest;
import com.risingstar10x.habit.HabitLog;
import com.risingstar10x.habit.HabitLogRepository;
import com.risingstar10x.habit.HabitOccurrenceType;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.*;
import com.risingstar10x.yoga.YogaService;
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
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase9HabitIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private MembershipService membershipService;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private Clock clock;
    @Autowired private HabitLogRepository habitLogRepository;
    @Autowired private YogaService yogaService;

    @Test
    void adminManagesHabitsUserTogglesOnDashboardAndAdminSeesProgress() throws Exception {
        User admin = createUser("p9-admin@risingstar10x.com", "9900000001", true, AccountStatus.ACTIVE);
        User member = createUser("p9-member@risingstar10x.com", "9900000002", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Phase 9 test");

        String adminJwt = login("p9-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("p9-member@risingstar10x.com", "Pass@10x");

        int todayIso = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE)).getDayOfWeek().getValue();

        // 1. Admin creates a specific-days habit scheduled today
        MvcResult createRes = mockMvc.perform(post("/api/admin/habits")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateOrUpdateHabitRequest(
                                "Read 10 Pages",
                                "Evening reading habit",
                                HabitOccurrenceType.SPECIFIC_DAYS,
                                List.of(todayIso),
                                null,
                                10,
                                true
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Read 10 Pages"))
                .andReturn();

        String habitId = objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asText();

        // 2. Admin updates habit occurrence to TIMES_PER_WEEK (3 days/week)
        mockMvc.perform(put("/api/admin/habits/" + habitId)
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateOrUpdateHabitRequest(
                                "Read 15 Pages",
                                "Updated reading habit",
                                HabitOccurrenceType.TIMES_PER_WEEK,
                                null,
                                3,
                                10,
                                true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Read 15 Pages"))
                .andExpect(jsonPath("$.occurrenceType").value("TIMES_PER_WEEK"))
                .andExpect(jsonPath("$.targetPerWeek").value(3));

        // 3. Member dashboard has ONLY Yoga in todayActivities, plus todayHabits
        mockMvc.perform(get("/api/users/me/dashboard").header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todayActivities.length()").value(1))
                .andExpect(jsonPath("$.todayActivities[0].id").value("yoga-today"))
                .andExpect(jsonPath("$.todayHabits[?(@.id=='" + habitId + "')].scheduledToday").value(true));

        // 4. Member toggles habit on -> completedToday = true, completedThisWeek = 1
        mockMvc.perform(post("/api/habits/" + habitId + "/toggle")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedToday").value(true))
                .andExpect(jsonPath("$.completedThisWeek").value(1))
                .andExpect(jsonPath("$.weeklyTarget").value(3));

        // 5. Admin views member progress and sees habitProgress
        mockMvc.perform(get("/api/admin/users/" + member.getId() + "/progress")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.habitProgress[?(@.habitId=='" + habitId + "')].completedToday").value(true))
                .andExpect(jsonPath("$.habitProgress[?(@.habitId=='" + habitId + "')].completedThisWeek").value(1));

        // 6. Member toggles habit off -> completedToday = false, completedThisWeek = 0
        mockMvc.perform(post("/api/habits/" + habitId + "/toggle")
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.completedToday").value(false))
                .andExpect(jsonPath("$.completedThisWeek").value(0));

        // 7. Member cannot access admin habits endpoint; Admin can delete habit
        mockMvc.perform(get("/api/admin/habits").header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/habits/" + habitId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());
    }

    @Test
    void dashboardSupportsPreviousDayAndReportsAllCompletedInWeekSummaries() throws Exception {
        User admin = createUser("p9-prev-admin@risingstar10x.com", "9900000011", true, AccountStatus.ACTIVE);
        User member = createUser("p9-prev-member@risingstar10x.com", "9900000012", false, AccountStatus.PENDING_APPROVAL);
        membershipService.grantMembership(member.getId(), admin.getId(), 30, "Phase 9 prev day test");

        String adminJwt = login("p9-prev-admin@risingstar10x.com", "Pass@10x");
        String memberJwt = login("p9-prev-member@risingstar10x.com", "Pass@10x");

        LocalDate today = LocalDate.now(clock.withZone(TimeConfig.IST_ZONE));
        LocalDate yesterday = today.minusDays(1);
        int yesterdayIso = yesterday.getDayOfWeek().getValue();

        MvcResult createRes = mockMvc.perform(post("/api/admin/habits")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CreateOrUpdateHabitRequest(
                                "Hydrate 2L",
                                "Drink water",
                                HabitOccurrenceType.SPECIFIC_DAYS,
                                List.of(yesterdayIso),
                                null,
                                1,
                                true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        UUID habitId = UUID.fromString(objectMapper.readTree(createRes.getResponse().getContentAsString()).get("id").asText());

        // Before completing yesterday's tasks, yesterday is not allCompleted
        mockMvc.perform(get("/api/users/me/dashboard")
                        .param("date", yesterday.toString())
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.selectedDate").value(yesterday.toString()))
                .andExpect(jsonPath("$.weekSummaries.length()").value(7))
                .andExpect(jsonPath("$.weekSummaries[?(@.date=='" + yesterday + "')].allCompleted").value(false));

        // Complete yesterday's yoga and habit
        yogaService.completeSession(member.getId(), yesterday);
        HabitLog log = new HabitLog();
        log.setId(UUID.randomUUID());
        log.setHabitId(habitId);
        log.setUserId(member.getId());
        log.setLogDate(yesterday);
        log.setCompletedAt(OffsetDateTime.now(clock.withZone(TimeConfig.IST_ZONE)));
        habitLogRepository.save(log);

        mockMvc.perform(get("/api/users/me/dashboard")
                        .param("date", yesterday.toString())
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todayActivities[0].progressPercent").value(100))
                .andExpect(jsonPath("$.todayHabits[?(@.id=='" + habitId + "')].completedToday").value(true))
                .andExpect(jsonPath("$.weekSummaries[?(@.date=='" + yesterday + "')].allCompleted").value(true));

        // Future date is rejected
        mockMvc.perform(get("/api/users/me/dashboard")
                        .param("date", today.plusDays(1).toString())
                        .header("Authorization", "Bearer " + memberJwt))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/habits/" + habitId)
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isNoContent());
    }

    private User createUser(String email, String mobile, boolean admin, AccountStatus status) {
        Role role = roleRepository.findByName(admin ? RoleName.ROLE_ADMIN : RoleName.ROLE_USER)
                .orElseThrow();
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setFullName(admin ? "Admin Nine" : "Member Nine");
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
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("accessToken").asText();
    }
}
