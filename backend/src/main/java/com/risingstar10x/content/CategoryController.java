package com.risingstar10x.content;

import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.content.ContentDtos.ContentItemSummaryDto;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.security.AuthenticatedUser;
import com.risingstar10x.user.DashboardDtos.CategorySummary;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final ContentService contentService;
    private final MembershipService membershipService;

    public CategoryController(ContentService contentService, MembershipService membershipService) {
        this.contentService = contentService;
        this.membershipService = membershipService;
    }

    @GetMapping
    public ResponseEntity<List<CategorySummary>> listCategories(@AuthenticationPrincipal AuthenticatedUser principal) {
        membershipService.requireActiveMembership(principal.userId());
        return ResponseEntity.ok(contentService.getActiveCategories());
    }

    @GetMapping("/{categorySlug}/content")
    public ResponseEntity<PageResponse<ContentItemSummaryDto>> listCategoryContent(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable String categorySlug,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(contentService.getPublishedContentByCategorySlug(
                principal.userId(),
                categorySlug,
                PageRequest.of(safePage, safeSize)
        ));
    }
}
