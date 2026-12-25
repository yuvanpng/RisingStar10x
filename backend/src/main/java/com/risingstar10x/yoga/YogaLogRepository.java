package com.risingstar10x.yoga;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface YogaLogRepository extends JpaRepository<YogaLog, UUID> {
    boolean existsByUserIdAndSessionDate(UUID userId, LocalDate sessionDate);
    Optional<YogaLog> findByUserIdAndSessionDate(UUID userId, LocalDate sessionDate);
    List<YogaLog> findByUserIdAndSessionDateBetween(UUID userId, LocalDate start, LocalDate end);
    Page<YogaLog> findByUserIdOrderBySessionDateDesc(UUID userId, Pageable pageable);
}
