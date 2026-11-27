# Functional Requirements Document (FRD)

## 1. Document Purpose & Alignment
This Functional Requirements Document defines the functional behavior, workflows, business rules, and role-scoped capabilities implemented in the **Insurance Advisor CRM & Business Management System** interactive prototype, derived from the approved Business Requirements Document (BRD).

- **Target Production Architecture:** PERN Stack exclusively (**PostgreSQL**, **Express.js**, **React.js**, **Node.js**).
- **Current Deliverable:** Interactive React + TypeScript frontend prototype backed by structured JSON seed datasets and browser `localStorage` persistence behind a replaceable service layer (`src/services/storageService.ts`).

---

## 2. User Roles & Workspaces

| Role | Demo Account | Workspace | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@insadv.in` (`112233`) | Admin Workspace (18 pages) | Full oversight of clients, families, policies, renewals, claims, insurers, products, staff, tasks, communications, finance/commissions, reports, settings, and audit logs. |
| **Staff** | `staff@insadv.in` (`112233`) | Staff Workspace (14 pages) | Day-to-day execution strictly scoped to assigned clients, policies, renewals, renewal comparisons, claims, documents, tasks, communications, and personal activity. |
| **Client** | `client@insadv.in` (`112233`) | Client Portal (6 pages) | Self-service view of own profile (limited editable contact fields), family coverage, policies, renewals, claims, and document uploads. *Proposed scope extension requiring business approval before production.* |

---

## 3. Core Functional Modules & Business Rules

### 3.1 Authentication & Account Lifecycle
- **Login (`/login`):** Validates email and password against the seeded user accounts, persists active session in `localStorage` (`insadv_crm_session_v1`), and redirects to the role-specific dashboard. Includes quick-fill demo credential buttons.
- **Forgot Password (`/forgot-password`) & Reset Password (`/reset-password`):** Demonstrates password recovery flow with simulated email dispatch and local password update against prototype session storage.
- **Session Persistence & Profile (`/profile-settings`):** Authenticated users can update display name, phone, preferred language, and demo password.

### 3.2 Client & Family Relationship Management
- **Multi-Policy per Client:** A single client can hold multiple policies across Health, Life, Motor, and Other categories simultaneously (e.g., Rahul Sharma holds 4 active policies).
- **Multi-Member per Policy:** Policies track multiple covered members with explicit member roles (`Policyholder`, `Dependent`, `Insured`).
- **Dual Role Across Policies:** A person can appear as a dependent on one family policy and as the primary policyholder on another.
- **Family Member Promotion:** Advisors/Admins can promote a family member to a standalone Primary Client (`promoteFamilyMemberToClient`), creating a new Client Code while preserving their family group ID and earlier policy coverage history (demonstrated by Neha Sharma / `client-12`).
- **Client 360 View (`/admin/clients/:id`, `/staff/clients/:id`):** Consolidates overview, KYC metadata, family members, policies, renewals, claims, documents, communications, and tasks in a tabbed profile.

### 3.3 Policy & Historical Period Management
- **Policy Records:** Capture policy number, insurer, product, category, policyholder, covered members, start/expiry dates, base premium, GST, total premium, sum insured, payment frequency, add-ons, endorsements, and assigned staff.
- **Immutable Period History (`periodHistory`):** Completing a renewal archives the expiring policy term into `periodHistory` rather than overwriting historical premiums or dates.

### 3.4 Renewals & Insurer Renewal Comparison
- **Renewal Tracking:** Categorizes policies as `Upcoming`, `In Progress`, `Overdue`, `Completed`, or `Lapsed` with countdown indicators computed relative to `DEMO_TODAY` (`2026-11-23`).
- **Reminder Halt Rule:** When a renewal is completed via `completePolicyRenewal`, its status transitions to `Completed`, prior policy term is archived, and `reminderStage` is automatically set to `Stopped — Renewed`.
- **Renewal Comparison (`/admin/renewal-comparison`, `/staff/renewal-comparison`):**
  - Supports real client-side CSV file upload and parsing (`parseRenewalCSV`), downloadable CSV template, and a one-click sample insurer import demo.
  - Flags all 8 BRD comparison outcomes: `Matched`, `Premium Difference`, `Policy Number Changed`, `Missing Current Record`, `Client Details Changed`, `Possible Duplicate`, `Refund / Lapsed`, and `Incomplete Data`.
  - Supports review workflow (`Pending Review` -> `Follow-up Assigned` -> `Reviewed & Resolved`) with resolution notes.

### 3.5 Claims Coordination (Non-Adjudicating)
- Tracks both `Cashless` and `Reimbursement` claims across the full lifecycle (`New` -> `Documents Pending` -> `Documents Received` -> `Form Preparation` -> `Submitted` -> `Under Review` -> `Additional Documents Required` -> `Approved` / `Rejected` / `Settled`).
- Provides interactive document checklists per claim and advisor follow-up notes.
- **Boundary:** The CRM coordinates claims and tracks status updates from insurers; it does **not** perform insurer underwriting or claim adjudication.

### 3.6 Insurers, Products & Documents
- **Insurers & Products:** Admin manages insurer master data (including portal status notes such as `Operational`, `OTP Required`, `Manual Fallback`) and product catalogs (benefits, exclusions, co-pay, deductibles, new/renewal commission rates). Staff have read-only reference visibility.
- **Documents & KYC:** Categorized storage (`Aadhaar`, `PAN`, `Passport`, `Policy Copy`, `Renewal Notice`, `Claim Document`, `Financial / Bank`, `Requested KYC`, `Legal / Business`) with versioning, verification status, and client-visibility flags.
- **Role-Based Document Isolation:** `Legal / Business` and `Financial / Bank` documents are strictly hidden from Staff and Clients. Clients only see their own `isClientVisible: true` documents and can upload files to fulfill `Requested` items (stored locally in browser demo mode, 2 MB limit).

### 3.7 Business Operations (Staff, Tasks, Communications, Finance)
- **Staff Management (Admin Only):** Add/edit staff, toggle active status, view workload, and bulk-reassign clients, policies, renewals, or claims between staff members.
- **Tasks & Calendar:** List and monthly calendar views with priority, category, due dates, related client/policy links, and one-click completion.
- **Communications:** Logs `WhatsApp`, `Email`, and `Call Note` entries in English or Hindi. Outbound WhatsApp and Email triggers are explicitly labeled as **Simulated** in the prototype.
- **Finance & Commissions (Admin Only):** Tracks expected vs received insurer commissions alongside operational `Income`, `Expense`, `Refund`, and `Outstanding` entries with reconciliation toggles and CSV export. Clearly labeled as an internal tracking prototype, not statutory accounting.

### 3.8 Reports, Settings & Audit Trail (Admin Only)
- **Reports & Analytics:** 8 dedicated MIS report tabs with Recharts visualizations and real CSV exports.
- **Settings & Audit Logs:** Business profile settings, configurable reminder intervals (`60/30/15/7/3` days), RBAC matrix view, searchable/filterable audit trail (`db.activities`), and a confirmed **Reset Demo Data** utility.
