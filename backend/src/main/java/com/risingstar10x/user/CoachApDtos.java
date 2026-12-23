package com.risingstar10x.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class CoachApDtos {

    private CoachApDtos() {}

    public record CoachApItem(
            UUID id,
            CoachApType type,
            String name,
            OffsetDateTime createdAt
    ) {
        public static CoachApItem from(CoachApEntry entry) {
            return new CoachApItem(
                    entry.getId(),
                    entry.getEntryType(),
                    entry.getName(),
                    entry.getCreatedAt()
            );
        }
    }

    public record CoachApOptionsResponse(
            List<CoachApItem> coaches,
            List<CoachApItem> aps
    ) {}

    public record CreateCoachApRequest(
            @NotNull(message = "Type is required")
            CoachApType type,

            @NotBlank(message = "Name is required")
            @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters")
            String name
    ) {}
}
