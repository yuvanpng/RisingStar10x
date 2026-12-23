package com.risingstar10x.content;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public final class ContentDtos {

    private ContentDtos() {}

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

            @NotBlank(message = "Short description is required")
            String shortDescription,

            @NotBlank(message = "Detailed description is required")
            String detailedDescription,

            @NotBlank(message = "Educational text is required")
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
