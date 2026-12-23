package com.risingstar10x.feedback;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SessionFeedbackRepository extends JpaRepository<SessionFeedback, UUID> {

    Optional<SessionFeedback> findByUserIdAndSessionTypeAndReferenceId(
            UUID userId,
            SessionType sessionType,
            String referenceId
    );

    Page<SessionFeedback> findAllByOrderByCreatedAtDesc(Pageable pageable);

    Page<SessionFeedback> findBySessionTypeOrderByCreatedAtDesc(SessionType sessionType, Pageable pageable);
}
