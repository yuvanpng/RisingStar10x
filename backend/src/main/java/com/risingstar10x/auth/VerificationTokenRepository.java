package com.risingstar10x.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

public interface VerificationTokenRepository extends JpaRepository<VerificationToken, UUID> {
    Optional<VerificationToken> findByTokenHashAndTokenType(String tokenHash, String tokenType);

    @Modifying
    @Query("UPDATE VerificationToken t SET t.usedAt = :now WHERE t.userId = :userId AND t.tokenType = :tokenType AND t.usedAt IS NULL")
    int invalidateUnusedTokens(@Param("userId") UUID userId, @Param("tokenType") String tokenType, @Param("now") OffsetDateTime now);
}
