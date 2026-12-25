package com.risingstar10x.content;

import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

import static com.risingstar10x.content.ContentDtos.*;

@RestController
@RequestMapping("/api/admin/content")
@PreAuthorize("hasRole('ADMIN')")
public class AdminContentController {

    private final ContentService contentService;

    public AdminContentController(ContentService contentService) {
        this.contentService = contentService;
    }

    @GetMapping("/categories")
    public ResponseEntity<List<Category>> listCategories() {
        return ResponseEntity.ok(contentService.getAllCategoryEntities());
    }

    @PostMapping("/categories")
    public ResponseEntity<Category> createCategory(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody CreateCategoryRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(contentService.createCategory(admin.userId(), request));
    }

    @PutMapping("/categories/{categoryId}")
    public ResponseEntity<Category> updateCategory(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID categoryId,
            @Valid @RequestBody UpdateCategoryRequest request
    ) {
        return ResponseEntity.ok(contentService.updateCategory(admin.userId(), categoryId, request));
    }

    @PatchMapping("/categories/{categoryId}/lock")
    public ResponseEntity<Category> setCategoryLock(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID categoryId,
            @RequestBody CategoryLockRequest request
    ) {
        return ResponseEntity.ok(contentService.setCategoryLocked(admin.userId(), categoryId, request.locked()));
    }

    @DeleteMapping("/categories/{categoryId}")
    public ResponseEntity<Void> deleteCategory(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID categoryId
    ) {
        contentService.deleteCategory(admin.userId(), categoryId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    public ResponseEntity<PageResponse<ContentItemDetailDto>> listContent(
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) PublicationStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        return ResponseEntity.ok(contentService.searchAdminContent(
                categoryId,
                status,
                PageRequest.of(safePage, safeSize)
        ));
    }

    @PostMapping
    public ResponseEntity<ContentItemDetailDto> createContent(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @Valid @RequestBody UpsertContentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(contentService.createContent(admin.userId(), request));
    }

    @PutMapping("/{contentId}")
    public ResponseEntity<ContentItemDetailDto> updateContent(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID contentId,
            @Valid @RequestBody UpsertContentRequest request
    ) {
        return ResponseEntity.ok(contentService.updateContent(admin.userId(), contentId, request));
    }

    @DeleteMapping("/{contentId}")
    public ResponseEntity<Void> archiveContent(
            @AuthenticationPrincipal AuthenticatedUser admin,
            @PathVariable UUID contentId
    ) {
        contentService.archiveContent(admin.userId(), contentId);
        return ResponseEntity.noContent().build();
    }
}

