# Features Catalog

This catalog summarizes every implemented feature across the **Admin**, **Staff**, **Client**, and **Shared** workspaces of the Insurance Advisor CRM prototype.

---

## 1. Role-Based Dashboards
- **Admin Dashboard (`/admin/dashboard`):**
  - 4 primary pastel KPI cards (Total Clients, Total Policies, Upcoming Renewals, Active Staff) and 4 secondary operational cards (Total Premium Volume, Pending Claims, Overdue Renewals, Pending Tasks).
  - Interactive **Premium Overview** trend area chart with Monthly / Quarterly / Yearly toggles.
  - **Policy Distribution** donut chart (Health, Life, Motor, Other).
  - **Staff Performance** horizontal progress comparison bar list.
  - **Upcoming Renewals** priority table, **Recent Activity** feed, **Quick Actions**, and CSV executive report export.
- **Staff Dashboard (`/staff/dashboard`):**
  - Personalized greeting banner (`Hello, Priya Mehta`) and Quick Actions.
  - Scoped KPI cards (My Clients, Policies Managed, Renewals Next 30 Days, Open Claims).
  - **My Business Overview** trend chart, **Policy Distribution** donut chart, **Task Summary** card (Total, Completed, Pending, Overdue), assigned Upcoming Renewals table, and Recent Activity.
- **Client Dashboard (`/client/dashboard`):**
  - Personalized greeting (`Hello, Rahul Sharma`) and Quick Actions (`View Policies`, `Raise a Claim`, `Upload Document`).
  - Summary KPI cards (My Policies, Family Members, Next Renewal date, My Claims).
  - **My Policy Overview** donut chart, **Policy Timeline** coverage progress bars, Upcoming Renewals table, and Recent Activity.

---

## 2. Client & Family CRM
- **Clients Directory:** Search by name/code/phone/email, filter by KYC status, client status, and assigned staff; create/edit clients; Admin-only delete with confirmation dialog; CSV export.
- **Client 360 Details:** Unified profile with tabs for Overview, Family Members, Policies, Renewals, Claims, Documents, Communications, and Tasks; strict RBAC check blocking Staff from viewing unassigned clients.
- **Family Management:** Household grouping, add/edit/remove family members, policy coverage mapping, and one-click **Promote to Primary Client** that preserves household linkage and coverage history.

---

## 3. Policies, Renewals & Comparison
- **Policies Directory & Policy Details:** Full policy lifecycle management, covered members list, add-ons, endorsements, sum insured & GST breakdown, linked documents, and historical `periodHistory` timeline.
- **Renewals Pipeline:** Filter by status (`Upcoming`, `In Progress`, `Overdue`, `Completed`, `Lapsed`) and urgency window; update follow-up notes; complete renewals with automatic archiving of prior periods and reminder stoppage; log simulated reminders.
- **Renewal Comparison Tool:**
  - Upload real CSV files exported from insurer portals (parsed client-side via `parseRenewalCSV`).
  - Download pre-formatted CSV template or trigger a sample insurer import batch.
  - Automatic discrepancy classification across 8 outcomes (`Matched`, `Premium Difference`, `Policy Number Changed`, `Missing Current Record`, `Client Details Changed`, `Possible Duplicate`, `Refund / Lapsed`, `Incomplete Data`).
  - Assign follow-ups and mark discrepancies `Reviewed & Resolved` with notes.

---

## 4. Claims Coordination & Document Vault
- **Claims Management:** Log Cashless or Reimbursement claims, track insurer status milestones, toggle interactive document checklist items, record approved/settled figures and rejection reasons, and review follow-up notes.
- **Insurers & Products (Admin CRUD / Staff Reference):** Manage insurance partners (portal status, RM contacts, renewal workflow notes) and policy products (benefits, exclusions, co-pay, commission rates).
- **Documents & KYC Vault:** Upload files to local browser demo storage (max 2 MB, image preview supported), categorize documents, mark verified/pending/requested, toggle client visibility, and enforce Admin-only visibility on `Legal / Business` and `Financial / Bank` files.

---

## 5. Business Operations & Governance
- **Staff Management (Admin Only):** Add/edit staff profiles, toggle active/inactive status, monitor workload metrics, and bulk-reassign clients, policies, renewals, or claims between team members.
- **Tasks & Calendar:** Switch between filterable Task List and interactive Monthly Calendar view; create/edit/complete/delete tasks linked to clients and policies.
- **Communications Log:** Bilingual (`English` / `Hindi`) templates and logging for WhatsApp (Simulated), Email (Simulated), and Call Notes.
- **Finance & Commissions (Admin Only):** Track expected vs received commissions by insurer/policy, manage Income/Expense/Refund/Outstanding ledger entries, mark entries reconciled, and export CSVs.
- **Reports & Analytics (Admin Only):** 8 interactive report views (Clients, Policies, Renewals, Claims, Commissions, Finance, Staff Performance, Insurer Performance) with Recharts charts and CSV downloads.
- **Settings & Audit Logs (Admin Only):** Practice profile, configurable renewal reminder checkpoints (`60/30/15/7/3` days), RBAC matrix overview, searchable/exportable audit trail, and confirmed **Reset Demo Data**.

---

## 6. Global Utilities
- **Live Role-Scoped Global Search:** Topbar instant search across permitted clients, policies, renewals, and claims.
- **Notifications Center:** Role-targeted unread counter, topbar dropdown preview, and full `/notifications` page with mark-as-read actions.
- **Toast Feedback & Confirmation Dialogs:** Immediate visual confirmation on every mutation and destructive action guardrails.
