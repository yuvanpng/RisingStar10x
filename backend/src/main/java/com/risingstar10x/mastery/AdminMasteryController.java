package com.risingstar10x.mastery;

import com.risingstar10x.content.PublicationStatus;
import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import static com.risingstar10x.mastery.MasteryDtos.*;

@RestController
@RequestMapping("/api/admin/mastery")
@PreAuthorize("hasRole('ADMIN')")
public class AdminMasteryController {

    private final MasteryService masteryService;

    public AdminMasteryController(MasteryService masteryService) {
        this.masteryService = masteryService;
    }

    @GetMapping("/sessions")
    public ResponseEntity<List<AdminMasterySessionDto>> listSessions(
            @RequestParam(required = false) String courseSlug,
            @RequestParam(required = false) PublicationStatus status
    ) {
        return ResponseEntity.ok(masteryService.listAdminSessions(courseSlug, status));
    }

    @PostMapping("/sessions")
    public ResponseEntity<AdminMasterySessionDto> createSession(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody UpsertMasterySessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(masteryService.createAdminSession(admin.userId(), request));
    }

    @PutMapping("/sessions/{sessionId}")
    public ResponseEntity<AdminMasterySessionDto> updateSession(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID sessionId,
            @Valid @RequestBody UpsertMasterySessionRequest request
    ) {
        return ResponseEntity.ok(masteryService.updateAdminSession(admin.userId(), sessionId, request));
    }

    @DeleteMapping("/sessions/{sessionId}")
    public ResponseEntity<Void> archiveSession(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID sessionId
    ) {
        masteryService.archiveAdminSession(admin.userId(), sessionId);
        return ResponseEntity.noContent().build();
    }
}
