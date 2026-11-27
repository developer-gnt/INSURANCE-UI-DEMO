# API Documentation (Proposed Express.js + PostgreSQL Backend)

> **Status Notice:** The current application is an interactive **frontend prototype** backed by JSON seed files and `localStorage` via `src/services/storageService.ts`. The REST endpoints below define the **proposed Express.js + Node.js API contract** designed to replace `storageService` when connecting the production PostgreSQL database.

---

## 1. API Conventions
- **Base URL:** `/api/v1`
- **Authentication:** `Authorization: Bearer <JWT>` (HTTP-only refresh cookie recommended in production)
- **Content-Type:** `application/json` (and `multipart/form-data` for document uploads / CSV imports)
- **Authorization:** Every protected endpoint runs `requireAuth` + `requirePermission(...)` middleware and scopes SQL queries by `req.user.role`, `req.user.staffId`, or `req.user.clientId`.

---

## 2. Authentication & Profile Endpoints

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user email/password, return JWT + user profile |
| `POST` | `/api/v1/auth/logout` | Authenticated | Invalidate refresh session & log audit event |
| `POST` | `/api/v1/auth/forgot-password` | Public | Initiate password reset token dispatch |
| `POST` | `/api/v1/auth/reset-password` | Public | Verify reset token and update bcrypt password hash |
| `GET` | `/api/v1/auth/me` | Authenticated | Retrieve current authenticated user context |
| `PATCH` | `/api/v1/auth/me` | Authenticated | Update own display name, phone, language, or password |

---

## 3. Core CRM Endpoints

### Clients & Family
| Method | Endpoint | Allowed Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/clients` | Admin, Staff | Admin receives all; Staff receives `assigned_staff_id = req.user.staffId` |
| `POST` | `/api/v1/clients` | Admin, Staff | Auto-generates `CL-XXXX`; Staff creations bind to own `staffId` |
| `GET` | `/api/v1/clients/:id` | Admin, Staff (assigned), Client (self) | Returns Client 360 summary |
| `PATCH` | `/api/v1/clients/:id` | Admin, Staff (assigned), Client (self limited fields) | Client updates restricted to contact/address/language |
| `DELETE` | `/api/v1/clients/:id` | Admin | Soft-delete / archive with audit entry |
| `GET` | `/api/v1/family-members` | Admin, Staff (assigned), Client (own) | Lists family members and policy coverage links |
| `POST` | `/api/v1/family-members` | Admin, Staff (assigned) | Adds family member to household group |
| `POST` | `/api/v1/family-members/:id/promote` | Admin, Staff (assigned) | Promotes member to standalone Primary Client retaining history |

### Policies & Historical Periods
| Method | Endpoint | Allowed Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/policies` | Admin, Staff (assigned), Client (own) | Filterable by category, status, insurer, expiry range |
| `POST` | `/api/v1/policies` | Admin, Staff | Creates policy + `policy_members` rows |
| `GET` | `/api/v1/policies/:id` | Admin, Staff (assigned), Client (own) | Includes `coveredMembers`, `periodHistory`, and linked docs |
| `PATCH` | `/api/v1/policies/:id` | Admin, Staff (assigned) | Updates endorsements, add-ons, or status |
| `DELETE` | `/api/v1/policies/:id` | Admin | Removes policy with audit log |

---

## 4. Insurance Operations Endpoints

### Renewals & Comparison
| Method | Endpoint | Allowed Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/renewals` | Admin, Staff (assigned), Client (own) | Filter by status & urgency window |
| `PATCH` | `/api/v1/renewals/:id` | Admin, Staff (assigned) | Updates follow-up notes, stage, or status |
| `POST` | `/api/v1/renewals/:id/complete` | Admin, Staff (assigned) | Transactionally archives prior policy term into `policy_periods`, updates policy dates/premium, marks renewal `Completed`, and stops reminders |
| `GET` | `/api/v1/renewal-comparisons` | Admin, Staff (assigned) | Lists imported discrepancy records |
| `POST` | `/api/v1/renewal-comparisons/import` | Admin, Staff | Parses insurer CSV/XLSX and runs matching engine against PostgreSQL `policies` |
| `PATCH` | `/api/v1/renewal-comparisons/:id` | Admin, Staff (assigned) | Updates review status, assigned staff, and resolution notes |

### Claims, Insurers, Products & Documents
| Method | Endpoint | Allowed Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/claims` | Admin, Staff (assigned), Client (own) | Returns claims with document checklist items |
| `POST` | `/api/v1/claims` | Admin, Staff, Client (own policy) | Creates claim coordination record & triggers notification |
| `PATCH` | `/api/v1/claims/:id` | Admin, Staff (assigned) | Updates claim status, checklist items, approved/settled amounts |
| `GET/POST/PATCH` | `/api/v1/insurers` | Admin (write), Staff (read) | Insurer master data & portal status notes |
| `GET/POST/PATCH` | `/api/v1/products` | Admin (write), Staff (read) | Product master catalog & commission rates |
| `GET/POST/PATCH/DELETE` | `/api/v1/documents` | Role-scoped | Enforces exclusion of `Legal / Business` & `Financial / Bank` for non-Admins |

---

## 5. Business Operations, Reports & Governance Endpoints

| Method | Endpoint | Allowed Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET/POST/PATCH` | `/api/v1/staff` | Admin | Staff account directory & workload stats |
| `POST` | `/api/v1/staff/reassign` | Admin | Bulk-reassign clients/policies/renewals/claims between staff |
| `GET/POST/PATCH/DELETE` | `/api/v1/tasks` | Admin (all), Staff (own) | Task list & calendar schedule |
| `GET/POST` | `/api/v1/communications` | Admin (all), Staff (assigned) | WhatsApp/Email/Call log entries |
| `GET/POST/PATCH` | `/api/v1/commissions` | Admin | Commission tracking & insurer payout reconciliation |
| `GET/POST/PATCH` | `/api/v1/finance-records` | Admin | Operational income, expenses, refunds & outstanding ledger |
| `GET` | `/api/v1/reports/:type` | Admin | Aggregated SQL analytics & CSV export (`clients`, `policies`, `renewals`, `claims`, `commissions`, `finance`, `staff`, `insurers`) |
| `GET/PATCH` | `/api/v1/settings` | Admin | Business profile & renewal reminder configuration |
| `GET` | `/api/v1/audit-logs` | Admin | Filterable immutable audit log stream |
| `GET/PATCH` | `/api/v1/notifications` | Authenticated (scoped) | Fetch role/user notifications and mark as read |
