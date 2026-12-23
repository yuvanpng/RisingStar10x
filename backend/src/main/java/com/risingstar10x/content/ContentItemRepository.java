package com.risingstar10x.content;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface ContentItemRepository extends JpaRepository<ContentItem, UUID> {

    Page<ContentItem> findByCategoryIdAndPublicationStatusOrderByDisplayOrderAsc(
            UUID categoryId,
            PublicationStatus status,
            Pageable pageable
    );

    @Query("""
            SELECT c FROM ContentItem c
            WHERE (:categoryId IS NULL OR c.categoryId = :categoryId)
              AND (:status IS NULL OR c.publicationStatus = :status)
            ORDER BY c.displayOrder ASC, c.createdAt DESC
            """)
    Page<ContentItem> searchAdminContent(
            @Param("categoryId") UUID categoryId,
            @Param("status") PublicationStatus status,
            Pageable pageable
    );
}
