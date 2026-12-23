package com.risingstar10x.user;

import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.config.TimeConfig;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final Clock clock;

    public UserService(UserRepository userRepository, Clock clock) {
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public User getUserById(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(UUID userId) {
        return UserProfileResponse.from(getUserById(userId));
    }

    @Transactional
    public UserProfileResponse updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = getUserById(userId);
        user.setFullName(request.fullName().trim());
        user.setUpdatedAt(OffsetDateTime.now(clock).withOffsetSameInstant(TimeConfig.IST_ZONE.getRules().getOffset(clock.instant())));
        return UserProfileResponse.from(userRepository.save(user));
    }
}
