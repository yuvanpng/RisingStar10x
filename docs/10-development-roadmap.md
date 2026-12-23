# 10 – Development Roadmap, Risks & Unresolved Decisions: RisingStar10x

## 1. Phase-by-Phase Development Roadmap

| Phase | Scope | Key Deliverables | Exit Gate |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **Product Analysis & System Design** *(Current)* | `docs/01` through `docs/10`, architecture, ER diagram, API spec, sitemap, unresolved decisions | Explicit user approval |
| **Phase 2** | **Authentication & Membership** | Repo scaffold (`frontend/`, `backend/`), Supabase DB + Flyway `V1`, Signup/Login/OTP/Email/Reset, JWT + Spring Security, 30-day membership, expiry scheduler, reactivation request & admin approval | Auth + membership tests pass; FE-BE connected |
| **Phase 3** | **User Dashboard** | Responsive UserLayout, Dashboard with welcome, membership card, today's activities, progress overview, 9 category cards with placeholder photos, notifications | Dashboard wired to live backend APIs |
| **Phase 4** | **Static Content Modules** | Flyway `V2`, Body Anatomy, Exercise, Products, Blue Zone, Wellness browsing & detail pages, `"Video coming soon"` placeholder, Admin content CRUD | Static content APIs & UI tested |
| **Phase 5** | **Yoga Module** | Flyway `V3`, 7 weekday schedule, `Asia/Kolkata` today + yesterday grace rule, explicit completion logging, history, Admin weekday schedule UI | Yoga date-rule unit & integration tests pass |
| **Phase 6** | **Mastery Modules** | Flyway `V4`, Life/Money/Health Mastery courses, sequential unlock enforcement, locked-session `403` guard, completion tracking, Admin course/session CRUD | Mastery unlock tests pass |
| **Phase 7** | **Admin Dashboard** | Full AdminLayout, live statistics, user search/filter/status, membership management, reactivation queue, content/yoga/mastery UIs, progress monitor, audit log viewer | All admin flows & RBAC verified |
| **Phase 8** | **Testing & Production Deployment** | E2E/integration/security/responsive testing, Vercel + Render + Supabase production setup, CORS, health checks, backups, monitoring | Verified production deployment |

---

## 2. Technical Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Timezone drift** between Render (UTC) and business rules (`Asia/Kolkata`) | Wrong Yoga day or premature/late membership expiry | Inject a `Clock` / `ZoneId.of("Asia/Kolkata")` bean across all date/time services; unit test boundary times (e.g., 23:59 IST vs 00:01 IST). |
| **Render free/starter cold starts & connection pooling** | Slow initial requests or exhausted Supabase Postgres connections | Configure HikariCP `maximum-pool-size` conservatively (e.g., 5–10) for Supabase pooler; add `/api/health` keep-alive/monitoring. |
| **OTP / Email provider delays or unconfigured credentials** | Blocks Phase 2 verification testing | Abstract `OtpSender` and `EmailSender` behind Spring interfaces with a dev-only console logger profile while waiting for production provider keys. |
| **Large future video files** | Bandwidth/storage cost and unauthorized sharing | Keep media behind private Supabase Storage buckets and issue short-lived signed URLs only after backend membership & unlock checks. |

---

## 3. Unresolved Business Decisions (Require User Clarification Before Phase 2)

1. **OTP & Email Verification Providers:** Which SMS/OTP provider (e.g., Twilio, MSG91, AWS SNS) and Email provider (e.g., Resend, SendGrid, AWS SES, Gmail SMTP) should be integrated?
2. **Initial Membership Activation:** Once a user completes email + mobile verification, is their first 30-day membership activated **automatically**, or must an **Admin manually approve** new signups before their first 30-day period begins?
3. **Membership Expiry Time Convention:** Should a 30-day membership expire at the **exact timestamp** (`start_at + 30 days`) or at **23:59:59 IST** on the 30th calendar day?
4. **Deactivated Account Login Behavior:** When an Admin manually sets an account to `DEACTIVATED`, should the user be blocked from logging in altogether, or allowed to log in only to see a `"Deactivated"` notice? Also, what happens to their active membership period if re-enabled later?
5. **Initial Content & Mastery Structure:** What initial placeholder items/topics should be seeded for the 5 static categories, the 7 Yoga weekdays, and the 3 Mastery courses (or will Admins populate everything via the dashboard)?
6. **Direct Image Uploads in Admin Dashboard:** Should Admins upload photographs directly to Supabase Storage from the Admin UI (recommended), or paste external/curated image URLs, or both?
7. **Notification Channels:** Are in-app notifications sufficient for Phase 2–7, or are automated **email/SMS notifications** also required for membership expiry warnings and reactivation approvals?
8. **Future Video Completion Rules (Planning):** When real videos are added later, will completion require a minimum watch percentage (e.g., 80%), or remain an explicit user confirmation?
