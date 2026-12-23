package com.risingstar10x.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CoachApRepository extends JpaRepository<CoachApEntry, UUID> {

    List<CoachApEntry> findByEntryTypeOrderByNameAsc(CoachApType entryType);

    List<CoachApEntry> findAllByOrderByEntryTypeAscNameAsc();

    boolean existsByEntryTypeAndNameIgnoreCase(CoachApType entryType, String name);

    Optional<CoachApEntry> findByEntryTypeAndNameIgnoreCase(CoachApType entryType, String name);
}
