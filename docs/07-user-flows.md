# 07 – User Flows: RisingStar10x

## 1. Registration, Verification & Initial Login

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React Frontend
    participant BE as Spring Boot API
    participant DB as PostgreSQL

    U->>FE: Submit Signup Form
    FE->>BE: POST /api/auth/signup
    BE->>DB: Check unique email & mobile; save PENDING_VERIFICATION
    BE-->>U: Dispatch Mobile OTP & Email Verification Link
    BE-->>FE: 201 Created

    U->>FE: Enter Mobile OTP
    FE->>BE: POST /api/auth/verify-otp
    BE->>DB: Mark mobile_verified = true

    U->>FE: Click Email Verification Link
    FE->>BE: POST /api/auth/verify-email
    BE->>DB: Mark email_verified = true; Activate initial membership (<=30d)
    BE-->>FE: 200 OK (ACTIVE)

    U->>FE: Login (Email or Mobile + Password)
    FE->>BE: POST /api/auth/login
    BE-->>FE: JWT + User Status
    FE->>U: Redirect to /dashboard
```

---

## 2. Membership Expiry & Reactivation Flow

1. Scheduled backend job detects `expires_at <= now()` (`Asia/Kolkata`) and marks membership + user status as `EXPIRED`.
2. User logs in → `POST /api/auth/login` succeeds, returning `accountStatus: "EXPIRED"`.
3. Frontend routes user to `/membership` (protected learning routes show an expiry banner and redirect to `/membership`).
4. User submits reactivation request (`POST /api/membership/reactivation`). Status becomes `REACTIVATION_PENDING`.
5. User continues to see pending status until an `ADMIN` approves the request.
6. Upon `ADMIN` approval, a **new** membership record (≤ 30 days) is created, status becomes `ACTIVE`, and all prior Yoga & Mastery progress remains intact.

---

## 3. Daily Yoga Flow (Asia/Kolkata Grace Rule)

```mermaid
flowchart TD
    A["User opens /yoga"] --> B["GET /api/yoga/today (Asia/Kolkata)"]
    B --> C{"Yesterday's session completed?"}
    C -- Yes --> D["Show Today's Session only"]
    C -- No --> E["Show Yesterday's (Pending) + Today's (Available)"]
    D & E --> F["User views placeholder photo / instructions"]
    F --> G["User clicks 'Mark as Completed'"]
    G --> H["POST /api/yoga/logs { sessionDate }"]
    H --> I{"Backend validates: ACTIVE + eligible date + not already logged"}
    I -- Valid --> J["Save yoga_logs; return 201"]
    I -- Invalid --> K["Return 400/403 error"]
```

---

## 4. Sequential Mastery Flow

1. User opens `/mastery/:courseSlug` → `GET /api/mastery/{courseId}`.
2. Backend computes status per published session:
   - Session 1: `COMPLETED` if in `mastery_progress`, else `UNLOCKED`.
   - Session $N$ ($N > 1$): `COMPLETED` if in `mastery_progress`; `UNLOCKED` if Session $N-1$ is `COMPLETED`; otherwise `LOCKED`.
3. User opens an `UNLOCKED` session, reads educational content / views placeholder photograph, and clicks **Complete Session**.
4. `POST /api/mastery/sessions/{sessionId}/complete` validates `ACTIVE` membership + `UNLOCKED` status, records completion in `mastery_progress`, and returns updated progress showing Session $N+1$ now `UNLOCKED`.
