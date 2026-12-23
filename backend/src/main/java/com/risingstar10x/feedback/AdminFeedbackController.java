package com.risingstar10x.feedback;

import com.risingstar10x.common.dto.PageResponse;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import static com.risingstar10x.feedback.FeedbackDtos.*;

@RestController
@RequestMapping("/api/admin/feedbacks")
@PreAuthorize("hasRole('ADMIN')")
public class AdminFeedbackController {

    private final FeedbackService feedbackService;

    public AdminFeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<SessionFeedbackDto>> listFeedbacks(
            @RequestParam(required = false) SessionType sessionType,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(feedbackService.listFeedbacks(
                sessionType,
                PageRequest.of(safePage, safeSize)
        ));
    }
}
