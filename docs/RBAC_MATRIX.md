# Role-Based Access Control (RBAC) Matrix

Access control in the **Insurance Advisor CRM** is enforced across four layers:
1. **Navigation Layer:** `ROLE_NAV_ITEMS` (`src/config/permissions.ts`) renders only routes permitted for the authenticated role.
2. **Route Guard Layer:** `ProtectedRoute` (`src/components/common/Guards.tsx`) blocks unauthenticated users (redirect to `/login`) and cross-role URL manipulation (renders `AccessDeniedPage`).
3. **Data Selector Layer:** `CRMContext` exposes strictly scoped arrays (`visibleClients`, `visiblePolicies`, `visibleRenewals`, `visibleClaims`, `visibleDocuments`, `visibleTasks`, `visibleCommunications`, `visibleActivities`) based on `user.role`, `user.staffId`, and `user.clientId`.
4. **Mutation Guard Layer:** Every CRUD function in `CRMContext` verifies `hasPermission(user.role, permission)` and record ownership (`canAccessClient`, `canAccessPolicy`) before modifying state.

---

## 1. Module-Level Access Matrix

| Module / Capability | Admin (`admin@insadv.in`) | Staff (`staff@insadv.in` — Priya Mehta) | Client (`client@insadv.in` — Rahul Sharma) |
| :--- | :--- | :--- | :--- |
| **Dashboard** | Full business KPIs, charts, all staff metrics | Assigned portfolio KPIs, tasks & renewals | Own policies, family, renewals & claims summary |
| **Clients & Client 360** | View All, Create, Edit, Delete | View Assigned Only, Create (auto-assigned), Edit Assigned; **No Delete** | Own Profile Only (read-only KYC; edit permitted contact fields only) |
| **Family Management** | View All, Add, Edit, Delete, Promote to Client | View & Manage Assigned Families, Promote to Client | View Own Family & Active Policy Coverage (Read-Only) |
| **Policies & History** | View All, Create, Edit, Delete, View Period History | View Assigned, Create, Edit Assigned; **No Delete** | View Own Policies, Period History & Summary Download |
| **Renewals** | View All, Update Follow-up, Complete Renewal | View Assigned, Update Follow-up, Complete Renewal | View Own Renewals & Request Advisor Callback |
| **Renewal Comparison** | Import CSV, Compare All, Assign Staff, Resolve | Import CSV, View & Resolve Assigned Comparisons | **No Access** |
| **Claims Management** | View All, Create, Update Status/Checklist, Assign | View Assigned, Create, Update Assigned Status/Checklist | View Own Claims, Checklist Progress & Raise Claim Request |
| **Insurers Master** | Full CRUD | Read-Only Reference | Restricted (Insurer name shown on own policies only) |
| **Products Master** | Full CRUD | Read-Only Reference | Restricted (Product name shown on own policies only) |
| **Documents & KYC** | All Documents including `Legal / Business` & `Financial / Bank`; Upload, Verify, Delete | Assigned Client/Policy Docs Only; **Hidden:** `Legal / Business` & `Financial / Bank`; **No Delete** | Own `isClientVisible: true` Documents Only; Upload Requested/Supporting Docs |
| **Staff Management** | Full CRUD, Activate/Deactivate, Bulk Reassign | **No Access** (`AccessDeniedPage`) | **No Access** (`AccessDeniedPage`) |
| **Tasks & Calendar** | View All Staff Tasks, Create, Edit, Delete | Own Assigned Tasks Only, Create, Edit, Complete | **No Access** (`AccessDeniedPage`) |
| **Communications** | View All, Log WhatsApp/Email (Sim) & Call Notes | Assigned Clients Only, Log Interactions | **No Access** (Internal advisor notes hidden) |
| **Finance & Commissions** | Full Commissions & Financial Ledger CRUD + Export | **No Access** (`AccessDeniedPage`) | **No Access** (`AccessDeniedPage`) |
| **Reports & Analytics** | All 8 MIS Reports + CSV Export | **No Access** (`AccessDeniedPage`) | **No Access** (`AccessDeniedPage`) |
| **Settings & Audit Logs** | Business Profile, Reminders, RBAC Matrix, Full Audit Logs, Reset Demo Data | Personal Activity (`/staff/activity`) & Account Settings Only | Own Account Settings (`/profile-settings`) Only |

---

## 2. Direct URL Protection Scenarios
- If a **Staff** user navigates manually to `/admin/finance`, `/admin/staff`, `/admin/reports`, `/admin/settings`, or `/client/dashboard`, `ProtectedRoute` intercepts and displays `AccessDeniedPage`.
- If a **Staff** user navigates directly to `/staff/clients/client-6` (an unassigned client belonging to another advisor), `ClientDetailsPage` checks `canAccessClient('client-6')` and blocks access with `AccessDeniedPage`.
- If a **Client** user attempts to access `/admin/*` or `/staff/*`, `ProtectedRoute` displays `AccessDeniedPage` with a quick return link to `/client/dashboard`.

---

## 3. Production PERN Migration Note
In the production **Express.js + PostgreSQL** backend, these exact permissions will be enforced server-side via JWT verification middleware (`requireAuth`), role/permission guards (`requirePermission`), and PostgreSQL `WHERE assigned_staff_id = $1` / `WHERE client_id = $1` query scoping so authorization never depends solely on client-side code.
