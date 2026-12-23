# 09 – Security Design: RisingStar10x

## 1. Authentication & Token Strategy
- **Password Hashing:** `BCryptPasswordEncoder` (strength 12 recommended). Passwords are validated for complexity (min 8 chars, upper, lower, digit, special char) via Jakarta Bean Validation.
- **JWT Access Tokens:** Stateless, short-lived JWTs (e.g., 15–60 minutes, or configurable via `JWT_EXPIRATION_MS`) signed with HMAC-SHA256 (`JWT_SECRET` ≥ 256-bit key from env).
- **Claims:** `sub` (user UUID), `roles` (`ROLE_USER` / `ROLE_ADMIN`), `iat`, `exp`. Note: Membership `ACTIVE`/`EXPIRED` status is **always checked against the database/service layer**, not trusted from a stale JWT claim.
- **OTP & Password Reset Tokens:** Stored as hashed values (SHA-256/BCrypt) with short TTLs (e.g., 10–15 minutes), single-use enforcement, and attempt limits.

---

## 2. Authorization & Membership Guard
1. **Spring Security Filter Chain:**
   - Public: `/api/auth/**`, `/api/health`, `/actuator/health`.
   - Admin: `/api/admin/**` → requires `ROLE_ADMIN`.
   - Authenticated User: `/api/users/me/**`, `/api/membership/**`, `/api/notifications/**` → requires valid JWT (allows `EXPIRED` users to view status & request reactivation).
   - Protected Learning Content: `/api/categories/**`, `/api/content/**`, `/api/yoga/**`, `/api/mastery/**` → requires valid JWT **AND** `ACTIVE` membership (enforced via a dedicated `MembershipGuard` / Spring Security authorization manager or aspect/service check).
2. **Backend-Only Source of Truth:**
   - Yoga date eligibility (`Asia/Kolkata` today + uncompleted yesterday) is computed exclusively server-side.
   - Mastery session unlocking is computed exclusively server-side.
   - 30-day membership cap is enforced in both Java service logic and PostgreSQL `CHECK` constraints.

---

## 3. API & Infrastructure Hardening
- **Rate Limiting:** Bucket4j / Caffeine in-memory rate limiter on `/api/auth/login`, `/api/auth/signup`, `/api/auth/verify-otp`, `/api/auth/forgot-password` to prevent brute-force and SMS/email bombing.
- **CORS:** Explicit origin allowlist (`CORS_ALLOWED_ORIGINS` env var) with `allowCredentials(true)` or header-based Bearer auth, restricting methods and headers.
- **Data Exposure:** Controllers only accept and return DTOs—never JPA `@Entity` classes.
- **Logging Hygiene:** Never log passwords, JWTs, OTP codes, `SUPABASE_SERVICE_ROLE_KEY`, or `DB_PASSWORD`.
- **Storage Security:**
  - Public/semi-public category thumbnails may use public or signed URLs.
  - Member-only documents and future videos reside in **private** Supabase Storage buckets; the backend verifies `ACTIVE` membership (+ Mastery unlock) before generating a short-lived signed URL.
