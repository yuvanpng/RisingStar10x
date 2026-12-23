package com.risingstar10x.yoga;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface YogaScheduleRepository extends JpaRepository<YogaSchedule, UUID> {
    Optional<YogaSchedule> findByWeekday(short weekday);
    List<YogaSchedule> findAllByOrderByWeekdayAsc();
}
