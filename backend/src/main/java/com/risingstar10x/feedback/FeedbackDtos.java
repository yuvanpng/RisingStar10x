package com.risingstar10x.feedback;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.UUID;

public class FeedbackDtos {

    public record SubmitFeedbackRequest(
            @NotNull SessionType sessionType,
            @NotBlank @Size(max = 100) String referenceId,
            @NotBlank @Size(max = 200) String sessionTitle,
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 2000) String feedbackText
    ) {}

    public record SessionFeedbackDto(
            UUID id,
            UUID userId,
            String userFullName,
            String userEmail,
            SessionType sessionType,
            String referenceId,
            String sessionTitle,
            int rating,
            String feedbackText,
            OffsetDateTime createdAt
    ) {}
}
