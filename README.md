# Insurance Advisor CRM & Business Management System

A multi-role, responsive **Insurance Advisor CRM** built for independent insurance advisory practices managing client households, multi-member Health/Life/Motor/Other policies, renewal pipelines, insurer renewal CSV comparisons, claims coordination, KYC document vaults, staff workloads, and commission tracking.

---

## Architecture & Technology Stack (PERN — Non-Negotiable)

This application is architected exclusively for the **PERN stack**:
- **P — PostgreSQL** *(target production relational database)*
- **E — Express.js** *(target production REST API backend)*
- **R — React.js** *(React 19 + TypeScript + Tailwind CSS + React Router + Recharts)*
- **N — Node.js** *(target production backend runtime)*

> **Prototype Persistence Note:** For this interactive frontend prototype, structured JSON files (`src/data/*.json`) provide seed data and browser `localStorage` (`src/services/storageService.ts`) persists live CRUD interactions. The service/context boundary is structured so `storageService` can be swapped directly for Express.js API calls backed by PostgreSQL without redesigning the UI or workflows.

---

## Demo Accounts

All demo accounts use password **`112233`** (one-click demo fill buttons are included on the login page):

| Role | Name | Email | Password | Workspace |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | Admin | `admin@insadv.in` | `112233` | `/admin/dashboard` (18 pages) |
| **Staff** | Priya Mehta | `staff@insadv.in` | `112233` | `/staff/dashboard` (14 pages) |
| **Client** | Rahul Sharma | `client@insadv.in` | `112233` | `/client/dashboard` (6 pages) |

---

## Key Capabilities
- **43 Logical Pages Across 3 Role Workspaces + Shared Auth:** Complete Admin, Staff, Client, and Shared screens with strict 4-layer RBAC enforcement (navigation, route guards, scoped selectors, mutation checks).
- **Household & Multi-Policy Modeling:** Multi-policy per client, multi-member per policy, dual policyholder/dependent roles, and one-click promotion of family members to standalone primary clients retaining coverage history.
- **Renewal Continuity & CSV Comparison:** Completing a renewal preserves prior terms in immutable `periodHistory` and stops active reminders; the Renewal Comparison tool parses uploaded CSV files (plus downloadable template and sample import) across all 8 discrepancy outcomes.
- **Claims Coordination & KYC Vault:** Non-adjudicating claim tracking with interactive document checklists, local browser demo uploads (2 MB limit), and Admin-only isolation for `Legal / Business` and `Financial / Bank` files.
- **Business Operations & MIS Reports:** Staff workload management & bulk reassignment, Tasks & Calendar, bilingual (English/Hindi) Communication logs (WhatsApp/Email clearly labeled as simulated), Finance & Commissions tracking prototype, 8 interactive Reports & Analytics views with CSV exports, and Settings & Audit Logs with one-click **Reset Demo Data**.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local development server (port 3000)
npm run dev

# Type-check and build production bundle
npm run lint
npm run build
```

---

## Documentation (`/docs`)

- [Functional Requirements Document (FRD)](./docs/FRD.md)
- [Project Overview](./docs/PROJECT_OVERVIEW.md)
- [Features Catalog](./docs/FEATURES.md)
- [UI Design Guidelines](./docs/UI_DESIGN_GUIDELINES.md)
- [RBAC Matrix](./docs/RBAC_MATRIX.md)
- [Database Design (PostgreSQL Schema & Prototype Store)](./docs/DATABASE_DESIGN.md)
- [API Documentation (Proposed Express.js REST Contract)](./docs/API_DOCUMENTATION.md)
- [Development Setup](./docs/DEVELOPMENT_SETUP.md)
- [Testing & Verification Plan](./docs/TESTING.md)
- [Scope, Assumptions & Prototype Boundaries](./docs/SCOPE_AND_ASSUMPTIONS.md)
