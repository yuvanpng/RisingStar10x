# 04 – System Architecture: RisingStar10x

## 1. High-Level Architecture

RisingStar10x uses a **decoupled client-server architecture**:
- **Frontend:** Single-Page Application (React + TypeScript + Vite + Tailwind CSS) hosted on **Vercel**.
- **Backend:** Modular Monolithic REST API (Java + Spring Boot) hosted on **Render**.
- **Database & Object Storage:** **Supabase PostgreSQL** (via JDBC/HikariCP + Flyway) and **Supabase Storage** (via backend REST/S3-compatible API using the service role key).

```mermaid
flowchart TD
    Client["Browser / Mobile (React SPA on Vercel)"] -->|HTTPS REST API + JWT| API["Spring Boot Modular Monolith (Render)"]

    subgraph Backend Modules
        Auth["auth"]
        User["user"]
        Membership["membership"]
        Content["content"]
        Yoga["yoga"]
        Mastery["mastery"]
        Progress["progress"]
        Admin["admin"]
        Notif["notification"]
        Audit["audit"]
        Storage["storage (Supabase client)"]
    end

    API --> Auth
    API --> User
    API --> Membership
    API --> Content
    API --> Yoga
    API --> Mastery
    API --> Progress
    API --> Admin
    API --> Notif
    API --> Audit
    API --> Storage

    Backend_DB[("Supabase PostgreSQL")]
    Backend_Obj[("Supabase Storage")]

    Auth & User & Membership & Content & Yoga & Mastery & Progress & Admin & Notif & Audit -->|JDBC / JPA| Backend_DB
    Storage -->|Service Role Key / Signed URLs| Backend_Obj
```

---

## 2. Repository & Folder Structure

Single GitHub repository: `risingstar10x`

```text
risingstar10x/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/          # Buttons, Inputs, Cards, Badges, Modals, States
│   │   │   ├── layout/          # Navbar, Sidebar, Footer, MobileNav
│   │   │   ├── dashboard/       # MembershipCard, ProgressWidget, TodayWidget
│   │   │   ├── content/         # CategoryCard, MediaPlaceholder, ContentDetail
│   │   │   └── forms/           # Auth & Admin form components
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Signup, VerifyOtp, VerifyEmail, Forgot/ResetPassword
│   │   │   ├── dashboard/       # User Dashboard
│   │   │   ├── categories/      # Static category listing & detail pages
│   │   │   ├── yoga/            # Daily Yoga & history
│   │   │   ├── mastery/         # Mastery courses & sequential session player
│   │   │   ├── profile/         # Profile, Membership status, Reactivation, Notifications
│   │   │   └── admin/           # Admin Overview, Users, Reactivations, Content, Yoga, Mastery, Audit
│   │   ├── layouts/             # AuthLayout, UserLayout, AdminLayout
│   │   ├── services/            # Axios instance + domain API clients
│   │   ├── hooks/               # Custom hooks (useAuth, useMembership, etc.)
│   │   ├── context/             # AuthContext
│   │   ├── types/               # TypeScript interfaces & API DTO types
│   │   ├── utils/               # Date formatting (IST), validators, constants
│   │   └── routes/              # AppRouter, ProtectedRoute, AdminRoute, ActiveMemberRoute
│   ├── package.json
│   ├── vite.config.ts
│   ├── vercel.json                # SPA rewrite rules
│   └── .env.example
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/risingstar10x/
│   │   │   │   ├── auth/        # Signup, Login, OTP, Email verify, Password reset
│   │   │   │   ├── user/        # User entity, profile, account status
│   │   │   ├── membership/  # 30-day memberships, expiry scheduler, reactivation requests
│   │   │   ├── admin/       # Admin dashboard stats & orchestration endpoints
│   │   │   ├── content/     # Categories, static content items, media assets, placeholder config
│   │   │   ├── yoga/        # 7-day schedules, IST date eligibility, completion logs
│   │   │   ├── mastery/     # Courses, sessions, sequential unlock & completion
│   │   │   ├── progress/    # Aggregated user progress & recent activity
│   │   │   ├── notification/# In-app notifications
│   │   │   ├── audit/       # Immutable admin audit trail
│   │   │   ├── config/      # CORS, Clock/TimeZone (Asia/Kolkata), OpenAPI, Storage config
│   │   │   ├── security/    # Spring Security, JWT filter, BCrypt, Rate limiting, Membership guard
│   │   │   └── common/      # GlobalExceptionHandler, ApiResponse/ErrorResponse, Pagination DTOs
│   │   └── resources/
│   │       ├── application.properties
│   │       ├── application-dev.properties
│   │       ├── application-prod.properties
│   │       └── db/migration/    # Flyway SQL migrations (V1__, V2__, ...)
│   └── src/test/
│   ├── pom.xml
│   └── .env.example
│
├── docs/                        # Phase 1 architecture & specification documents
├── .gitignore
└── README.md
```

---

## 3. Deployment Architecture

```mermaid
flowchart LR
    Repo["GitHub: risingstar10x"] -->|"Root: frontend/"| Vercel["Vercel (React + Vite SPA)"]
    Repo -->|"Root: backend/"| Render["Render Web Service (Spring Boot JAR)"]

    Vercel -->|"HTTPS + VITE_API_BASE_URL"| Render
    Render -->|"JDBC SSL (DB_URL)"| SupaDB[("Supabase PostgreSQL")]
    Render -->|"HTTPS + Service Role Key"| SupaStore[("Supabase Storage")]
```

- **Vercel:** Builds `frontend/` (`npm run build`), serves static assets, rewrites all non-file routes to `/index.html` for React Router SPA navigation.
- **Render:** Builds `backend/` (`./mvnw clean package -DskipTests`), runs `java -jar target/*.jar`, binds to `${PORT:8080}`, connects to Supabase PostgreSQL via connection pooler/direct SSL.
- **Directory-Based Triggers:** Vercel ignores changes outside `frontend/`; Render ignores changes outside `backend/`.

---

## 4. Application Sitemap

```text
RisingStar10x
├── Public / Auth
│   ├── /login
│   ├── /signup
│   ├── /verify-otp
│   ├── /verify-email
│   ├── /forgot-password
│   └── /reset-password
│
├── User Application (Authenticated; Learning routes require ACTIVE membership)
│   ├── /dashboard               # Welcome, Membership Status, Today's Yoga, Progress, 9 Categories, Notifications
│   ├── /membership              # Current Status, Validity Dates, Membership History, Reactivation Request (accessible when EXPIRED)
│   ├── /profile                 # View/Edit Profile (accessible when EXPIRED)
│   ├── /notifications           # In-app notifications
│   ├── /categories/:slug        # Body Anatomy, Exercise, Wellness, Products, Blue Zone
│   ├── /categories/:slug/:id    # Content Detail (text, photos, supporting docs, video placeholder)
│   ├── /yoga                    # Today's Session, Yesterday's Pending Session (if eligible), Completion History
│   ├── /mastery                 # Overview of Life, Money, Health Mastery
│   └── /mastery/:courseSlug     # Ordered Sessions (Completed / Unlocked / Locked) & Session View
│
└── Admin Application (Authenticated + ROLE_ADMIN)
    ├── /admin                   # Platform Overview & Statistics
    ├── /admin/users             # User List (search, filter by status)
    ├── /admin/users/:id         # User Details, Membership History, Progress, Activate/Deactivate/Extend
    ├── /admin/reactivations     # Pending & Historical Reactivation Requests (Approve/Reject + Notes)
    ├── /admin/content           # Content Management across Static Categories
    ├── /admin/yoga              # 7-Weekday Yoga Schedule Management
    ├── /admin/mastery           # Courses & Ordered Sessions Management
    ├── /admin/notifications     # System/User Notification Management
    └── /admin/audit-logs        # Searchable Administrative Audit History
```

---

## 5. Temporary Image Placeholders & Future Video Integration

- **Data Model:** Content items, Yoga sessions, and Mastery sessions reference `thumbnail_asset_id` (or configurable placeholder URL/key) and `media_type` (`IMAGE_PLACEHOLDER` | `VIDEO`) with a nullable `video_asset_id`.
- **UI Behavior:** When `media_type == IMAGE_PLACEHOLDER`, the frontend renders the thumbnail photograph inside a responsive 16:9 container with a subtle play icon and a `"Video coming soon"` badge.
- **Completion Integrity:** No auto-completion on page load or image view. Explicit `POST` completion endpoints validate eligibility on the backend.
- **Future Video Upgrade:** When real videos are provided in a future phase, admins upload MP4/HLS assets to a **private** Supabase Storage bucket, set `media_type = VIDEO`, and link `video_asset_id`. The backend issues short-lived signed URLs (`60–300s`) only to authenticated `ACTIVE` users who have unlocked the session.

---

## 6. Third-Party Integration Requirements

| Capability | Purpose | Required Environment Variables (Placeholders Only) |
| :--- | :--- | :--- |
| **Database** | Supabase PostgreSQL | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` |
| **Media Storage** | Supabase Storage (thumbnails, docs, future videos) | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET` |
| **SMS / OTP Provider** | Mobile number verification (e.g., Twilio, MSG91, AWS SNS) | `OTP_PROVIDER`, `OTP_API_KEY`, `OTP_SENDER_ID` (TBD) |
| **Email Provider** | Email verification, password reset, membership alerts (e.g., Resend, SendGrid, SMTP) | `MAIL_HOST` / `EMAIL_PROVIDER_API_KEY`, `MAIL_FROM` (TBD) |
| **Auth Signing** | JWT signing | `JWT_SECRET`, `JWT_EXPIRATION_MS` |
