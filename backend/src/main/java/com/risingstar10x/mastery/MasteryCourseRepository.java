package com.risingstar10x.mastery;

import com.risingstar10x.content.PublicationStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MasteryCourseRepository extends JpaRepository<MasteryCourse, UUID> {
    List<MasteryCourse> findByPublicationStatusOrderByDisplayOrderAsc(PublicationStatus status);
    Optional<MasteryCourse> findBySlugAndPublicationStatus(String slug, PublicationStatus status);
    Optional<MasteryCourse> findBySlug(String slug);
}
