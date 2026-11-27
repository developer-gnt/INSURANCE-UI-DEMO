# Scope, Assumptions & Prototype Boundaries

This document transparently states what is implemented in the current interactive frontend prototype, what is simulated, what requires business approval before production, and how the prototype aligns with the non-negotiable PERN stack architecture.

---

## 1. Architectural Alignment (PERN Stack)
- **Target Production Stack:** **PostgreSQL**, **Express.js**, **React.js**, **Node.js** exclusively.
- **Current Prototype State:** React + TypeScript + Tailwind CSS frontend with JSON seed data (`src/data/*.json`) and browser `localStorage` persistence (`src/services/storageService.ts`).
- **Migration Readiness:** No non-PERN databases (MongoDB, Firebase, Supabase, MySQL, SQLite) or non-React frameworks were introduced. Replacing `storageService.ts` with Express.js REST clients connected to PostgreSQL preserves all existing components, types, and workflows.

---

## 2. Explicit Prototype Limitations & Simulations

| Area | Current Prototype Behavior | Production Requirement |
| :--- | :--- | :--- |
| **Database & Auth** | JSON seed files + browser `localStorage`; demo credentials (`112233`) stored client-side for testing. | Express.js API with PostgreSQL, bcrypt password hashing, JWT/session cookies, and server-side RBAC enforcement. |
| **WhatsApp & Email** | Explicitly marked **Simulated**; logs communication records locally without dispatching external messages. | Official WhatsApp Business API / Meta Cloud API & transactional SMTP provider triggered via Node.js background jobs. |
| **Insurer Portals** | Portal URLs and status notes (`Operational`, `OTP Required`, `Manual Fallback`) stored for advisor reference; insurer data imported via CSV. | Insurer portals lack open APIs; manual CSV/XLSX export + CRM comparison workflow remains standard operational practice. |
| **Document Storage** | Local browser demo upload with 2 MB limit (metadata + small image data URLs in `localStorage`). | Encrypted server-side / object storage linked via PostgreSQL `documents.storage_key` with antivirus scanning & signed URLs. |
| **Finance & Commissions** | Internal tracking prototype for expected/received commissions and office income/expenses. | Not a substitute for statutory accounting, Tally, or GST/TDS filing software; optional CSV/accounting export only. |
| **Claims Workflow** | Tracks claim status, hospital/provider details, and document checklists for advisor coordination. | Claim approval/rejection/adjudication is performed strictly by insurance companies & TPAs, never by the CRM. |
| **Payment Gateways** | Not integrated; clients request advisor callbacks for renewal payment assistance. | Policy premiums are typically paid directly via insurer payment links to comply with IRDAI regulations. |

---

## 3. Proposed Scope Extension — Client Portal
The **Client Workspace (6 pages)** is included in this interactive prototype to let stakeholders evaluate client self-service workflows (viewing active policies, family coverage, upcoming renewals, raising claim requests, and uploading requested KYC documents).
- **Approval Requirement:** Production rollout of the Client Portal is treated as a **proposed scope extension** subject to business approval, privacy/consent review, and OTP/MFA authentication hardening.
- Admins can review this toggle under **Settings & Audit Logs -> Notifications & Reminders -> Client Portal Preview**.

---

## 4. Date Baseline Assumption
- `DEMO_TODAY` is anchored to **`2026-11-23`** in `src/utils/formatters.ts` so seeded policy expiry dates (`2026-11-28`, `2026-12-02`, `2026-12-06`) consistently display realistic urgent renewal countdowns (`5 days left`, `9 days left`, `13 days left`) during stakeholder walkthroughs.
- In production, `DEMO_TODAY` is replaced by server UTC/IST timestamps (`CURRENT_DATE` in PostgreSQL).
