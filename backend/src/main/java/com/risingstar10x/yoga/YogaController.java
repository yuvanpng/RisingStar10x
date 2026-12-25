package com.risingstar10x.yoga;

import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

import static com.risingstar10x.yoga.YogaDtos.*;

@RestController
@RequestMapping("/api/yoga")
public class YogaController {

    private final YogaService yogaService;

    public YogaController(YogaService yogaService) {
        this.yogaService = yogaService;
    }

    @GetMapping("/today")
    public ResponseEntity<YogaTodayResponse> getToday(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(yogaService.getTodayAndPending(principal.userId()));
    }

    @GetMapping("/schedules")
    public ResponseEntity<List<YogaWeekdayTitleDto>> getScheduleTitles(
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.ok(yogaService.getScheduleTitlesForMember(principal.userId()));
    }

    @PostMapping("/logs")
    public ResponseEntity<YogaLogDto> completeSession(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody CompleteYogaRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(yogaService.completeSession(principal.userId(), request.sessionDate()));
    }

    @GetMapping("/logs")
    public ResponseEntity<PageResponse<YogaLogDto>> getHistory(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(yogaService.getHistory(
                principal.userId(),
                PageRequest.of(safePage, safeSize)
        ));
    }
}
