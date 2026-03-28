---
name: centralized-school-website
overview: Build a centralized, full-functionality school management website from scratch with public pages, multi-role portals, and a unified admin-controlled data model.
todos:
  - id: bootstrap-stack
    content: Initialize Next.js TypeScript app, Prisma/PostgreSQL, linting, env config
    status: completed
  - id: design-schema
    content: Implement centralized Prisma schema and seed data for school entities
    status: completed
  - id: auth-rbac
    content: Add authentication and RBAC middleware for admin/teacher/student/parent
    status: completed
  - id: build-public-pages
    content: Create public website pages and inquiry workflow
    status: completed
  - id: build-admin-panel
    content: Implement admin management modules and dashboards
    status: completed
  - id: build-teacher-student-parent
    content: Implement teacher, student, and parent portals with core workflows
    status: completed
  - id: notifications
    content: Add in-app/email notifications for key events
    status: completed
  - id: quality-deploy
    content: Add tests, security hardening, and deployment setup/docs
    status: completed
  - id: todo-1774676100409-b7mh9eikm
    content: "Add a chat bot AI in  the student Portal  Homework "
    status: pending
isProject: false
---

# Centralized School Website Implementation Plan

## Scope and Assumptions

- Build from scratch in this empty workspace.
- Default stack: `Next.js (App Router) + TypeScript + PostgreSQL + Prisma + NextAuth`.
- Centralized model: one backend/database serving all roles (`admin`, `teacher`, `student`, `parent`) with strict role-based access.
- V1 includes: public site, admin panel, student/teacher/parent portals, attendance, assignments, grades, notices, basic fee tracking, and notifications.

## Target Architecture

```mermaid
flowchart LR
  visitor[Visitor] --> webApp[NextJsWebApp]
  student[StudentUser] --> webApp
  teacher[TeacherUser] --> webApp
  parent[ParentUser] --> webApp
  admin[AdminUser] --> webApp

  webApp --> authLayer[AuthAndRBAC]
  authLayer --> serviceLayer[DomainServices]
  serviceLayer --> postgresDB[(PostgreSQL)]
  serviceLayer --> notificationSvc[EmailSMSProvider]
  serviceLayer --> fileStorage[ObjectStorage]

  subgraph portals [CentralizedPortals]
    publicSite[PublicSite]
    adminPanel[AdminPanel]
    teacherPortal[TeacherPortal]
    studentPortal[StudentPortal]
    parentPortal[ParentPortal]
  end

  webApp --> publicSite
  webApp --> adminPanel
  webApp --> teacherPortal
  webApp --> studentPortal
  webApp --> parentPortal
```



## Implementation Phases

### 1) Project Foundation

- Initialize monolithic web app with clear module boundaries.
- Set up TypeScript, linting, formatting, environment config, and CI checks.
- Add base UI system, layout shell, responsive navigation, and theme.

### 2) Data Model (Centralized Core)

- Define entities: School, User, Role, StudentProfile, TeacherProfile, ParentProfile, Class, Section, Subject, Enrollment.
- Add academic records: Attendance, Assignment, Submission, Exam, Grade.
- Add operations: FeeInvoice, Payment, Announcement, Message, Notification, AuditLog.
- Add seeded demo data for all roles and sample classes.

### 3) Authentication and Authorization

- Implement secure login and session management.
- Add RBAC middleware and route guards for portal segregation.
- Enforce row-level ownership checks in service layer (e.g., parent can only view linked child).

### 4) Public Website

- Build pages: Home, About, Academics, Admissions, Contact, News/Announcements.
- Add CMS-like content tables so admin can edit key sections from dashboard.
- Add inquiry/contact form with persistence and admin view.

### 5) Admin Panel

- User and role management (create/update/deactivate).
- Class/section/subject/session management.
- Create announcements, manage inquiries, monitor dashboards.
- Fee setup and report views.

### 6) Teacher Portal

- Mark attendance by class and date.
- Create assignments and view submissions.
- Enter grades/exam marks.
- Publish class announcements.

### 7) Student Portal

- Dashboard with timetable, attendance summary, assignments, grades, notices.
- Submit assignments and track status.
- View fee dues/payment status.

### 8) Parent Portal

- Link to child profiles.
- View attendance, grades, announcements, fee information.
- Receive communication/notifications.

### 9) Notifications and Communication

- In-app notifications for new assignments, grades, notices, and fee updates.
- Email integration for key events (extensible to SMS provider).

### 10) Testing, Security, and Deployment

- Add unit tests (services), integration tests (API/actions), and E2E critical flows.
- Add input validation, rate limiting, CSRF-safe form handling, audit logs.
- Containerize app and provide cloud deployment configuration.

## Deliverables

- Production-ready centralized school platform in one codebase.
- Role-specific dashboards with shared canonical school data.
- Seeded demo accounts and test data.
- Deployment and operations documentation.

## Acceptance Criteria

- All roles can authenticate and only access authorized data.
- Admin can manage academic structure, users, and announcements centrally.
- Teachers can manage attendance/assignments/grades.
- Students and parents can view real-time academic and fee data.
- Public website content and inquiries are manageable from admin side.

