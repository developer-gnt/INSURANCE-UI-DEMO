# Development Setup Guide

## 1. Prerequisites
- **Node.js:** v20.x or newer (LTS recommended)
- **npm:** v10.x or newer
- **Modern Browser:** Chrome, Edge, Firefox, or Safari with `localStorage` enabled

*(For future production backend deployment: PostgreSQL 15+ and Express.js on Node.js.)*

---

## 2. Installation & Local Run

```bash
# 1. Install dependencies
npm install

# 2. Start the local Vite development server (port 3000)
npm run dev
```

Open `http://localhost:3000` in your browser. You will be redirected to `/login` if no demo session is active.

---

## 3. Useful Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Starts Vite dev server on port 3000 |
| `npm run build` | Builds the production React bundle into `dist/` |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npm run preview` | Previews the compiled production bundle locally |

---

## 4. Demo Accounts
All three seeded role accounts share password **`112233`** (quick-fill buttons are also available on `/login`):

| Role | Email | Password | Default Route |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@insadv.in` | `112233` | `/admin/dashboard` |
| **Staff (Priya Mehta)** | `staff@insadv.in` | `112233` | `/staff/dashboard` |
| **Client (Rahul Sharma)** | `client@insadv.in` | `112233` | `/client/dashboard` |

---

## 5. Project Structure

```text
├── docs/                        # Complete project documentation (10 Markdown files)
├── src/
│   ├── components/
│   │   ├── common/              # DataTable, Modal, FileUploadField, Guards, ToastContainer, UIPrimitives
│   │   └── layout/              # AppLayout, Sidebar, Topbar, BrandLogo
│   ├── config/
│   │   └── permissions.ts       # Centralized RBAC permissions, nav configs, matrix rows
│   ├── context/
│   │   ├── AuthContext.tsx      # Session persistence, login/logout, profile updates
│   │   └── CRMContext.tsx       # Reactive store, RBAC selectors, CRUD mutators, audit logging
│   ├── data/                    # 18 centralized JSON seed datasets
│   ├── pages/
│   │   ├── auth/                # Login, ForgotPassword, ResetPassword
│   │   ├── business/            # StaffManagement, TasksCalendar, Communications, FinanceCommissions, MyActivity
│   │   ├── client/              # ClientProfile, ClientFamily, ClientPolicies, ClientRenewals, ClientClaimsDocuments
│   │   ├── crm/                 # Clients, ClientDetails, FamilyManagement, Policies, PolicyDetails
│   │   ├── dashboards/          # AdminDashboard, StaffDashboard, ClientDashboard
│   │   ├── management/          # ReportsAnalytics, SettingsAuditLogs
│   │   ├── operations/          # Renewals, RenewalComparison, Claims, Insurers, Products, Documents
│   │   └── shared/              # Notifications, ProfileSettings, AccessDenied
│   ├── services/
│   │   └── storageService.ts    # JSON hydration + localStorage adapter (future Express API swap point)
│   ├── types/
│   │   └── index.ts             # Full TypeScript domain models
│   └── utils/
│       └── formatters.ts        # INR formatting, countdowns, CSV export & renewal CSV parser
├── index.html
├── package.json
└── README.md
```

---

## 6. Resetting Local Demo Data
Because edits are persisted in browser `localStorage` (`insadv_crm_db_v1`), you can restore the initial JSON seed dataset at any time by:
1. Logging in as **Admin** (`admin@insadv.in`).
2. Navigating to **Settings & Audit Logs** -> **Audit Logs & Demo Reset**.
3. Clicking **Reset Demo Data** and confirming in the dialog.
