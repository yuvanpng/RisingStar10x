# 03 – Non-Functional Requirements: RisingStar10x

## 1. Security
- **Authentication:** Stateless JWT access tokens signed with HMAC-SHA256/512 (or asymmetric key), short-lived expiration, and secure refresh/re-login handling.
- **Password Storage:** BCrypt with appropriate work factor (cost ≥ 10); plaintext passwords never logged or stored.
- **Authorization:** Spring Security method-level and route-level RBAC (`ROLE_USER`, `ROLE_ADMIN`) plus membership-status enforcement on all protected learning endpoints.
- **Input Validation:** Bean Validation (`@Valid`, Jakarta Validation annotations) on all incoming DTOs; parameterized JPA/Hibernate queries to prevent SQL injection.
- **Rate Limiting:** Throttle sensitive endpoints (`/api/auth/login`, `/api/auth/signup`, `/api/auth/forgot-password`, `/api/auth/verify-otp`) to mitigate brute-force and credential stuffing attacks.
- **CORS:** Strict origin allowlist configured via environment variables (allowing the Vercel production/preview domains and local dev origin).
- **Secrets Management:** Zero secrets in source control; all credentials (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, OTP/Email provider keys) injected via environment variables.
- **Private Media Access:** Sensitive/member-only media stored in private Supabase Storage buckets and served via short-lived backend-generated signed URLs.

---

## 2. Performance
- **Database Queries:** Proper B-tree indexes on foreign keys, lookup columns (`email`, `mobile_number`, `status`, `expires_at`, `session_date`), and composite unique keys.
- **Pagination:** All list endpoints (admin user lists, audit logs, reactivation requests, content lists, completion history) must support server-side pagination (`page`, `size`, `sort`).
- **N+1 Prevention:** Use `JOIN FETCH` or `@EntityGraph` where appropriate to avoid N+1 query overhead.
- **Frontend Optimization:** Route-based code splitting (React `lazy`/`Suspense`), image lazy-loading (`loading="lazy"`), consistent aspect-ratio containers to prevent CLS, and minimal bundle size.

---

## 3. Reliability & Data Integrity
- **Transactions:** Multi-step state transitions (e.g., approving reactivation → updating request + creating new membership + updating user status + writing audit log + creating notification) must execute inside `@Transactional` boundaries.
- **Timezone Consistency:** All business date/time evaluations (membership 30-day expiry, Yoga today/yesterday eligibility) must consistently use `Asia/Kolkata` (`ZoneId.of("Asia/Kolkata")`) regardless of server OS timezone (UTC on Render).
- **Error Handling:** Centralized `@RestControllerAdvice` returning consistent, structured JSON error responses without leaking stack traces or internal SQL details in production.
- **Health Checks:** Expose `/actuator/health` (or `/api/health`) for Render uptime monitoring.

---

## 4. Maintainability & Scalability
- **Modular Monolith:** Clean package-by-feature structure inside `com.risingstar10x.*` with strict separation: `Controller` → `Service` → `Repository` → `Entity`, communicating via `DTO`s.
- **Database Migrations:** All schema changes versioned via Flyway (`V1__...`, `V2__...`)—never `ddl-auto=update` in production.
- **Frontend Separation:** UI components never contain raw `fetch`/`axios` calls or business rules; API communication lives in `src/services/`, state in `src/context/` or hooks, and types in `src/types/`.
- **Testability:** Unit tests (JUnit 5 + Mockito) for business rules (30-day cap, Yoga grace rule, Mastery sequential unlock) and integration tests (`@SpringBootTest` / Testcontainers or H2-Postgres mode) for critical APIs.

---

## 5. Responsiveness & Accessibility (UI/UX)
- **Breakpoints:** Full responsive support for Mobile (`< 640px`), Tablet (`640px – 1024px`), and Desktop (`> 1024px`).
- **States:** Every data-driven view must handle **Loading** (skeletons/spinners), **Empty**, **Success**, and **Error** states gracefully.
- **Accessibility:** Semantic HTML, keyboard-navigable controls, sufficient WCAG AA color contrast, and descriptive `alt` text on all category/session photographs.
