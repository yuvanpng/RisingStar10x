package com.risingstar10x.yoga;

import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import static com.risingstar10x.yoga.YogaDtos.UpdateYogaScheduleRequest;

@RestController
@RequestMapping("/api/admin/yoga/schedules")
@PreAuthorize("hasRole('ADMIN')")
@Validated
public class AdminYogaController {

    private final YogaService yogaService;

    public AdminYogaController(YogaService yogaService) {
        this.yogaService = yogaService;
    }

    @GetMapping
    public ResponseEntity<List<YogaSchedule>> listSchedules() {
        return ResponseEntity.ok(yogaService.getAllSchedules());
    }

    @PutMapping("/{weekday}")
    public ResponseEntity<YogaSchedule> updateSchedule(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable @Min(1) @Max(7) short weekday,
            @Valid @RequestBody UpdateYogaScheduleRequest request
    ) {
        return ResponseEntity.ok(yogaService.updateSchedule(admin.userId(), weekday, request));
    }
}
