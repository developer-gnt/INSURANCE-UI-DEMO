# Testing & Verification Plan

This document outlines the functional, RBAC, data-integrity, and responsive verification checklist for the **Insurance Advisor CRM & Business Management System** prototype.

---

## 1. Build & Static Type Verification
- Run `npm run lint` (`tsc --noEmit`) — verify zero TypeScript compilation or import errors.
- Run `npm run build` (`vite build`) — verify clean production bundle generation with no unresolved routes or asset references.

---

## 2. Authentication & Session Tests
1. **Unauthenticated Guard:** Opening `/admin/dashboard`, `/staff/dashboard`, or `/client/dashboard` without a session redirects to `/login`.
2. **Role Logins:**
   - `admin@insadv.in` / `112233` -> routes to `/admin/dashboard`.
   - `staff@insadv.in` / `112233` -> routes to `/staff/dashboard`.
   - `client@insadv.in` / `112233` -> routes to `/client/dashboard`.
3. **Invalid Credentials:** Entering an invalid password displays a clear inline validation error without crashing.
4. **Forgot & Reset Password Flow:** Submitting `/forgot-password` transitions cleanly to `/reset-password` and allows updating demo credentials.
5. **Session Persistence:** Refreshing the browser preserves the active logged-in user and any CRUD changes saved to `localStorage`.

---

## 3. RBAC & Data-Isolation Verification
1. **Admin Restrictions Check:** Confirm Admin can access all 18 Admin pages including Staff Management, Finance & Commissions, Reports & Analytics, and Settings & Audit Logs.
2. **Staff Scope Enforcement:**
   - Log in as `staff@insadv.in` (Priya Mehta).
   - Verify only assigned clients (`Rahul Sharma`, `Anita Desai`, `Mohammed Khan`, `Vikram Jain`, `Kavita Mehta`, `Neha Sharma`) appear in `/staff/clients` and global topbar search.
   - Navigate manually to `/staff/clients/client-6` (unassigned client) -> confirm `AccessDeniedPage` renders.
   - Navigate manually to `/admin/finance`, `/admin/staff`, `/admin/reports`, `/admin/settings` -> confirm `AccessDeniedPage` renders.
   - Confirm `Legal / Business` and `Financial / Bank` documents are hidden in `/staff/documents`.
   - Confirm delete buttons for clients/policies/documents are not available to Staff.
3. **Client Scope Enforcement:**
   - Log in as `client@insadv.in` (Rahul Sharma).
   - Verify only Rahul Sharma's 4 policies, 3 family members, own renewals, own claims, and `isClientVisible: true` documents appear.
   - Confirm PAN, Aadhaar, DOB, and KYC Status are read-only on `/client/profile`, while phone/address/language updates persist.
   - Navigate manually to `/admin/dashboard` or `/staff/clients` -> confirm `AccessDeniedPage` renders.

---

## 4. Core Business Workflow Tests
1. **Family Member Promotion:** Promote a dependent in Family Management -> confirm a new `CL-XXXX` client is created, linked to the same `familyGroupId`, and an audit log entry is recorded.
2. **Renewal Completion & Period Preservation:** Complete an upcoming renewal in `/admin/renewals` -> open the corresponding policy in Policy Details and confirm the previous policy period was archived into `periodHistory`, dates/premium updated, and `reminderStage` changed to `Stopped — Renewed`.
3. **Renewal Comparison CSV Import:**
   - Download the CSV template on `/admin/renewal-comparison`.
   - Upload the template or click **Run Sample Insurer Import**.
   - Verify discrepancy rows are generated with accurate outcomes (`Matched`, `Premium Difference`, `Policy Number Changed`, `Missing Current Record`, etc.) and can be marked `Reviewed & Resolved`.
4. **Claims Checklist & Client Submission:**
   - Raise a claim as Client from `/client/dashboard` -> Quick Action **Raise a Claim**.
   - Log in as Admin -> confirm the new claim appears in `/admin/claims` and triggers a notification.
   - Toggle claim checklist items and advance claim status.
5. **Document Upload & Request Fulfillment:**
   - As Client, upload a file (under 2 MB) to fulfill a `Requested` document -> confirm status transitions to `Pending Verification` and version increments.
   - Test selecting a file larger than 2 MB -> confirm validation blocks the upload with a clear error message.
6. **CSV Exports & Demo Reset:**
   - Export CSV from Clients, Policies, Finance, and Reports & Analytics -> confirm valid downloadable `.csv` files.
   - Trigger **Reset Demo Data** in Admin Settings -> confirm original seeded dataset is restored.

---

## 5. Responsive & Visual Checks
- Verify desktop (`1440px`), tablet (`768px`), and mobile (`390px`) layouts:
  - Sidebar collapses smoothly on desktop and switches to a mobile slide-over drawer below `lg`.
  - Data tables scroll cleanly horizontally without page overflow.
  - Charts resize cleanly inside `ResponsiveContainer` without clipping labels.
