package com.risingstar10x.config;

import com.risingstar10x.membership.Membership;
import com.risingstar10x.membership.MembershipRepository;
import com.risingstar10x.membership.MembershipStatus;
import com.risingstar10x.notification.NotificationService;
import com.risingstar10x.user.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Set;
import java.util.UUID;

/**
 * Seeds demo user and admin accounts in development/local environments for quick testing.
 */
@Component
public class DevDataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);

    private final boolean seedEnabled;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final MembershipRepository membershipRepository;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public DevDataSeeder(
            @Value("${app.seed.demo-users:false}") boolean seedEnabled,
            UserRepository userRepository,
            RoleRepository roleRepository,
            MembershipRepository membershipRepository,
            NotificationService notificationService,
            PasswordEncoder passwordEncoder,
            Clock clock
    ) {
        this.seedEnabled = seedEnabled;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.membershipRepository = membershipRepository;
        this.notificationService = notificationService;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }

        Role userRole = roleRepository.findByName(RoleName.ROLE_USER).orElse(null);
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN).orElse(null);
        if (userRole == null || adminRole == null) {
            return;
        }

        OffsetDateTime now = OffsetDateTime.now(clock);

        // 1. Demo Active Member
        if (!userRepository.existsByEmailIgnoreCase("demo@risingstar10x.com")
                && !userRepository.existsByMobileNumber("9876500001")) {
            User demo = new User();
            demo.setId(UUID.randomUUID());
            demo.setFullName("James Carter");
            demo.setUsername("demo");
            demo.setEmail("demo@risingstar10x.com");
            demo.setMobileNumber("9876500001");
            demo.setPasswordHash(passwordEncoder.encode("Demo@10x"));
            demo.setEmailVerified(true);
            demo.setMobileVerified(true);
            demo.setAccountStatus(AccountStatus.ACTIVE);
            demo.setCreatedAt(now);
            demo.setUpdatedAt(now);
            demo.setRoles(Set.of(userRole));
            userRepository.save(demo);

            Membership membership = new Membership();
            membership.setId(UUID.randomUUID());
            membership.setUserId(demo.getId());
            membership.setStartAt(now);
            membership.setExpiresAt(LocalDate.now(clock).plusDays(29).atTime(23, 59, 59).atZone(TimeConfig.IST_ZONE).toOffsetDateTime());
            membership.setStatus(MembershipStatus.ACTIVE);
            membership.setNotes("Demo 30-day active membership");
            membership.setCreatedAt(now);
            membershipRepository.save(membership);

            notificationService.notifyUser(
                    demo.getId(),
                    "Welcome to RisingStar10x",
                    "Your 30-day wellness membership is active. Explore today's plan and 9 mastery categories!",
                    "MEMBERSHIP_ACTIVE"
            );
            log.info("Seeded demo member: demo@risingstar10x.com / Demo@10x");
        }

        // 2. Demo Admin
        if (!userRepository.existsByEmailIgnoreCase("admin@risingstar10x.com")
                && !userRepository.existsByMobileNumber("9876500000")) {
            User admin = new User();
            admin.setId(UUID.randomUUID());
            admin.setFullName("RisingStar Admin");
            admin.setUsername("admin");
            admin.setEmail("admin@risingstar10x.com");
            admin.setMobileNumber("9876500000");
            admin.setPasswordHash(passwordEncoder.encode("Admin@10x"));
            admin.setEmailVerified(true);
            admin.setMobileVerified(true);
            admin.setAccountStatus(AccountStatus.ACTIVE);
            admin.setCreatedAt(now);
            admin.setUpdatedAt(now);
            admin.setRoles(Set.of(adminRole, userRole));
            userRepository.save(admin);

            Membership adminMembership = new Membership();
            adminMembership.setId(UUID.randomUUID());
            adminMembership.setUserId(admin.getId());
            adminMembership.setStartAt(now);
            adminMembership.setExpiresAt(LocalDate.now(clock).plusDays(364).atTime(23, 59, 59).atZone(TimeConfig.IST_ZONE).toOffsetDateTime());
            adminMembership.setStatus(MembershipStatus.ACTIVE);
            adminMembership.setNotes("Demo admin membership");
            adminMembership.setCreatedAt(now);
            membershipRepository.save(adminMembership);

            log.info("Seeded demo admin: admin@risingstar10x.com / Admin@10x");
        }
    }
}
