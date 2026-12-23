package com.risingstar10x.content;

import com.risingstar10x.content.ContentDtos.ContentItemDetailDto;
import com.risingstar10x.security.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/content")
public class ContentController {

    private final ContentService contentService;

    public ContentController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/{contentId}")
    public ResponseEntity<ContentItemDetailDto> getDetail(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable UUID contentId
    ) {
        return ResponseEntity.ok(contentService.getPublishedContentDetail(principal.userId(), contentId));
    }
}
