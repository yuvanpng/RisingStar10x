package com.risingstar10x.membership;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReactivationRequestRepository extends JpaRepository<ReactivationRequest, UUID> {
    boolean existsByUserIdAndStatus(UUID userId, ReactivationStatus status);
    List<ReactivationRequest> findByUserIdAndStatus(UUID userId, ReactivationStatus status);
    Optional<ReactivationRequest> findTopByUserIdOrderByCreatedAtDesc(UUID userId);
    Page<ReactivationRequest> findByStatusOrderByCreatedAtAsc(ReactivationStatus status, Pageable pageable);
    Page<ReactivationRequest> findAllByOrderByCreatedAtDesc(Pageable pageable);
    long countByStatus(ReactivationStatus status);
}
