# 06 – REST API Specification: RisingStar10x

**Base URL:** `/api`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <JWT>` (except public `/api/auth/*` and `/api/health`).

---

## 1. Standard Response & Error Format

### Success Wrapper / Payloads
- Single resources return the DTO directly (`200 OK` / `201 Created`).
- Paginated lists use a standard `PageResponse<T>` DTO:
```json
{
  "content": [],
  "page": 0,
  "size": 20,
  "totalElements": 100,
  "totalPages": 5
}
```

### Centralized Error Response (`@RestControllerAdvice`)
```json
{
  "timestamp": "2026-12-17T20:19:16+05:30",
  "status": 403,
  "error": "MEMBERSHIP_EXPIRED",
  "message": "Your membership has expired. Please submit a reactivation request.",
  "path": "/api/yoga/today",
  "fieldErrors": {}
}
```

Common HTTP status codes: `200`, `201`, `204`, `400` (Validation), `401` (Unauthenticated), `403` (Forbidden / Expired Membership / Locked Session), `404` (Not Found), `409` (Conflict / Duplicate), `429` (Rate Limited).

---

## 2. Authentication Endpoints (`/api/auth`)

| Method | Endpoint | Access | Request / Notes | Response |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | `{ fullName, mobileNumber, email, password, confirmPassword, acceptTerms }` | `201` `{ userId, accountStatus: "PENDING_VERIFICATION" }` |
| `POST` | `/api/auth/verify-otp` | Public | `{ mobileNumber, otp }` | `200` `{ mobileVerified: true, accountStatus }` |
| `POST` | `/api/auth/verify-email` | Public | `{ token }` | `200` `{ emailVerified: true, accountStatus }` |
| `POST` | `/api/auth/login` | Public | `{ identifier (email or mobile), password }` | `200` `{ accessToken, tokenType: "Bearer", expiresIn, user: { id, fullName, roles, accountStatus } }` |
| `POST` | `/api/auth/forgot-password` | Public | `{ identifier (email or mobile) }` | `200` `{ message }` (generic to prevent enumeration) |
| `POST` | `/api/auth/reset-password` | Public | `{ token, newPassword, confirmPassword }` | `200` `{ message }` |
| `POST` | `/api/auth/logout` | Authenticated | Revokes/acknowledges logout | `204 No Content` |

---

## 3. User & Membership Endpoints (`/api/users`, `/api/membership`)

Accessible to authenticated `USER` (even when `EXPIRED`, so they can check status and request reactivation).

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/me` | Authenticated | Current user profile, roles, and account status |
| `PUT` | `/api/users/me/profile` | Authenticated | Update allowed profile fields (`fullName`) |
| `GET` | `/api/users/me/dashboard` | Active Member | Aggregated dashboard: membership summary, today's Yoga, Mastery progress, recent activity, 9 categories |
| `GET` | `/api/membership/me` | Authenticated | Current/latest membership (`status`, `startAt`, `expiresAt`, `daysRemaining`) |
| `GET` | `/api/membership/history` | Authenticated | Paginated list of all historical membership periods |
| `POST` | `/api/membership/reactivation` | Expired User | Submit reactivation request `{ userNote? }` → `201` |
| `GET` | `/api/membership/reactivation/status` | Authenticated | Latest reactivation request status & admin notes |
| `GET` | `/api/notifications` | Authenticated | Paginated user notifications |
| `PATCH` | `/api/notifications/{id}/read` | Authenticated | Mark notification as read |

---

## 4. Categories & Static Content Endpoints (`/api/categories`, `/api/content`)

Requires `ACTIVE` membership (or `ROLE_ADMIN`).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/categories` | List all 9 active categories with metadata & thumbnail URLs |
| `GET` | `/api/categories/{categoryId}/content` | Paginated published content items for a category |
| `GET` | `/api/content/{contentId}` | Full content detail (`educationalText`, `mediaType`, `thumbnailUrl`, `videoUrl` if `VIDEO`, `supportingResources`) |

---

## 5. Yoga Endpoints (`/api/yoga`)

Requires `ACTIVE` membership. All dates evaluated in `Asia/Kolkata`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/yoga/today` | Returns today's session (`AVAILABLE` / `COMPLETED`) and yesterday's session (`PENDING` if uncompleted, omitted if completed) |
| `POST` | `/api/yoga/logs` | Explicit completion: `{ sessionDate }` (`YYYY-MM-DD`). Validates date is today or uncompleted yesterday |
| `GET` | `/api/yoga/logs` | Paginated Yoga completion history (`sessionDate`, `weekday`, `title`, `completedAt`) |

---

## 6. Mastery Endpoints (`/api/mastery`)

Requires `ACTIVE` membership.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/mastery` | List all 3 Mastery courses with user's completion percentage |
| `GET` | `/api/mastery/{courseId}` | Course details + ordered session list with computed status (`COMPLETED`, `UNLOCKED`, `LOCKED`) |
| `GET` | `/api/mastery/{courseId}/sessions/{sessionId}` | Session detail (`403 SESSION_LOCKED` if user hasn't completed prior session) |
| `POST` | `/api/mastery/sessions/{sessionId}/complete` | Explicitly complete an `UNLOCKED` session; unlocks next session |
| `GET` | `/api/mastery/{courseId}/progress` | Detailed progress summary for a course |

---

## 7. Admin Endpoints (`/api/admin`)

Strictly requires `ROLE_ADMIN`. Every mutating endpoint records an `audit_logs` entry.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | Live platform statistics (users by status, pending reactivations, content/course counts, recent activity) |
| `GET` | `/api/admin/users` | Search & filter users (`?search=&status=&page=&size=`) |
| `GET` | `/api/admin/users/{userId}` | Full user profile, membership history, and learning progress |
| `PATCH` | `/api/admin/users/{userId}/status` | Activate or deactivate account `{ status, reason }` |
| `POST` | `/api/admin/users/{userId}/membership` | Grant/extend membership (enforces `durationDays <= 30`) |
| `GET` | `/api/admin/users/{userId}/progress` | Detailed Yoga logs & Mastery progress for a user |
| `GET` | `/api/admin/reactivations` | Paginated reactivation requests (`?status=PENDING&search=`) |
| `PATCH` | `/api/admin/reactivations/{requestId}` | Approve or reject `{ decision: "APPROVED" \| "REJECTED", adminNote, durationDays? }` |
| `POST` | `/api/admin/content` | Create content item |
| `PUT` | `/api/admin/content/{contentId}` | Update content item / reorder / publish / unpublish |
| `DELETE` | `/api/admin/content/{contentId}` | Archive/delete content item |
| `POST` | `/api/admin/media/upload` | Upload thumbnail/document to Supabase Storage & create `media_assets` record |
| `GET` | `/api/admin/yoga/schedules` | View 7 weekday assignments |
| `PUT` | `/api/admin/yoga/schedules` | Update weekday-to-content assignments |
| `POST` | `/api/admin/mastery/courses` | Create Mastery course |
| `PUT` | `/api/admin/mastery/courses/{courseId}` | Update Mastery course |
| `POST` | `/api/admin/mastery/courses/{courseId}/sessions` | Add session to course |
| `PUT` | `/api/admin/mastery/sessions/{sessionId}` | Edit, reorder, publish/unpublish session |
| `POST` | `/api/admin/notifications` | Send notification to specific user or broadcast |
| `GET` | `/api/admin/audit-logs` | Paginated audit history (`?actorId=&action=&page=&size=`) |
