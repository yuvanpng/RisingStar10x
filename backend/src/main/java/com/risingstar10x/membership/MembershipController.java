package com.risingstar10x.membership;

import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import static com.risingstar10x.membership.MembershipDtos.*;

@RestController
@RequestMapping("/api/membership")
public class MembershipController {

    private final MembershipService membershipService;

    public MembershipController(MembershipService membershipService) {
        this.membershipService = membershipService;
    }

    @GetMapping("/me")
    public ResponseEntity<MembershipResponse> getCurrent(@AuthenticationPrincipal AuthenticatedUser principal) {
        return ResponseEntity.ok(membershipService.getCurrentMembership(principal.userId()));
    }

    @GetMapping("/history")
    public ResponseEntity<PageResponse<MembershipResponse>> getHistory(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(membershipService.getMembershipHistory(
                principal.userId(),
                PageRequest.of(safePage, safeSize)
        ));
    }

    @PostMapping("/reactivation")
    public ResponseEntity<ReactivationRequestResponse> submitReactivation(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @Valid @RequestBody(required = false) SubmitReactivationRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(membershipService.submitReactivationRequest(principal.userId(), request));
    }

    @GetMapping("/reactivation/status")
    public ResponseEntity<ReactivationRequestResponse> getReactivationStatus(
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        return ResponseEntity.ok(membershipService.getLatestReactivationStatus(principal.userId()));
    }
}
