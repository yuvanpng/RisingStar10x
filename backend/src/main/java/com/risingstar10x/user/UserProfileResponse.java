package com.risingstar10x.user;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record UserProfileResponse(
        UUID id,
        String fullName,
        String username,
        String email,
        String mobileNumber,
        String coachName,
        String apName,
        boolean emailVerified,
        boolean mobileVerified,
        AccountStatus accountStatus,
        List<String> roles,
        OffsetDateTime createdAt
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getFullName(),
                user.getUsername(),
                user.getEmail(),
                user.getMobileNumber(),
                user.getCoachName(),
                user.getApName(),
                user.isEmailVerified(),
                user.isMobileVerified(),
                user.getAccountStatus(),
                user.getRoles().stream().map(r -> r.getName().name()).sorted().toList(),
                user.getCreatedAt()
        );
    }
}
