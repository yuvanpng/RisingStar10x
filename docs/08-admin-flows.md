# 08 – Admin Flows: RisingStar10x

All administrative workflows require `ROLE_ADMIN` and automatically write an immutable entry to `audit_logs`.

---

## 1. Reactivation Request Approval / Rejection

```mermaid
sequenceDiagram
    actor A as Admin
    participant FE as Admin Dashboard
    participant BE as Spring Boot API
    participant DB as PostgreSQL

    A->>FE: Open /admin/reactivations
    FE->>BE: GET /api/admin/reactivations?status=PENDING
    BE-->>FE: List of pending requests with user & history summary

    A->>FE: Click Approve (optional duration <= 30d, adminNote)
    FE->>BE: PATCH /api/admin/reactivations/{id}
    Note over BE,DB: @Transactional
    BE->>DB: Update request -> APPROVED
    BE->>DB: Insert NEW memberships row (start_at=now, expires_at<=+30d)
    BE->>DB: Update user account_status -> ACTIVE
    BE->>DB: Insert audit_logs & notifications
    BE-->>FE: 200 OK
```

---

## 2. User Management & Manual Membership Control

1. Admin opens `/admin/users` and searches by name, email, mobile, or filters by `account_status`.
2. Admin opens `/admin/users/{userId}` to inspect:
   - Profile & verification flags (`email_verified`, `mobile_verified`).
   - Full `memberships` history (preserving all prior 30-day periods).
   - Yoga completion logs and Mastery course progress.
3. Admin can:
   - **Activate / Deactivate** account (`PATCH /api/admin/users/{userId}/status`) with a mandatory reason.
   - **Grant / Renew Membership** (`POST /api/admin/users/{userId}/membership`) enforcing `durationDays <= 30`.

---

## 3. Content, Yoga Schedule & Mastery Management

- **Static Content (`/admin/content`):** Create/edit items in Body Anatomy, Exercise, Products, Blue Zone, Wellness; upload thumbnails/documents to Supabase Storage; toggle `PUBLISHED` / `DRAFT` / `ARCHIVED`; reorder `display_order`; attach future `video_asset_id`.
- **Yoga Schedule (`/admin/yoga`):** View Monday–Sunday slots, assign or replace the `content_item_id` for any weekday, and edit descriptions/thumbnails.
- **Mastery (`/admin/mastery`):** Create/edit Life, Money, and Health Mastery courses; add, edit, reorder, publish, or unpublish sessions.
- **Audit History (`/admin/audit-logs`):** Filterable, paginated log of every admin action (`actor`, `action`, `targetType`, `targetId`, `timestamp`, `details`).
