package com.risingstar10x.habit;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HabitLogRepository extends JpaRepository<HabitLog, UUID> {
    List<HabitLog> findByUserIdAndLogDateBetween(UUID userId, LocalDate start, LocalDate end);
    Optional<HabitLog> findByHabitIdAndUserIdAndLogDate(UUID habitId, UUID userId, LocalDate logDate);
}
