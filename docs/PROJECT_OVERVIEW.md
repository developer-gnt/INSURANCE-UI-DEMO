# Project Overview — Insurance Advisor CRM & Business Management System

## 1. Executive Summary
The **Insurance Advisor CRM & Business Management System** is a multi-role web platform built for independent insurance advisory practices managing personal and family insurance portfolios across **Health, Life, Motor, and Other** lines of business.

Advisory offices commonly struggle with fragmented spreadsheets, missed policy renewals, manual cross-checking of insurer renewal lists, unorganized client KYC documents, and poor visibility into claims follow-ups and commissions. This system unifies client households, multi-member policies, renewal pipelines, insurer list comparisons, claims coordination, document vaults, task scheduling, and commission tracking in a single workspace.

---

## 2. Target Architecture (PERN Stack — Non-Negotiable)
The production architecture strictly follows the **PERN stack**:

- **P — PostgreSQL:** Sole relational database for all persistent business entities, normalized policy period histories, RBAC policies, and immutable audit logs.
- **E — Express.js:** Sole backend REST API framework implementing JWT authentication, server-side RBAC middleware, validation, and PostgreSQL queries.
- **R — React.js:** Single-page frontend built with React 19, TypeScript, Tailwind CSS, React Router, and Recharts.
- **N — Node.js:** Sole backend runtime environment.

### Prototype Persistence Strategy
Because a live PostgreSQL + Express backend is not yet connected in this frontend prototype phase:
- Structured JSON files in `src/data/` provide realistic Indian insurance advisory seed data (16 clients, 18 family members, 22 policies, 15 renewals, 10 comparison rows, 9 claims, 14 documents, 16 tasks, 10 communications, 14 commissions, 10 financial entries).
- `src/services/storageService.ts` persists interactive CRUD operations in browser `localStorage` (`insadv_crm_db_v1`).
- State management in `src/context/CRMContext.tsx` cleanly separates UI components from storage calls so `storageService` can be replaced by Express API clients backed by PostgreSQL without redesigning screens or business workflows.

---

## 3. Application Scope (43 Logical Pages)

- **Admin Workspace (18 Pages):** Dashboard, Clients, Client Details, Family Management, Policies, Policy Details, Renewals, Renewal Comparison, Claims, Insurers, Products, Documents, Staff Management, Tasks & Calendar, Communications, Finance & Commissions, Reports & Analytics, Settings & Audit Logs.
- **Staff Workspace (14 Pages):** Dashboard, My Clients, Client Details, Family Management, Policies, Policy Details, Renewals, Renewal Comparison, Claims, Documents, Tasks & Calendar, Communications, Notifications, My Activity.
- **Client Portal (6 Pages — Proposed Scope Extension):** Dashboard, My Profile, My Family, My Policies, My Renewals, My Claims & Documents.
- **Shared & Auth Pages (5 Pages):** Login, Forgot Password, Reset Password, Notifications, Profile & Account Settings (plus an Access Denied RBAC screen).

---

## 4. Key Differentiators Built into the Prototype
1. **Strict Multi-Layer RBAC:** Enforced across navigation menus, route guards (`ProtectedRoute`), data selectors (`visibleClients`, `visiblePolicies`, etc.), and every CRUD mutation inside `CRMContext`.
2. **Policy Period Preservation:** Renewing a policy automatically archives the prior term into `periodHistory` and stops active renewal reminders.
3. **Real CSV Renewal Comparison:** Users can upload custom insurer renewal CSV files (or use the downloadable template / sample import) and reconcile discrepancies against active CRM policies.
4. **Honest Prototype Boundaries:** Simulated WhatsApp/Email actions, local browser demo file uploads (2 MB limit), internal finance tracking disclaimers, and Client Portal approval notices are transparently communicated across the UI and documentation.
