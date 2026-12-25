package com.risingstar10x.mastery;

import com.risingstar10x.content.PublicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface MasterySessionRepository extends JpaRepository<MasterySession, UUID> {
    List<MasterySession> findByCourseIdAndPublicationStatusOrderByDisplayOrderAscSessionNumberAsc(
            UUID courseId,
            PublicationStatus status
    );
    List<MasterySession> findByCourseIdOrderByDisplayOrderAscSessionNumberAsc(UUID courseId);
    List<MasterySession> findAllByOrderByCourseIdAscDisplayOrderAscSessionNumberAsc();
}
