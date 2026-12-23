package com.risingstar10x.feedback;

import com.risingstar10x.common.dto.PageResponse;
import com.risingstar10x.common.exception.ApiException;
import com.risingstar10x.user.User;
import com.risingstar10x.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.risingstar10x.feedback.FeedbackDtos.*;

@Service
public class FeedbackService {

    private final SessionFeedbackRepository feedbackRepository;
    private final UserRepository userRepository;
    private final Clock clock;

    public FeedbackService(
            SessionFeedbackRepository feedbackRepository,
            UserRepository userRepository,
            Clock clock
    ) {
        this.feedbackRepository = feedbackRepository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional
    public SessionFeedbackDto submitFeedback(UUID userId, SubmitFeedbackRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found"));

        SessionFeedback entity = feedbackRepository
                .findByUserIdAndSessionTypeAndReferenceId(userId, request.sessionType(), request.referenceId().trim())
                .orElseGet(() -> {
                    SessionFeedback fresh = new SessionFeedback();
                    fresh.setId(UUID.randomUUID());
                    fresh.setUserId(userId);
                    fresh.setSessionType(request.sessionType());
                    fresh.setReferenceId(request.referenceId().trim());
                    return fresh;
                });

        entity.setSessionTitle(request.sessionTitle().trim());
        entity.setRating(request.rating().shortValue());
        entity.setFeedbackText(request.feedbackText() != null ? request.feedbackText().trim() : null);
        entity.setCreatedAt(OffsetDateTime.now(clock));

        SessionFeedback saved = feedbackRepository.save(entity);
        return toDto(saved, user);
    }

    @Transactional(readOnly = true)
    public PageResponse<SessionFeedbackDto> listFeedbacks(SessionType sessionType, Pageable pageable) {
        Page<SessionFeedback> page = sessionType == null
                ? feedbackRepository.findAllByOrderByCreatedAtDesc(pageable)
                : feedbackRepository.findBySessionTypeOrderByCreatedAtDesc(sessionType, pageable);

        Map<UUID, User> usersById = userRepository.findAllById(
                page.getContent().stream().map(SessionFeedback::getUserId).collect(Collectors.toSet())
        ).stream().collect(Collectors.toMap(User::getId, u -> u));

        return PageResponse.from(page.map(fb -> toDto(fb, usersById.get(fb.getUserId()))));
    }

    private SessionFeedbackDto toDto(SessionFeedback fb, User user) {
        return new SessionFeedbackDto(
                fb.getId(),
                fb.getUserId(),
                user != null ? user.getFullName() : "Member",
                user != null ? user.getEmail() : "",
                fb.getSessionType(),
                fb.getReferenceId(),
                fb.getSessionTitle(),
                fb.getRating(),
                fb.getFeedbackText(),
                fb.getCreatedAt()
        );
    }
}
