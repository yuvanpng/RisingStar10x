package com.risingstar10x.content;

import com.risingstar10x.audit.AuditService;
import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.mastery.MasteryCourse;
import com.risingstar10x.mastery.MasteryCourseRepository;
import com.risingstar10x.membership.MembershipService;
import com.risingstar10x.user.DashboardDtos.CategorySummary;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.risingstar10x.content.ContentDtos.*;

@Service
public class ContentService {

    private final CategoryRepository categoryRepository;
    private final ContentItemRepository contentItemRepository;
    private final MasteryCourseRepository masteryCourseRepository;
    private final MembershipService membershipService;
    private final AuditService auditService;
    private final Clock clock;

    public ContentService(
            CategoryRepository categoryRepository,
            ContentItemRepository contentItemRepository,
            MasteryCourseRepository masteryCourseRepository,
            MembershipService membershipService,
            AuditService auditService,
            Clock clock
    ) {
        this.categoryRepository = categoryRepository;
        this.contentItemRepository = contentItemRepository;
        this.masteryCourseRepository = masteryCourseRepository;
        this.membershipService = membershipService;
        this.auditService = auditService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CategorySummary> getActiveCategories() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(c -> new CategorySummary(
                        c.getSlug(),
                        c.getName(),
                        c.getDescription(),
                        c.getModuleType(),
                        c.getThumbnailUrl(),
                        c.getAccentColor(),
                        c.getDisplayOrder(),
                        c.isLocked()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Category> getAllCategoryEntities() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc();
    }

    @Transactional
    public Category createCategory(UUID adminId, CreateCategoryRequest req) {
        String moduleType = req.moduleType().trim().toUpperCase();
        if (!"STATIC".equals(moduleType) && !"MASTERY".equals(moduleType)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_MODULE_TYPE",
                    "Category module type must be STATIC or MASTERY.");
        }

        String rawSlug = (req.slug() != null && !req.slug().isBlank()) ? req.slug() : req.name();
        String slug = slugify(rawSlug);
        if (slug.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_SLUG",
                    "Could not derive a valid URL slug from the category name.");
        }
        if (categoryRepository.findBySlug(slug).isPresent()
                || ("MASTERY".equals(moduleType) && masteryCourseRepository.findBySlug(slug).isPresent())) {
            throw new ApiException(HttpStatus.CONFLICT, "CATEGORY_SLUG_EXISTS",
                    "A category with slug '" + slug + "' already exists.");
        }

        OffsetDateTime now = OffsetDateTime.now(clock);
        Category category = new Category();
        category.setId(UUID.randomUUID());
        category.setSlug(slug);
        category.setName(req.name().trim());
        category.setDescription(req.description().trim());
        category.setModuleType(moduleType);
        category.setThumbnailUrl(req.thumbnailUrl().trim());
        category.setAccentColor(req.accentColor().trim());
        category.setDisplayOrder(req.displayOrder());
        category.setActive(true);
        category.setLocked(req.locked());
        category.setCreatedAt(now);
        category.setUpdatedAt(now);
        categoryRepository.save(category);

        if ("MASTERY".equals(moduleType)) {
            MasteryCourse course = new MasteryCourse();
            course.setId(UUID.randomUUID());
            course.setCategoryId(category.getId());
            course.setSlug(slug);
            course.setTitle(category.getName());
            course.setDescription(category.getDescription());
            course.setThumbnailUrl(category.getThumbnailUrl());
            course.setPublicationStatus(PublicationStatus.PUBLISHED);
            course.setDisplayOrder(category.getDisplayOrder());
            course.setCreatedAt(now);
            course.setUpdatedAt(now);
            masteryCourseRepository.save(course);
        }

        auditService.record(adminId, "CATEGORY_CREATED", "CATEGORY", category.getId(),
                "Created category '" + category.getName() + "' (" + moduleType + ")");
        return category;
    }

    @Transactional
    public Category updateCategory(UUID adminId, UUID categoryId, UpdateCategoryRequest req) {
        Category category = categoryRepository.findById(categoryId)
                .filter(Category::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        category.setName(req.name().trim());
        category.setDescription(req.description().trim());
        category.setThumbnailUrl(req.thumbnailUrl().trim());
        category.setAccentColor(req.accentColor().trim());
        category.setDisplayOrder(req.displayOrder());
        category.setLocked(req.locked());
        category.setUpdatedAt(now);
        categoryRepository.save(category);

        if ("MASTERY".equals(category.getModuleType())) {
            masteryCourseRepository.findBySlug(category.getSlug()).ifPresent(course -> {
                course.setTitle(category.getName());
                course.setDescription(category.getDescription());
                course.setThumbnailUrl(category.getThumbnailUrl());
                course.setDisplayOrder(category.getDisplayOrder());
                course.setUpdatedAt(now);
                masteryCourseRepository.save(course);
            });
        }

        auditService.record(adminId, "CATEGORY_UPDATED", "CATEGORY", category.getId(),
                "Updated category '" + category.getName() + "' (locked=" + category.isLocked() + ")");
        return category;
    }

    @Transactional
    public Category setCategoryLocked(UUID adminId, UUID categoryId, boolean locked) {
        Category category = categoryRepository.findById(categoryId)
                .filter(Category::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));

        category.setLocked(locked);
        category.setUpdatedAt(OffsetDateTime.now(clock));
        categoryRepository.save(category);

        auditService.record(adminId, locked ? "CATEGORY_LOCKED" : "CATEGORY_UNLOCKED", "CATEGORY", category.getId(),
                (locked ? "Locked" : "Unlocked") + " category '" + category.getName() + "'");
        return category;
    }

    @Transactional
    public void deleteCategory(UUID adminId, UUID categoryId) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));

        if ("YOGA".equals(category.getModuleType())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "CORE_CATEGORY_PROTECTED",
                    "The core Yoga category cannot be deleted; you can edit or lock it instead.");
        }

        if ("MASTERY".equals(category.getModuleType())) {
            masteryCourseRepository.findBySlug(category.getSlug()).ifPresent(masteryCourseRepository::delete);
        }

        String name = category.getName();
        categoryRepository.delete(category);

        auditService.record(adminId, "CATEGORY_DELETED", "CATEGORY", categoryId,
                "Deleted category '" + name + "'");
    }

    private String slugify(String input) {
        String normalized = input.trim().toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        return normalized.length() > 60 ? normalized.substring(0, 60).replaceAll("-+$", "") : normalized;
    }

    @Transactional(readOnly = true)
    public PageResponse<ContentItemSummaryDto> getPublishedContentByCategorySlug(
            UUID userId,
            String categorySlug,
            Pageable pageable
    ) {
        membershipService.requireActiveMembership(userId);
        Category category = categoryRepository.findBySlug(categorySlug)
                .filter(Category::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));
        if (category.isLocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "CATEGORY_LOCKED",
                    "This category is currently locked by the administrator.");
        }

        Page<ContentItem> page = contentItemRepository.findByCategoryIdAndPublicationStatusOrderByDisplayOrderAsc(
                category.getId(),
                PublicationStatus.PUBLISHED,
                pageable
        );

        return PageResponse.from(page.map(item -> toSummaryDto(item, category)));
    }

    @Transactional(readOnly = true)
    public ContentItemDetailDto getPublishedContentDetail(UUID userId, UUID contentId) {
        membershipService.requireActiveMembership(userId);
        ContentItem item = contentItemRepository.findById(contentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CONTENT_NOT_FOUND", "Content item not found."));

        if (item.getPublicationStatus() != PublicationStatus.PUBLISHED) {
            throw new ApiException(HttpStatus.NOT_FOUND, "CONTENT_NOT_FOUND", "Content item is not available.");
        }

        Category category = categoryRepository.findById(item.getCategoryId())
                .filter(Category::isActive)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category is not available."));
        if (category.isLocked()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "CATEGORY_LOCKED",
                    "This category is currently locked by the administrator.");
        }
        return toDetailDto(item, category);
    }

    @Transactional(readOnly = true)
    public PageResponse<ContentItemDetailDto> searchAdminContent(
            UUID categoryId,
            PublicationStatus status,
            Pageable pageable
    ) {
        Map<UUID, Category> categories = categoryRepository.findAll().stream()
                .collect(Collectors.toMap(Category::getId, Function.identity()));
        Page<ContentItem> page = contentItemRepository.searchAdminContent(categoryId, status, pageable);
        return PageResponse.from(page.map(item -> toDetailDto(item, categories.get(item.getCategoryId()))));
    }

    @Transactional
    public ContentItemDetailDto createContent(UUID adminId, UpsertContentRequest req) {
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        ContentItem item = new ContentItem();
        item.setId(UUID.randomUUID());
        applyFields(item, req, now);
        item.setCreatedAt(now);
        contentItemRepository.save(item);

        auditService.record(adminId, "CONTENT_CREATED", "CONTENT_ITEM", item.getId(),
                "Created content '" + item.getTitle() + "' in " + category.getName());
        return toDetailDto(item, category);
    }

    @Transactional
    public ContentItemDetailDto updateContent(UUID adminId, UUID contentId, UpsertContentRequest req) {
        ContentItem item = contentItemRepository.findById(contentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CONTENT_NOT_FOUND", "Content item not found."));
        Category category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Category not found."));

        OffsetDateTime now = OffsetDateTime.now(clock);
        applyFields(item, req, now);
        contentItemRepository.save(item);

        auditService.record(adminId, "CONTENT_UPDATED", "CONTENT_ITEM", item.getId(),
                "Updated content '" + item.getTitle() + "' (" + item.getPublicationStatus() + ")");
        return toDetailDto(item, category);
    }

    @Transactional
    public void archiveContent(UUID adminId, UUID contentId) {
        ContentItem item = contentItemRepository.findById(contentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "CONTENT_NOT_FOUND", "Content item not found."));
        item.setPublicationStatus(PublicationStatus.ARCHIVED);
        item.setUpdatedAt(OffsetDateTime.now(clock));
        contentItemRepository.save(item);

        auditService.record(adminId, "CONTENT_ARCHIVED", "CONTENT_ITEM", item.getId(),
                "Archived content '" + item.getTitle() + "'");
    }

    private void applyFields(ContentItem item, UpsertContentRequest req, OffsetDateTime now) {
        item.setCategoryId(req.categoryId());
        item.setTitle(req.title().trim());
        item.setShortDescription(req.shortDescription() != null ? req.shortDescription().trim() : "");
        item.setDetailedDescription(req.detailedDescription() != null ? req.detailedDescription().trim() : "");
        item.setEducationalText(req.educationalText() != null ? req.educationalText().trim() : "");
        item.setMediaType(req.mediaType());
        item.setThumbnailUrl(req.thumbnailUrl().trim());
        item.setVideoUrl(req.videoUrl() != null && !req.videoUrl().isBlank() ? req.videoUrl().trim() : null);
        item.setSupportingResources(req.supportingResources());
        item.setDisplayOrder(req.displayOrder());
        item.setPublicationStatus(req.publicationStatus());
        item.setUpdatedAt(now);
    }

    private ContentItemSummaryDto toSummaryDto(ContentItem item, Category category) {
        return new ContentItemSummaryDto(
                item.getId(),
                item.getCategoryId(),
                category != null ? category.getSlug() : "",
                category != null ? category.getName() : "",
                item.getTitle(),
                item.getShortDescription(),
                item.getMediaType(),
                item.getThumbnailUrl(),
                item.getDisplayOrder(),
                item.getPublicationStatus(),
                item.getUpdatedAt()
        );
    }

    private ContentItemDetailDto toDetailDto(ContentItem item, Category category) {
        return new ContentItemDetailDto(
                item.getId(),
                item.getCategoryId(),
                category != null ? category.getSlug() : "",
                category != null ? category.getName() : "",
                item.getTitle(),
                item.getShortDescription(),
                item.getDetailedDescription(),
                item.getEducationalText(),
                item.getMediaType(),
                item.getThumbnailUrl(),
                item.getVideoUrl(),
                item.getSupportingResources(),
                item.getDisplayOrder(),
                item.getPublicationStatus(),
                item.getCreatedAt(),
                item.getUpdatedAt()
        );
    }
}
