# 05 – Database Design: RisingStar10x

**Database Engine:** Supabase PostgreSQL  
**Migration Tool:** Flyway (`backend/src/main/resources/db/migration/`)  
**Primary Keys:** UUID (`gen_random_uuid()` / Java `UUID`)  
**Timezone Convention:** All `TIMESTAMPTZ` stored in UTC; business date/expiry evaluations computed in `Asia/Kolkata`.

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned_to
    users ||--o{ verification_tokens : owns
    users ||--o{ password_reset_tokens : requests
    users ||--o{ memberships : holds
    users ||--o{ reactivation_requests : submits
    users ||--o{ yoga_logs : completes
    users ||--o{ mastery_progress : tracks
    users ||--o{ notifications : receives
    users ||--o{ audit_logs : performs

    categories ||--o{ content_items : contains
    media_assets ||--o{ content_items : thumbnail_or_video
    content_items ||--o{ yoga_schedules : assigned_to
    content_items ||--o{ yoga_logs : logged_for

    categories ||--o{ mastery_courses : groups
    mastery_courses ||--o{ mastery_sessions : contains
    mastery_sessions ||--o{ mastery_progress : completed_by
    media_assets ||--o{ mastery_courses : cover
    media_assets ||--o{ mastery_sessions : media

    users {
        uuid id PK
        varchar full_name
        varchar email UK
        varchar mobile_number UK
        varchar password_hash
        boolean email_verified
        boolean mobile_verified
        varchar account_status
        timestamptz created_at
        timestamptz updated_at
    }

    roles {
        uuid id PK
        varchar name UK
    }

    memberships {
        uuid id PK
        uuid user_id FK
        timestamptz start_at
        timestamptz expires_at
        varchar status
        uuid approved_by FK
        text notes
        timestamptz created_at
    }

    reactivation_requests {
        uuid id PK
        uuid user_id FK
        varchar status
        text user_note
        text admin_note
        uuid reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
    }

    categories {
        uuid id PK
        varchar slug UK
        varchar name
        text description
        varchar module_type
        uuid thumbnail_asset_id FK
        int display_order
        boolean is_active
    }

    content_items {
        uuid id PK
        uuid category_id FK
        varchar title
        text short_description
        text detailed_description
        text educational_text
        varchar media_type
        uuid thumbnail_asset_id FK
        uuid video_asset_id FK
        jsonb supporting_resources
        int display_order
        varchar publication_status
        timestamptz created_at
        timestamptz updated_at
    }

    media_assets {
        uuid id PK
        varchar file_name
        varchar storage_bucket
        varchar storage_path
        varchar media_type
        varchar mime_type
        bigint file_size
        boolean is_public
        timestamptz created_at
    }

    yoga_schedules {
        uuid id PK
        smallint weekday UK
        uuid content_item_id FK
        boolean is_active
        timestamptz updated_at
    }

    yoga_logs {
        uuid id PK
        uuid user_id FK
        date session_date
        uuid content_item_id FK
        varchar status
        timestamptz completed_at
    }

    mastery_courses {
        uuid id PK
        uuid category_id FK
        varchar slug UK
        varchar title
        text description
        uuid thumbnail_asset_id FK
        varchar publication_status
        int display_order
        timestamptz created_at
        timestamptz updated_at
    }

    mastery_sessions {
        uuid id PK
        uuid course_id FK
        int session_number
        varchar title
        text description
        text educational_text
        varchar media_type
        uuid thumbnail_asset_id FK
        uuid video_asset_id FK
        int display_order
        varchar publication_status
        timestamptz created_at
        timestamptz updated_at
    }

    mastery_progress {
        uuid id PK
        uuid user_id FK
        uuid course_id FK
        uuid session_id FK
        varchar status
        timestamptz completed_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        varchar title
        text message
        varchar type
        boolean is_read
        timestamptz created_at
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        varchar action
        varchar target_type
        uuid target_id
        jsonb details
        timestamptz created_at
    }
```

---

## 2. Account & Membership State Machine

```mermaid
stateDiagram-v2
    [*] --> PENDING_VERIFICATION: User Signs Up
    PENDING_VERIFICATION --> ACTIVE: Email + OTP Verified & Initial Activation (<=30d)
    ACTIVE --> EXPIRED: Scheduled Job / Expiry Timestamp Passed
    EXPIRED --> REACTIVATION_PENDING: User Submits Reactivation Request
    REACTIVATION_PENDING --> ACTIVE: Admin Approves (New <=30d Membership Period)
    REACTIVATION_PENDING --> REJECTED: Admin Rejects Request
    REJECTED --> REACTIVATION_PENDING: User Re-submits Request
    ACTIVE --> DEACTIVATED: Admin Deactivates Account
    EXPIRED --> DEACTIVATED: Admin Deactivates Account
    DEACTIVATED --> ACTIVE: Admin Reactivates (New <=30d Membership Period)
```

---

## 3. Key Constraints & Indexes

| Table | Constraints & Indexes | Purpose |
| :--- | :--- | :--- |
| `users` | `UNIQUE(email)`, `UNIQUE(mobile_number)`, `INDEX(account_status)` | Prevent duplicate accounts; fast admin status filtering |
| `memberships` | `CHECK (expires_at > start_at)`, `CHECK (expires_at <= start_at + INTERVAL '30 days')`, `INDEX(user_id, status, expires_at)` | Enforce max 30-day rule at DB level; fast expiry job queries |
| `reactivation_requests` | `INDEX(status, created_at)`, `INDEX(user_id)` | Prevent multiple simultaneous `PENDING` requests per user (partial unique index `WHERE status = 'PENDING'`) |
| `content_items` | `INDEX(category_id, publication_status, display_order)` | Fast ordered category retrieval |
| `yoga_schedules` | `UNIQUE(weekday)` (`CHECK weekday BETWEEN 1 AND 7`) | Exactly one schedule slot per ISO weekday (1=Mon..7=Sun) |
| `yoga_logs` | `UNIQUE(user_id, session_date)` | Prevent duplicate Yoga completions for the same calendar date |
| `mastery_sessions` | `UNIQUE(course_id, session_number)`, `INDEX(course_id, display_order)` | Deterministic session ordering per course |
| `mastery_progress` | `UNIQUE(user_id, session_id)`, `INDEX(user_id, course_id)` | Prevent duplicate session completions; fast course progress calculation |
| `audit_logs` | `INDEX(created_at DESC)`, `INDEX(actor_id)` | Fast chronological audit log pagination |

---

## 4. Incremental Flyway Migration Plan

Schema creation is introduced **incrementally** per phase—not all at once:
- **Phase 2:** `V1__init_auth_and_membership.sql` (`users`, `roles`, `user_roles`, `verification_tokens`, `password_reset_tokens`, `memberships`, `reactivation_requests`, `audit_logs`, `notifications`).
- **Phase 4:** `V2__init_categories_and_content.sql` (`media_assets`, `categories`, `content_items` + seed 9 categories).
- **Phase 5:** `V3__init_yoga.sql` (`yoga_schedules`, `yoga_logs`).
- **Phase 6:** `V4__init_mastery.sql` (`mastery_courses`, `mastery_sessions`, `mastery_progress`).
