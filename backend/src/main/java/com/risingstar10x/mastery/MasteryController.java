package com.risingstar10x.mastery;

import com.risingstar10x.security.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import static com.risingstar10x.mastery.MasteryDtos.*;

@RestController
@RequestMapping("/api/mastery")
public class MasteryController {

    private final MasteryService masteryService;

    public MasteryController(MasteryService masteryService) {
        this.masteryService = masteryService;
    }

    @GetMapping
    public ResponseEntity<List<CourseSummaryDto>> listCourses(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(masteryService.listCourses(principal.userId()));
    }

    @GetMapping("/{courseSlug}")
    public ResponseEntity<CourseDetailDto> getCourse(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String courseSlug
    ) {
        return ResponseEntity.ok(masteryService.getCourseDetail(principal.userId(), courseSlug));
    }

    @GetMapping("/{courseSlug}/sessions/{sessionId}")
    public ResponseEntity<SessionDetailDto> getSession(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String courseSlug,
            @PathVariable UUID sessionId
    ) {
        return ResponseEntity.ok(masteryService.getSessionDetail(principal.userId(), courseSlug, sessionId));
    }

    @PostMapping("/sessions/{sessionId}/complete")
    public ResponseEntity<CourseProgressDto> completeSession(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable UUID sessionId
    ) {
        return ResponseEntity.ok(masteryService.completeSession(principal.userId(), sessionId));
    }

    @GetMapping("/{courseSlug}/progress")
    public ResponseEntity<CourseProgressDto> getProgress(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String courseSlug
    ) {
        return ResponseEntity.ok(masteryService.getCourseProgress(principal.userId(), courseSlug));
    }
}
