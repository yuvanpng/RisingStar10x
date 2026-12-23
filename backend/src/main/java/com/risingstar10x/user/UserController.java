package com.risingstar10x.user;

import com.risingstar10x.security.AuthenticatedUser;
import com.risingstar10x.user.DashboardDtos.UserDashboardResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;
    private final DashboardService dashboardService;

    public UserController(UserService userService, DashboardService dashboardService) {
        this.userService = userService;
        this.dashboardService = dashboardService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getMe(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(userService.getProfile(principal.userId()));
    }

    @PutMapping("/me/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return ResponseEntity.ok(userService.updateProfile(principal.userId(), request));
    }

    @GetMapping("/me/dashboard")
    public ResponseEntity<UserDashboardResponse> getDashboard(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(dashboardService.getDashboard(principal.userId()));
    }
}
