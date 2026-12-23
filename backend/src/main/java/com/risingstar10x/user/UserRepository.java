package com.risingstar10x.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);

    boolean existsByMobileNumber(String mobileNumber);

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByUsernameIgnoreCase(String username);

    Optional<User> findByMobileNumber(String mobileNumber);

    @Query("SELECT u FROM User u WHERE LOWER(u.email) = LOWER(:identifier) OR LOWER(u.username) = LOWER(:identifier)")
    Optional<User> findByEmailOrUsername(@Param("identifier") String identifier);

    long countByAccountStatus(AccountStatus status);

    @Query("""
            SELECT u FROM User u
            WHERE (:status IS NULL OR u.accountStatus = :status)
              AND (:search IS NULL OR :search = ''
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.username) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR u.mobileNumber LIKE CONCAT('%', :search, '%')
                   OR LOWER(u.coachName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.apName) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<User> searchUsers(
            @Param("status") AccountStatus status,
            @Param("search") String search,
            Pageable pageable
    );
}
