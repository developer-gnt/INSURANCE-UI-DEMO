# Database Design — Proposed PostgreSQL Schema & Current Prototype Store

> **PERN Stack Requirement:** PostgreSQL is the **only permitted production database** for this application. No MongoDB, Firebase, Supabase, MySQL, or SQLite database is introduced.

---

## 1. Current Prototype Persistence Layer (Frontend Only)
Because a live Express.js + PostgreSQL server is not yet connected in this interactive prototype:
- Initial seed datasets are stored in 18 typed JSON files under `src/data/*.json`.
- `src/services/storageService.ts` hydrates and persists interactive state in browser `localStorage` under `insadv_crm_db_v1` (and active session under `insadv_crm_session_v1`).
- Every UI component interacts only with `CRMContext` (`src/context/CRMContext.tsx`), enabling clean replacement of `storageService` with Express REST API calls backed by PostgreSQL without redesigning screens.

---

## 2. Proposed Production PostgreSQL Relational Schema

### 2.1 Identity & Access Tables
- **`users`**: `id (UUID PK)`, `email (UNIQUE)`, `password_hash`, `role (ENUM: 'admin','staff','client')`, `name`, `phone`, `language`, `staff_id (FK -> staff.id NULL)`, `client_id (FK -> clients.id NULL)`, `last_login_at`, `created_at`, `updated_at`.
- **`staff`**: `id (UUID PK)`, `name`, `email (UNIQUE)`, `phone`, `role_title`, `department`, `status ('Active'|'Inactive')`, `joined_date`, `target_policies`, `created_at`.

### 2.2 Client & Family Tables
- **`family_groups`**: `id (UUID PK)`, `group_name`, `created_at`.
- **`clients`**: `id (UUID PK)`, `client_code (UNIQUE)`, `family_group_id (FK -> family_groups.id)`, `assigned_staff_id (FK -> staff.id)`, `name`, `email`, `phone`, `whatsapp_number`, `dob`, `gender`, `pan_encrypted`, `aadhaar_masked`, `address`, `city`, `state`, `pincode`, `kyc_status`, `status`, `referral_source`, `preferred_language`, `notes`, `created_at`, `updated_at`.
- **`family_members`**: `id (UUID PK)`, `family_group_id (FK -> family_groups.id)`, `primary_client_id (FK -> clients.id)`, `name`, `relationship`, `dob`, `gender`, `phone`, `email`, `kyc_status`, `is_primary_client (BOOLEAN)`, `promoted_client_id (FK -> clients.id NULL)`, `medical_notes`, `created_at`.

### 2.3 Insurers, Products & Policies
- **`insurers`**: `id (UUID PK)`, `name`, `code (UNIQUE)`, `category_focus (TEXT[])`, `portal_url`, `support_email`, `support_phone`, `relationship_manager`, `rm_phone`, `renewal_process_note`, `status`, `portal_status`.
- **`products`**: `id (UUID PK)`, `insurer_id (FK -> insurers.id)`, `name`, `category`, `sub_category`, `description`, `key_benefits (JSONB)`, `exclusions (JSONB)`, `deductible_info`, `co_pay_info`, `commission_rate_new (NUMERIC(5,2))`, `commission_rate_renewal (NUMERIC(5,2))`, `status`.
- **`policies`**: `id (UUID PK)`, `policy_number (UNIQUE)`, `client_id (FK -> clients.id)`, `insurer_id (FK -> insurers.id)`, `product_id (FK -> products.id)`, `assigned_staff_id (FK -> staff.id)`, `category`, `policyholder_name`, `start_date`, `expiry_date`, `premium (NUMERIC(12,2))`, `gst_amount (NUMERIC(12,2))`, `total_premium (NUMERIC(12,2))`, `sum_insured (NUMERIC(14,2))`, `payment_frequency`, `add_ons (JSONB)`, `endorsements (JSONB)`, `status`, `created_at`, `updated_at`.
- **`policy_members`** *(many-to-many linking policies to covered persons)*: `id (UUID PK)`, `policy_id (FK -> policies.id ON DELETE CASCADE)`, `client_id (FK -> clients.id NULL)`, `family_member_id (FK -> family_members.id NULL)`, `member_name`, `member_role ('Policyholder'|'Dependent'|'Insured')`.
- **`policy_periods`** *(immutable historical renewal terms)*: `id (UUID PK)`, `policy_id (FK -> policies.id)`, `policy_number`, `start_date`, `end_date`, `premium`, `gst_amount`, `sum_insured`, `status`, `notes`, `archived_at`.

### 2.4 Renewals, Comparison & Claims
- **`renewals`**: `id (UUID PK)`, `policy_id (FK -> policies.id)`, `client_id (FK -> clients.id)`, `insurer_id (FK -> insurers.id)`, `assigned_staff_id (FK -> staff.id)`, `expiry_date`, `previous_premium`, `renewal_premium`, `status`, `reminder_stage`, `reminders_stopped (BOOLEAN)`, `last_follow_up_date`, `follow_up_notes`.
- **`renewal_comparisons`**: `id (UUID PK)`, `batch_name`, `imported_at`, `insurer_name`, `existing_policy_number`, `imported_policy_number`, `client_name`, `existing_premium`, `imported_premium`, `expiry_date`, `outcome`, `discrepancy_details`, `assigned_staff_id (FK -> staff.id)`, `review_status`, `resolution_notes`.
- **`claims`**: `id (UUID PK)`, `claim_number (UNIQUE)`, `client_id (FK -> clients.id)`, `policy_id (FK -> policies.id)`, `insurer_id (FK -> insurers.id)`, `assigned_staff_id (FK -> staff.id)`, `claim_type`, `hospital_or_provider`, `incident_date`, `filed_date`, `claimed_amount`, `approved_amount`, `settled_amount`, `status`, `rejection_reason`, `follow_up_notes`.
- **`claim_checklist_items`**: `id (UUID PK)`, `claim_id (FK -> claims.id ON DELETE CASCADE)`, `label`, `received (BOOLEAN)`, `updated_at`.

### 2.5 Documents, Operations, Finance & Audit
- **`documents`**: `id (UUID PK)`, `title`, `file_name`, `file_type`, `file_size_kb`, `storage_key` *(encrypted file storage path in production)*, `category`, `client_id (FK NULL)`, `policy_id (FK NULL)`, `claim_id (FK NULL)`, `insurer_id (FK NULL)`, `uploaded_by_user_id (FK -> users.id)`, `status`, `version`, `is_client_visible (BOOLEAN)`, `notes`, `uploaded_at`.
- **`tasks`**: `id (UUID PK)`, `title`, `description`, `due_date`, `priority`, `status`, `assigned_staff_id (FK -> staff.id)`, `related_client_id (FK NULL)`, `related_policy_id (FK NULL)`, `category`, `created_at`.
- **`communications`**: `id (UUID PK)`, `client_id (FK -> clients.id)`, `policy_id (FK NULL)`, `channel`, `direction`, `subject`, `summary`, `language`, `logged_by_staff_id (FK -> staff.id)`, `follow_up_status`, `created_at`.
- **`commissions`**: `id (UUID PK)`, `policy_id (FK -> policies.id)`, `client_id (FK -> clients.id)`, `insurer_id (FK -> insurers.id)`, `business_type`, `expected_amount`, `received_amount`, `status`, `statement_month`, `payout_date`, `notes`.
- **`finance_records`**: `id (UUID PK)`, `type`, `category`, `description`, `amount`, `record_date`, `reference_no`, `financial_year`, `reconciled (BOOLEAN)`, `notes`.
- **`notifications`**: `id (UUID PK)`, `title`, `message`, `type`, `target_role`, `target_user_id (FK NULL)`, `related_path`, `is_read (BOOLEAN)`, `created_at`.
- **`audit_logs`** *(append-only)*: `id (UUID PK)`, `title`, `description`, `actor_user_id (FK -> users.id)`, `actor_role`, `client_id (FK NULL)`, `module`, `created_at`.
- **`system_settings`**: `id (SMALLINT PK DEFAULT 1)`, `business_name`, `advisor_license_no`, `email`, `phone`, `address`, `default_language`, `reminder_schedule_days (INT[])`, `notification_preferences (JSONB)`, `updated_at`.

---

## 3. Indexing & Integrity Highlights
- Composite indexes on `policies(assigned_staff_id, expiry_date)`, `renewals(status, expiry_date)`, `claims(assigned_staff_id, status)`, and `audit_logs(module, created_at DESC)`.
- Foreign key constraints with `ON DELETE RESTRICT` on historical financial/policy records to guarantee auditability.
- Row-level authorization queries enforced in Express repository layers using parameterized SQL (`pg` / Drizzle / Knex on Node.js).
