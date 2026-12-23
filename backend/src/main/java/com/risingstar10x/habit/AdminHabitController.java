package com.risingstar10x.habit;

import com.risingstar10x.habit.HabitDtos.CreateOrUpdateHabitRequest;
import com.risingstar10x.habit.HabitDtos.HabitAdminDto;
import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/habits")
@PreAuthorize("hasRole('ADMIN')")
public class AdminHabitController {

    private final HabitService habitService;

    public AdminHabitController(HabitService habitService) {
        this.habitService = habitService;
    }

    @GetMapping
    public ResponseEntity<List<HabitAdminDto>> listHabits() {
        return ResponseEntity.ok(habitService.listAllForAdmin());
    }

    @PostMapping
    public ResponseEntity<HabitAdminDto> createHabit(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody CreateOrUpdateHabitRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(habitService.createHabit(admin.userId(), request));
    }

    @PutMapping("/{habitId}")
    public ResponseEntity<HabitAdminDto> updateHabit(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID habitId,
            @Valid @RequestBody CreateOrUpdateHabitRequest request
    ) {
        return ResponseEntity.ok(habitService.updateHabit(admin.userId(), habitId, request));
    }

    @DeleteMapping("/{habitId}")
    public ResponseEntity<Void> deleteHabit(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID habitId
    ) {
        habitService.deleteHabit(admin.userId(), habitId);
        return ResponseEntity.noContent().build();
    }
}
