package com.risingstar10x.content;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public final class ContentDtos {

    private ContentDtos() {}

    public record CreateCategoryRequest(
            @NotBlank(message = "Category name is required")
            @Size(max = 100, message = "Category name cannot exceed 100 characters")
            String name,

            @Size(max = 60, message = "Slug cannot exceed 60 characters")
            String slug,

            @NotBlank(message = "Description is required")
            String description,

            @NotBlank(message = "Module type is required")
            String moduleType,

            @NotBlank(message = "Thumbnail URL is required")
            String thumbnailUrl,

            @NotBlank(message = "Accent color is required")
            @Size(max = 20, message = "Accent color cannot exceed 20 characters")
            String accentColor,

            @Min(value = 1, message = "Display order must be at least 1")
            int displayOrder,

            boolean locked
    ) {}

    public record UpdateCategoryRequest(
            @NotBlank(message = "Category name is required")
            @Size(max = 100, message = "Category name cannot exceed 100 characters")
            String name,

            @NotBlank(message = "Description is required")
            String description,

            @NotBlank(message = "Thumbnail URL is required")
            String thumbnailUrl,

            @NotBlank(message = "Accent color is required")
            @Size(max = 20, message = "Accent color cannot exceed 20 characters")
            String accentColor,

            @Min(value = 1, message = "Display order must be at least 1")
            int displayOrder,

            boolean locked
    ) {}

    public record CategoryLockRequest(
            boolean locked
    ) {}

    public record ContentItemSummaryDto(
            UUID id,
            UUID categoryId,
            String categorySlug,
            String categoryName,
            String title,
            String shortDescription,
            MediaType mediaType,
            String thumbnailUrl,
            int displayOrder,
            PublicationStatus publicationStatus,
            OffsetDateTime updatedAt
    ) {}

    public record ContentItemDetailDto(
            UUID id,
            UUID categoryId,
            String categorySlug,
            String categoryName,
            String title,
            String shortDescription,
            String detailedDescription,
            String educationalText,
            MediaType mediaType,
            String thumbnailUrl,
            String videoUrl,
            String supportingResources,
            int displayOrder,
            PublicationStatus publicationStatus,
            OffsetDateTime createdAt,
            OffsetDateTime updatedAt
    ) {}

    public record UpsertContentRequest(
            @NotNull(message = "Category ID is required")
            UUID categoryId,

            @NotBlank(message = "Title is required")
            @Size(max = 180, message = "Title cannot exceed 180 characters")
            String title,

            String shortDescription,

            String detailedDescription,

            String educationalText,

            @NotNull(message = "Media type is required")
            MediaType mediaType,

            @NotBlank(message = "Thumbnail URL is required")
            String thumbnailUrl,

            String videoUrl,
            String supportingResources,

            @Min(value = 1, message = "Display order must be at least 1")
            int displayOrder,

            @NotNull(message = "Publication status is required")
            PublicationStatus publicationStatus
    ) {}
}
