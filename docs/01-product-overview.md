# 01 – Product Overview: RisingStar10x

## 1. Executive Summary

**RisingStar10x** is a membership-based wellness, fitness, and personal development web platform designed for registered preferred customers (`USER`) and platform administrators (`ADMIN`). The platform delivers structured educational content, daily Yoga sessions, and sequential Mastery courses within a controlled **30-day membership** model.

The system is architected as a **modular monolithic Spring Boot backend** paired with a **React + TypeScript + Vite + Tailwind CSS frontend** in a single GitHub repository (`risingstar10x`), backed by **Supabase PostgreSQL** and **Supabase Storage**, and deployed independently to **Vercel** (frontend) and **Render** (backend).

---

## 2. Core Objectives

1. **Premium Wellness Learning Experience:** Provide a clean, responsive, modern SaaS dashboard across desktop, tablet, and mobile devices.
2. **Structured Content Discovery:** Organize educational resources across nine distinct wellness and personal development categories.
3. **Daily Yoga Accountability:** Enforce a 7-day repeating weekly Yoga schedule with a strict calendar-date-based previous-day grace rule (`Asia/Kolkata` timezone).
4. **Sequential Mastery Progression:** Deliver three structured Mastery courses (Life, Money, Health) with backend-enforced sequential session unlocking.
5. **Controlled 30-Day Membership Lifecycle:** Enforce a maximum 30-day validity per activation period, automatic expiry processing, and an admin-approved reactivation workflow.
6. **History & Progress Preservation:** Retain all membership periods, Yoga completion logs, and Mastery progress permanently—even after membership expiry.
7. **Full Administrative Control:** Equip administrators with user management, membership/reactivation approval, content/schedule/course management, progress monitoring, notifications, and audit logging.
8. **Future-Ready Media Architecture:** Use relevant, high-quality placeholder photographs initially while keeping the data model and storage architecture ready for future video uploads via Supabase Storage.

---

## 3. Target Roles

| Role | Description | Key Capabilities |
| :--- | :--- | :--- |
| **USER** (Preferred Customer) | Registered and verified platform member | Register, verify email/OTP, log in, view profile & membership status, request reactivation when expired, browse 9 categories (when active), complete eligible Yoga sessions, progress through unlocked Mastery sessions, view history & notifications. |
| **ADMIN** (Platform Administrator) | Platform operator and content/membership manager | View platform analytics, search/filter/manage users, activate/deactivate accounts, approve/reject reactivation requests, manage content across all 9 categories, configure 7-day Yoga schedule, manage Mastery courses & sessions, monitor user progress, manage notifications, inspect audit logs. |

---

## 4. Nine Learning & Content Categories

| # | Category | Module Type | Access & Progression Model |
| :--- | :--- | :--- | :--- |
| 1 | **Body Anatomy** | Static Educational Content | Read-only for active users; admin-managed items |
| 2 | **Yoga** | Daily Scheduled Activity | 7 weekday assignments; today + uncompleted yesterday (`Asia/Kolkata`); explicit completion |
| 3 | **Exercise** | Static Educational Content | Read-only for active users; admin-managed items |
| 4 | **Wellness** | Static Educational Content | Read-only for active users; admin-managed items |
| 5 | **Products** | Static Educational Content | Read-only for active users; admin-managed items |
| 6 | **Blue Zone** | Static Educational Content | Read-only for active users; admin-managed items |
| 7 | **Life Mastery** | Sequential Mastery Course | Ordered sessions; Session 1 unlocked; completing $N$ unlocks $N+1$ |
| 8 | **Money Mastery** | Sequential Mastery Course | Ordered sessions; Session 1 unlocked; completing $N$ unlocks $N+1$ |
| 9 | **Health Mastery** | Sequential Mastery Course | Ordered sessions; Session 1 unlocked; completing $N$ unlocks $N+1$ |

---

## 5. Temporary Media Strategy (Photographs vs. Future Videos)

Actual video assets are not yet available. During initial phases:
- **Visual Placeholders:** Relevant, licensed/royalty-free photographs represent each category, content item, Yoga session, and Mastery session.
- **Video-Player Placeholder UI:** Where a video player will eventually live, the UI displays the relevant photograph, a subtle play icon overlay, and a clear `"Video coming soon"` label. No fake or invented video URLs are embedded.
- **Explicit Completion Rule:** Viewing a placeholder photograph never automatically marks a Yoga or Mastery session as completed; completion requires an explicit user action validated by the backend.
- **Future Video Compatibility:** Every content/session record includes `media_type` (`IMAGE_PLACEHOLDER` or `VIDEO`) and a nullable `video_asset_id` / storage reference so real videos can be uploaded to private Supabase Storage buckets later without schema redesign.

---

## 6. Confirmed Technology & Hosting Decisions

- **Repository:** Single GitHub repository (`risingstar10x`) with `/frontend`, `/backend`, and `/docs`.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Axios, Lucide React → **Vercel** (root: `frontend`).
- **Backend:** Java, Spring Boot (Web, Security, Data JPA, Validation, Scheduling), Flyway, Maven, JWT → **Render** (root: `backend`).
- **Database & Storage:** **Supabase PostgreSQL** & **Supabase Storage** (accessed exclusively by the Spring Boot backend; never exposed directly to the frontend).
- **Business Timezone:** `Asia/Kolkata` (IST).
