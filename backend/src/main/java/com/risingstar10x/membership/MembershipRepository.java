package com.risingstar10x.membership;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MembershipRepository extends JpaRepository<Membership, UUID> {
    Optional<Membership> findTopByUserIdOrderByCreatedAtDesc(UUID userId);
    List<Membership> findByUserIdAndStatus(UUID userId, MembershipStatus status);
    Page<Membership> findByUserIdOrderByCreatedAtDesc(UUID userId, Pageable pageable);
    List<Membership> findByStatusAndExpiresAtLessThanEqual(MembershipStatus status, OffsetDateTime now);
}
