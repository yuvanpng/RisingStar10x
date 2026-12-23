package com.risingstar10x.habit;

import com.risingstar10x.habit.HabitDtos.TodayHabitItemDto;
import com.risingstar10x.habit.HabitDtos.ToggleHabitResponse;
import com.risingstar10x.security.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/habits")
public class HabitController {

    private final HabitService habitService;

    public HabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    @GetMapping("/today")
    public ResponseEntity<List<TodayHabitItemDto>> getTodayHabits(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(habitService.getTodayHabitsForUser(user.userId()));
    }

    @PostMapping("/{habitId}/toggle")
    public ResponseEntity<ToggleHabitResponse> toggleTodayHabit(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable UUID habitId
    ) {
        return ResponseEntity.ok(habitService.toggleTodayHabit(user.userId(), habitId));
    }
}
