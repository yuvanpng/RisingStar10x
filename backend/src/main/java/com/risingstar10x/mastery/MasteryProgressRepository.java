package com.risingstar10x.mastery;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface MasteryProgressRepository extends JpaRepository<MasteryProgress, UUID> {
    List<MasteryProgress> findByUserIdAndCourseId(UUID userId, UUID courseId);
    boolean existsByUserIdAndSessionId(UUID userId, UUID sessionId);
}
