# UI Design Guidelines

This document defines the visual language, color palette, typography, layout architecture, and component conventions used across the **Insurance Advisor CRM & Business Management System**.

---

## 1. Visual Direction & Brand Personality
The interface conveys financial reliability, clarity, and operational focus tailored to insurance advisory teams:
- **High-Contrast Navigation Rail:** Deep dark teal sidebar anchors workspace orientation without distracting from data-heavy tables and charts.
- **Calm Analytical Canvas:** Soft light blue-grey page background (`#F4F7FA`) paired with crisp white cards (`#FFFFFF`) and subtle slate borders (`#E2E8F0`).
- **Pastel KPI Distinction:** Top-level summary cards use gentle pastel tints (mint, sky, amber, lavender) paired with saturated icon containers to create instant visual hierarchy without heavy shadows or visual clutter.

---

## 2. Color System

| Token / Usage | Hex Value | Application |
| :--- | :--- | :--- |
| Sidebar Primary Dark | `#06363D` -> `#04242A` | Left navigation rail gradient |
| Active Sidebar Pill | `#0E8F85` | Active route highlight inside sidebar |
| Primary Brand Teal | `#0D8A7E` | Primary CTA buttons, active tabs, chart fills |
| Primary Teal Hover | `#0A6E65` | Hover state for primary buttons |
| Canvas Background | `#F4F7FA` | Main workspace background |
| Surface Card | `#FFFFFF` | Data tables, chart cards, modals, forms |
| Primary Navy Text | `#0F223A` | Headings, KPI figures, table primary values |
| Secondary Body Text | `#475569` / `#64748B` | Subtitles, metadata, table helper labels |
| KPI Mint Surface | `#EDF9F4` (border `#D5EFE4`) | Growth / active volume cards |
| KPI Sky Surface | `#EEF6FC` (border `#D6E8F9`) | Policy / portfolio count cards |
| KPI Amber Surface | `#FEF6EC` (border `#FAE3C6`) | Upcoming renewals / attention cards |
| KPI Lavender Surface | `#F4F0FD` (border `#E3D9FA`) | Staff / claims activity cards |
| Success Semantic | `#059669` (`emerald-50/700`) | Active, Verified, Renewed, Settled, Matched |
| Warning Semantic | `#D97706` (`amber-50/800`) | Renewal Due, Pending, In Progress, Requested |
| Danger Semantic | `#DC2626` (`red-50/700`) | Overdue, Expired, Rejected, Disputed |
| Info Semantic | `#0284C7` (`sky-50/700`) | Submitted, Policy Changed, Manual Fallback |

---

## 3. Typography
- **Display & Headings:** `Plus Jakarta Sans` (weights 600, 700), tight tracking (`-0.02em`) on page titles and KPI figures.
- **Body & Controls:** `DM Sans` (weights 400, 500, 600) for readable table rows, form labels, and guidance copy.
- **Identifiers & Codes:** `JetBrains Mono` for policy numbers (`POL-20481`), client codes (`CL-1001`), claim numbers (`CLM-2026-041`), PAN/masked Aadhaar, and audit timestamps.
- **Numeric Alignment:** `tabular-nums` applied to all INR currency amounts, counts, percentages, and table numeric columns so values align cleanly vertically.

---

## 4. Layout & Responsive Rules
- **App Shell:** Fixed left sidebar (`256px` expanded, collapsible to `76px` on desktop; slide-over drawer below `lg` breakpoint) + sticky topbar (`64px`) containing menu toggle, live global search, notification bell dropdown, and user profile menu.
- **Spacing & Radii:** Cards use `rounded-2xl` (`16px`) with `p-5` (`20px`) internal padding; buttons and inputs use `rounded-xl` (`12px`); badges use `rounded-md` (`6px`).
- **Tables:** Wrapped in horizontal `overflow-x-auto` containers with sticky subtle header background (`#F8FAFC`), sortable headers, hover highlights (`#F6FAFA`), and client-side pagination.
- **Empty & Error States:** Consistent `EmptyState` component with icon, clear title, guidance text, and optional CTA; `AccessDeniedPage` provides safe navigation back to the user's authorized dashboard.

---

## 5. Accessibility & UX Honesty Standards
- All modals support `Escape` key dismissal, `role="dialog"`, `aria-modal="true"`, and explicit close buttons.
- Destructive operations (deleting records, resetting demo data) require explicit confirmation via `ConfirmationDialog`.
- Simulated integrations (WhatsApp, Email, Local Browser Demo Uploads, Finance Tracking Prototype) display concise inline notices so users and reviewers always know what is live vs simulated.
