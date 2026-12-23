# 02 – Functional Requirements: RisingStar10x

This document specifies the functional requirements derived from the RisingStar10x product specification. Requirements are grouped by domain and assigned unique identifiers for traceability across architecture, API design, and testing.

---

## FR-1: Authentication & Account Lifecycle

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-1.1 | Users must be able to register with Full Name, Mobile Number, Email Address, Password, Confirm Password, and Terms & Conditions acceptance. | Must |
| FR-1.2 | The backend must reject duplicate mobile numbers and duplicate email addresses with clear validation errors. | Must |
| FR-1.3 | Passwords must meet minimum strength requirements and be hashed with **BCrypt** before storage. | Must |
| FR-1.4 | Registration must require both **mobile OTP verification** and **email verification** before an account can transition out of `PENDING_VERIFICATION`. | Must |
| FR-1.5 | Users must be able to log in using either **email + password** or **mobile number + password**, receiving a signed JWT upon success. | Must |
| FR-1.6 | Users must be able to initiate **Forgot Password** and complete **Reset Password** securely via time-limited, single-use tokens/OTPs. | Must |
| FR-1.7 | Users must be able to log out cleanly (client-side token removal and optional server-side token revocation/blacklisting if refresh tokens are used). | Must |
| FR-1.8 | Authentication validity and membership validity must be decoupled: an `EXPIRED` user can still log in to view account status and submit a reactivation request. | Must |
| FR-1.9 | A `DEACTIVATED` or `REJECTED` account must be blocked from accessing protected learning content and administrative APIs (exact login behavior for deactivated accounts to be confirmed in unresolved decisions). | Must |

---

## FR-2: Membership & 30-Day Validity Management

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-2.1 | Every membership activation period must have a **maximum duration of 30 days** from its start timestamp, calculated in `Asia/Kolkata`. | Must |
| FR-2.2 | Membership `start_at` and `expires_at` timestamps must be stored per period; renewals/reactivations must create a **new** membership record rather than overwriting previous periods. | Must |
| FR-2.3 | The backend must be the sole authority on whether a user's membership is `ACTIVE` or `EXPIRED`. | Must |
| FR-2.4 | A scheduled Spring Boot background job (`@Scheduled`) must periodically check for memberships whose `expires_at` has passed and transition them to `EXPIRED`. | Must |
| FR-2.5 | Expired users must be denied access to all protected learning endpoints (Static Content, Yoga, Mastery) with `403 Forbidden` and a clear membership-expired error code. | Must |
| FR-2.6 | Expired users may submit a **reactivation request** (`REACTIVATION_PENDING`), which does **not** extend access until an `ADMIN` explicitly approves it. | Must |
| FR-2.7 | Admin approval of a reactivation request must create a new membership period (≤ 30 days), restore `ACTIVE` status, and preserve all prior membership and learning history. | Must |
| FR-2.8 | Admin rejection of a reactivation request must record the decision, optional admin notes, and transition/keep the user's status appropriately. | Must |
| FR-2.9 | Admins can manually activate, extend (within the 30-day cap per period), or deactivate user accounts; every change must be audit-logged. | Must |

---

## FR-3: User Dashboard & Navigation

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-3.1 | Upon login, `ACTIVE` users land on the main Dashboard displaying: welcome message with user's name, membership status, remaining days, expiry date, today's activities, overall learning progress, recently completed sessions, quick links to all 9 categories, and notifications. | Must |
| FR-3.2 | Expired users logging in are directed to an account/membership status view showing expiry details and the Reactivation Request form. | Must |
| FR-3.3 | All 9 categories must be displayed with consistent card dimensions, relevant placeholder photographs, short descriptions, and navigation links. | Must |
| FR-3.4 | Users can view and update permitted profile fields (e.g., full name) and view their complete membership history. | Must |

---

## FR-4: Static Content Modules (5 Categories)

Applies to: **Body Anatomy**, **Exercise**, **Products**, **Blue Zone**, **Wellness**.

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-4.1 | Active users can browse published content items within each of the 5 static categories. | Must |
| FR-4.2 | Content detail pages display title, short/detailed description, educational text, thumbnail/supporting photographs, supporting documents/links, and a `"Video coming soon"` placeholder when `media_type = IMAGE_PLACEHOLDER`. | Must |
| FR-4.3 | Regular users have strictly read-only access to static content. | Must |
| FR-4.4 | Admins can create, edit, publish/unpublish, reorder, and archive/delete static content items, as well as upload thumbnails/supporting media and set future video references. | Must |

---

## FR-5: Yoga Module (Daily Activity)

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-5.1 | Admins can configure and update 7 fixed weekday Yoga assignments (Monday through Sunday) that repeat weekly. | Must |
| FR-5.2 | Using `Asia/Kolkata` as the business timezone, the backend determines **today's** date and **yesterday's** date. | Must |
| FR-5.3 | Users can view today's assigned Yoga session, plus yesterday's assigned Yoga session **only if** yesterday's session was not completed. | Must |
| FR-5.4 | Users cannot view/complete sessions older than yesterday, nor can they complete future sessions. | Must |
| FR-5.5 | Users must explicitly click a completion action to mark an eligible Yoga session as completed; opening a placeholder image must never auto-complete a session. | Must |
| FR-5.6 | Completion must be logged against the actual calendar date (`session_date`) and assigned content, with a uniqueness constraint preventing duplicate completions for the same user and date. | Must |
| FR-5.7 | Users can view their Yoga completion history with clear status badges (`Available`, `Pending`, `Completed`, `Not available`). | Must |

---

## FR-6: Mastery Modules (Sequential Courses)

Applies to: **Life Mastery**, **Money Mastery**, **Health Mastery**.

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-6.1 | Each Mastery module consists of an ordered sequence of published sessions managed by Admins. | Must |
| FR-6.2 | For each user and course independently, **Session 1** (lowest `display_order` published session) is unlocked by default; all subsequent sessions are locked initially. | Must |
| FR-6.3 | Explicitly completing an unlocked session unlocks the next published session in that course. | Must |
| FR-6.4 | Direct API requests to view or complete a locked session must be rejected by the backend (`403 Forbidden`). | Must |
| FR-6.5 | Mastery completion progress is preserved permanently across membership expirations and reactivations. | Must |
| FR-6.6 | Admins can create/edit Mastery courses and add, edit, reorder, publish, and unpublish sessions. | Must |

---

## FR-7: Notifications & Audit Logging

| ID | Requirement | Priority |
| :--- | :--- | :--- |
| FR-7.1 | Users receive in-app notifications for key events (e.g., membership activated, expiring soon, expired, reactivation approved/rejected). | Must |
| FR-7.2 | Admins can view system notifications and send/manage relevant user notifications. | Should |
| FR-7.3 | All significant administrative actions (user status changes, membership activations/extensions, reactivation approvals/rejections, content/schedule/course mutations) must be recorded in `audit_logs` with actor ID, action type, target entity, target ID, details, and timestamp. | Must |
