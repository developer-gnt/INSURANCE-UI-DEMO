# Business Requirements Document (BRD)
## Insurance Advisor CRM & Business Management System

| Document Control | Details |
|---|---|
| Document Title | Business Requirements Document — Insurance Advisor CRM & Business Management System |
| Document Version | 1.0 |
| Document Status | Draft for Business Review and Validation |
| Prepared For | GNT — Project Delivery Team and Business Stakeholders |
| Prepared By | Business Analysis / Product Documentation |
| Date | 23 November 2026 |
| Classification | Confidential — Business and Project Use |

---

## Document Purpose and Status

This document defines the business context, objectives, scope, business processes, functional requirements, non-functional requirements, data needs, integration considerations, constraints, risks, dependencies, and acceptance approach for the proposed Insurance Advisor CRM & Business Management System.

It is based on the supplied project overview. It distinguishes confirmed business context from proposed capabilities and items that require stakeholder confirmation. It is not a substitute for insurer-specific operating procedures, legal advice, security assessment, or signed scope approval.

**Status convention used throughout this document**

- **Confirmed** — explicitly stated as existing business context or objective in the supplied project brief.
- **Proposed** — a capability or approach suggested in the project brief, but not yet confirmed as an approved implementation decision.
- **To be confirmed (TBC)** — a decision, rule, integration, value, or acceptance threshold that requires stakeholder input.
- **Dependency** — an external service, permission, data source, or decision required before the capability can be delivered.

No insurer API access, portal automation permission, messaging-provider approval, or regulatory approval is assumed by this BRD.

---

# 1. Executive Summary

The business operates as an insurance advisor serving individual customers and families. The current operating environment uses a combination of spreadsheets, email, customer messages, insurer portals, and manual records. Client, family, policy, renewal, and document information is distributed across these sources.

The business has approximately 2,000 existing clients and four employees. Its stated insurance-company relationships include HDFC ERGO, LIC, Niva Bupa, and Care Health. The customer base includes individuals and families, with a typical family size of approximately five to six members. The business handles health insurance and other insurance categories. English and Hindi are the stated working languages.

The principal business problems are renewal management, maintenance of accurate client and policy data, paperwork, and the coordination of follow-ups. Renewal operations currently require manual comparison of previous-period records against current insurer data. This creates exposure to missed renewals, discrepancies, duplicate records, and outdated information.

The proposed solution is a web-based, multi-user Insurance Advisor CRM & Business Management System. It is intended to centralize client and family information, KYC and policy documents, insurer and product records, policy lifecycle data, renewals, claims, communications, staff tasks, commissions, financial tracking, and management reporting.

Renewal management is identified as a core business priority. The system should support importing insurer renewal data from Excel or CSV, matching it against existing policy records, identifying missing or changed information, managing discrepancies, assigning follow-ups, and retaining historical policy-period information.

The proposed system is expected to support remote access and responsive desktop and mobile use. Cloud hosting is preferred but has not been confirmed. The technology stack, hosting model, detailed security controls, integrations, and several business rules remain open decisions.

# 2. Business Profile and Context

## 2.1 Business Profile

| Attribute | Business Context | Status |
|---|---|---|
| Business type | Insurance Advisor | Confirmed |
| Employees | 4 | Confirmed |
| Existing client base | Approximately 2,000 | Confirmed |
| Insurance companies | HDFC ERGO, LIC, Niva Bupa, Care Health | Confirmed |
| Customer types | Individuals and families | Confirmed |
| Typical family size | 5–6 members | Confirmed |
| Insurance categories | Health insurance and other insurance | Confirmed; exact category catalogue TBC |
| Current tools | Excel, email, client messages, insurer portals, manual records | Confirmed |
| Working languages | English and Hindi | Confirmed |
| Primary pain points | Renewal management, data maintenance, paperwork | Confirmed |

## 2.2 Business Background

The business maintains information across multiple disconnected sources. Employees need to refer to spreadsheets, email conversations, messages, insurer portals, and manual records to complete day-to-day work.

The current process makes it difficult to maintain a single, reliable view of:

- Clients and their family members.
- Policyholders and insured/dependent members.
- Policies and their historical periods.
- Renewal status and insurer-provided renewal data.
- KYC, policy, claim, and other supporting documents.
- Client communications and outstanding follow-ups.
- Claims, commissions, receipts, expenses, and reconciliations.

## 2.3 Business Problems

| ID | Problem | Business Impact |
|---|---|---|
| BP-01 | Client, family, policy, renewal, and document data is distributed across multiple sources. | Time is spent locating and reconciling information; records may be inconsistent. |
| BP-02 | Previous-year policy records must be manually matched against current insurer data. | Renewal processing is labour-intensive and discrepancies may be missed. |
| BP-03 | Policy status and client records are manually maintained. | Risk of missed renewals, outdated information, and inaccurate status. |
| BP-04 | Paperwork and follow-ups are difficult to track consistently. | Work may be delayed or overlooked and ownership may be unclear. |
| BP-05 | Business activity and financial information are not described as being held in one central system. | Management visibility and reporting may require manual consolidation. |

# 3. Business Objectives and Success Measures

## 3.1 Business Objectives

The system is intended to:

1. Centralize client, family, KYC, insurer, product, and policy information.
2. Improve renewal tracking and comparison of previous and current policy periods.
3. Support WhatsApp and email reminders, subject to provider availability and compliance requirements.
4. Reduce manual insurer-portal work where access is authorized and automation is technically feasible.
5. Track claims, documents, commissions, income, expenses, and reconciliation.
6. Provide dashboards, reports, staff assignments, reminders, and audit history.
7. Preserve policy history rather than overwrite prior policy-period information.
8. Provide remote, responsive access for authorized users.
9. Support English and Hindi usage.

## 3.2 Proposed Success Measures

The following measures are proposed for business validation. Numeric targets must be agreed with the business owner before they become contractual acceptance thresholds.

| Measure | Proposed Measurement | Target |
|---|---|---|
| Client record centralization | Number of approved client records available in the system | TBC |
| Renewal visibility | Upcoming, overdue, completed, and unmatched renewals visible in renewal workspace | TBC |
| Renewal discrepancy handling | Discrepancies recorded with status and owner | TBC |
| Data migration quality | Imported records reconciled against approved source totals and samples | TBC |
| Follow-up accountability | Tasks have an assigned owner, due date, and status where applicable | TBC |
| Document retrieval | Authorized users can find documents using agreed search fields | TBC |
| Auditability | Critical create/update/upload actions are attributable to a user | TBC |
| Reporting | Agreed business reports can be viewed and exported | TBC |

No percentage improvement, processing-time reduction, uptime commitment, or numeric service-level target is assumed in this version.

# 4. Stakeholders and User Groups

## 4.1 Identified Stakeholders

| Stakeholder | Interest / Responsibility | Status |
|---|---|---|
| Business Owner / Management | Business decisions, oversight, approvals, reporting, and scope validation | Role implied; individual and authority TBC |
| Insurance Advisor Staff | Client, policy, renewal, claims, document, and follow-up operations | Four employees confirmed |
| Renewal Operations Staff | Renewal imports, comparison, discrepancies, and follow-ups | Proposed role; assignment TBC |
| Claims Operations Staff | Claim records, documents, and claim follow-ups | Proposed role; assignment TBC |
| Finance Staff | Commission, income, expense, and reconciliation records | Proposed role; assignment TBC |
| Customers / Policyholders | Receive communications and provide information/documents | Business customers confirmed; direct system access not confirmed |
| Insurers | Source of policy, renewal, claim, notice, and commission information | Named insurer relationships confirmed; integrations TBC |
| Accountant / CA | May receive financial-year records and exports | Mentioned as a recipient; access model TBC |
| GNT Delivery Team | Requirements analysis, design, implementation, testing, and deployment | Delivery stakeholder |

## 4.2 Proposed User Roles

The following role model is a proposal, not an approved permission matrix.

- Owner / Administrator
- Renewal Staff
- Claims Staff
- Finance Staff
- General Staff

The final role list, permission boundaries, record ownership rules, and approval authorities must be confirmed. The system must support individual user accounts for the four employees.

# 5. Scope

## 5.1 Proposed In-Scope Capabilities

The proposed system scope includes the following capability areas. Inclusion in this section records the proposed project scope; it does not imply that every external integration or automation is already feasible or approved.

1. Dashboard and business overview.
2. Client CRM and client 360-degree view.
3. Family-member management and client-family relationships.
4. KYC and document repository.
5. Insurance company master data.
6. Insurance product and category master data.
7. Policy management and policy lifecycle history.
8. Renewal import, matching, comparison, discrepancy handling, and follow-up.
9. Renewal reminders and communication history.
10. Insurer portal reference information and feasible, authorized portal automation.
11. Insurer notices, company documents, portal issues, and insurer email records.
12. Claims management for cashless and reimbursement claims.
13. Commission tracking.
14. Financial tracking, bank statement upload, and reconciliation.
15. Tax and financial-year records.
16. Company and legal document records, including proposed case tracking.
17. Staff, task, follow-up, and assignment management.
18. Calendar and reminders.
19. Gap analysis for missing or unresolved business information.
20. Reports and analytics.
21. Data migration from existing sources.
22. Security, access control, audit history, and backup capabilities.

## 5.2 Out of Scope or Not Yet Approved

The following must not be treated as committed deliverables until explicitly approved:

- A customer-facing self-service portal or mobile application.
- Policy issuance, underwriting, premium collection, or claim adjudication by the system.
- Replacing insurer systems or acting as an insurer's system of record.
- Guaranteed automated access to insurer portals.
- Unapproved scraping, credential sharing, or bypassing OTP, CAPTCHA, or other insurer security controls.
- Automated payment collection or payment gateway processing.
- Full accounting, bookkeeping, tax filing, or statutory compliance software.
- Legal advice, court filing, or automated legal decision-making.
- Automated recommendations about which insurance product a customer should buy.
- Any integration not supported by documented access, provider approval, and technical feasibility.

These exclusions are scope boundaries pending confirmation, not a statement that the business will never require such capabilities.

# 6. Current-State (AS-IS) Process

## 6.1 Current Operating Environment

The business currently uses Excel, email, client messages, insurer portals, and manual records. Information is distributed rather than maintained in a single central repository.

## 6.2 Current-State Process Summary

1. Client, family, and policy information is recorded or maintained in available manual sources.
2. Supporting documents are received and stored through existing channels.
3. Policy and renewal information is checked using insurer portals and available records.
4. Renewal records from a previous period are manually compared with current insurer information.
5. Employees identify changes, missing records, or other discrepancies manually.
6. Staff contact customers or insurers for clarification and documents.
7. Client and policy information is manually updated.
8. Claims, commissions, expenses, and other business records are maintained through existing tools and processes.

The exact sequence, systems used by each employee, approval steps, and insurer-specific procedures require process walkthroughs with the business.

## 6.3 AS-IS Pain Points

- Information is fragmented across sources.
- Manual matching increases effort and the possibility of error.
- Follow-up ownership and completion are difficult to monitor consistently.
- Documents may be difficult to retrieve quickly.
- Policy history may not be consistently preserved across renewals.
- Management reporting may require manual compilation.

# 7. Proposed Future-State (TO-BE) Process

## 7.1 Target Operating Model

The proposed system will provide a central workspace for authorized staff to manage clients, families, policies, renewals, claims, documents, communications, tasks, and business records.

## 7.2 End-to-End Business Workflow

**Client acquisition → Client/family/KYC creation → Policy/product creation → Policy lifecycle tracking → Renewal monitoring → Insurer data retrieval or Excel import → Previous/current period comparison → Discrepancy detection → Staff assignment and follow-up → Customer reminder and confirmation → Policy update with history preserved → Commission/finance update → Dashboard and reporting.**

## 7.3 TO-BE Process Principles

- Each client and family member should have a distinct record.
- Policies should be linked to the relevant policyholder and insured members.
- A policy renewal should preserve the previous period's details and documents.
- Imported insurer data should be reviewed and validated before it changes approved business records.
- Discrepancies should be visible, assignable, and trackable through resolution.
- Reminders should be controlled by policy status, schedule, delivery outcome, and applicable consent.
- Sensitive records should be accessible only to authorized users.
- Important record changes should be attributable to a user and timestamp.

# 8. Functional Requirements

## 8.1 Requirement Conventions

Each requirement has a unique identifier and a priority:

- **Must** — essential to the stated business objective or core operating capability.
- **Should** — important capability, subject to confirmed scope and implementation planning.
- **Could** — optional or later-phase capability.
- **TBC** — priority or detailed behaviour requires stakeholder confirmation.

Priority labels are proposed for planning and must be validated during scope approval.

## 8.2 Dashboard

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-DASH-001 | The system shall provide a business dashboard summarizing key operational information. | Should | Proposed |
| FR-DASH-002 | The dashboard should surface renewal alerts and pending renewal work. | Must | Proposed; renewal is core priority |
| FR-DASH-003 | The dashboard should display pending tasks and staff activity. | Should | Proposed |
| FR-DASH-004 | The dashboard should provide visibility into claims and unresolved discrepancies. | Should | Proposed |
| FR-DASH-005 | The dashboard may show commission and finance snapshots. | Could | Proposed |
| FR-DASH-006 | Dashboard metrics, filters, and role-based visibility shall be confirmed with management. | TBC | Open |

## 8.3 Client CRM

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-CRM-001 | The system shall maintain a central client record. | Must | Proposed |
| FR-CRM-002 | The client record should support contact details and relevant customer information. | Must | Proposed; detailed fields TBC |
| FR-CRM-003 | The system should associate a client with family members, policies, claims, documents, and communications. | Must | Proposed |
| FR-CRM-004 | The system should support staff assignment to clients. | Should | Proposed |
| FR-CRM-005 | The system should record referrals where applicable. | Could | Proposed |
| FR-CRM-006 | The system should provide a consolidated Client 360 view of related records and activity. | Should | Proposed |
| FR-CRM-007 | The system should detect or flag potential duplicate client records. | Must | Proposed |
| FR-CRM-008 | The system should maintain a client interaction timeline. | Should | Proposed |

Detailed mandatory client fields, validation rules, duplicate-resolution authority, and client archival rules are TBC.

## 8.4 Family Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-FAM-001 | The system shall maintain family members as individual records linked to a family. | Must | Proposed |
| FR-FAM-002 | The system shall support policyholder and dependent relationships. | Must | Proposed |
| FR-FAM-003 | A policy shall be capable of covering multiple family members. | Must | Confirmed relationship requirement |
| FR-FAM-004 | A family member shall be capable of being associated with multiple policies. | Must | Confirmed relationship requirement |
| FR-FAM-005 | A person shall be capable of being a policyholder on one policy and a dependent on another. | Must | Confirmed relationship requirement |
| FR-FAM-006 | A family member shall be capable of becoming a primary client without losing the person's existing record history. | Should | Proposed |

## 8.5 KYC and Document Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-DOC-001 | The system shall provide a central repository for customer KYC and supporting documents. | Must | Proposed |
| FR-DOC-002 | Document types should include Aadhaar, PAN, Passport, and other business-approved KYC categories. | Should | Proposed |
| FR-DOC-003 | Authorized users should be able to upload, categorize, search, preview, and download documents. | Must | Proposed |
| FR-DOC-004 | Documents should be linkable to relevant clients, family members, policies, claims, insurers, financial years, or legal matters. | Must | Proposed |
| FR-DOC-005 | The system should retain document version/history information. | Should | Proposed |
| FR-DOC-006 | Access to sensitive documents shall be restricted according to an approved permission matrix. | Must | Proposed |
| FR-DOC-007 | The system should record document upload and material document changes in the audit history. | Should | Proposed |
| FR-DOC-008 | The system should support search by client, policy, document type, insurer, date, financial year, and matter where applicable. | Should | Proposed |

Retention duration, file-size limits, permitted formats, malware scanning, document encryption approach, and deletion/retention rules are TBC.

## 8.6 Insurance Company Master

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-INS-001 | The system shall maintain insurer master records. | Must | Proposed |
| FR-INS-002 | Initial insurer records shall accommodate HDFC ERGO, LIC, Niva Bupa, and Care Health. | Must | Confirmed insurer list |
| FR-INS-003 | The master shall allow additional insurers to be added in the future. | Should | Proposed |
| FR-INS-004 | Insurer records should support portal URLs, contacts, products, renewal processes, documents, and configuration. | Should | Proposed |
| FR-INS-005 | The system should associate insurer notices and relevant issues with the insurer record. | Should | Proposed |

## 8.7 Product Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-PROD-001 | The system should maintain insurance product and category records. | Should | Proposed |
| FR-PROD-002 | Product information may include benefits, exclusions, brochures, quotations, add-ons, deductibles, and co-pay details. | Should | Proposed |
| FR-PROD-003 | Products shall be associated with the relevant insurer. | Should | Proposed |
| FR-PROD-004 | Product data fields and ownership of product updates shall be confirmed. | TBC | Open |

## 8.8 Policy Management and Lifecycle

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-POL-001 | The system shall maintain policy records linked to an insurer and, where applicable, a product. | Must | Proposed |
| FR-POL-002 | A policy record shall support policy number, category, policyholder, insured members, policy dates, premium, GST, sum insured, coverage, add-ons, payments, commission, status, and documents. | Must | Proposed |
| FR-POL-003 | The system should track endorsements and policy changes. | Should | Proposed |
| FR-POL-004 | The system should support the suggested statuses: Pending Issuance, Active, Renewal Due, Renewal In Progress, Renewed, Expired, Lapsed, and Cancelled. | Should | Suggested statuses; final list TBC |
| FR-POL-005 | On renewal, the system shall retain prior policy periods/versions, premiums, dates, coverage, and documents. | Must | Confirmed business rule |
| FR-POL-006 | The system should maintain payment and commission details associated with a policy where available. | Should | Proposed |
| FR-POL-007 | Policy status transitions and permitted manual overrides shall be confirmed. | TBC | Open |

## 8.9 Renewal Management — Core Priority

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-REN-001 | The system shall support importing insurer renewal data from Excel and CSV files. | Must | Proposed |
| FR-REN-002 | The system shall compare imported current-period data with existing/previous-period policy records. | Must | Core business priority |
| FR-REN-003 | The system shall support configurable matching fields for client and policy matching. | Must | Proposed; matching rules TBC |
| FR-REN-004 | The system should identify missing current-year policies. | Must | Proposed |
| FR-REN-005 | The system should flag changed policy numbers. | Must | Proposed |
| FR-REN-006 | The system should identify premium differences and client-data changes. | Must | Proposed |
| FR-REN-007 | The system should detect potential duplicates, refunds, lapsed policies, incomplete data, and completed renewals. | Must | Proposed |
| FR-REN-008 | The system shall produce a reviewable discrepancy list or report. | Must | Proposed |
| FR-REN-009 | Discrepancies shall be capable of assignment to staff for follow-up. | Must | Proposed |
| FR-REN-010 | The system should record follow-up outcomes and resolution status. | Must | Proposed |
| FR-REN-011 | Imported data shall not silently overwrite approved policy records; review and update controls shall be defined. | Must | Proposed control; exact approval workflow TBC |
| FR-REN-012 | Renewal processing shall preserve historical policy-period information. | Must | Confirmed business rule |
| FR-REN-013 | The renewal workflow should be demonstrable using representative sample insurer files. | Should | Proposed |
| FR-REN-014 | Import templates, mandatory columns, file-size limits, validation rules, and error handling shall be agreed. | TBC | Open |

### 8.9.1 Renewal Comparison Outcomes

The system is expected to identify, at minimum, the following outcomes where the source data supports the comparison:

- Matched policy / renewal record.
- Missing current-period policy.
- Changed policy number.
- Premium difference.
- Client or policyholder data change.
- Duplicate or potential duplicate.
- Refund-related record.
- Lapsed policy.
- Incomplete or insufficient source data.
- Renewal completed.

The system must distinguish an actual discrepancy from a record that cannot be matched due to insufficient or poor-quality source data.

### 8.9.2 Renewal Matching and Review

The following design decisions require business confirmation:

- Primary matching key(s), such as policy number and insurer.
- Secondary matching fields, such as customer name, contact details, or other approved identifiers.
- Treatment of policy-number changes.
- Handling of name spelling differences and family-member changes.
- Matching confidence thresholds, if automated scoring is used.
- Who can approve a match or resolve a discrepancy.
- Whether a corrected import can be reprocessed and how previous import results are retained.
- How refunds, cancellations, and lapsed policies should be classified.

No matching algorithm or threshold is prescribed in this BRD.

## 8.10 Renewal Reminders and Communication Automation

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-COM-001 | The system should support policy-level renewal reminders by WhatsApp and email. | Should | Proposed; provider dependency |
| FR-COM-002 | Reminder schedules should be configurable. | Should | Proposed |
| FR-COM-003 | The suggested schedule is 60, 30, 15, 7, and 3 days before expiry, on expiry, and post-expiry. | TBC | Suggested schedule; requires approval |
| FR-COM-004 | Reminder templates should support English and Hindi. | Should | Proposed |
| FR-COM-005 | Authorized users should be able to send manual and bulk reminders. | Should | Proposed |
| FR-COM-006 | The system should record delivery status, failures, retries, and reminder history where the provider exposes such information. | Should | Proposed |
| FR-COM-007 | Reminder processing should create follow-up tasks where configured. | Should | Proposed |
| FR-COM-008 | Renewal reminders should stop when the relevant policy is marked as renewed, subject to the approved status workflow. | Must | Proposed |
| FR-COM-009 | Messaging must use an approved provider, approved templates where required, and applicable consent/compliance controls. | Must | Dependency / control |
| FR-COM-010 | The system should support client communication history for WhatsApp, email, and call notes. | Should | Proposed |

Provider selection, template approval, consent capture, opt-out handling, message limits, time windows, and message costs are TBC.

## 8.11 Insurer Portals, Notices, and Portal Issues

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-PORT-001 | The system should maintain insurer portal URLs and related reference information. | Should | Proposed |
| FR-PORT-002 | Insurer credentials, if stored, must be protected using an approved secure credential-management approach. | Must | Proposed security requirement |
| FR-PORT-003 | The system should support OTP/2FA and staff-assisted fallback where portal access requires it. | Should | Proposed |
| FR-PORT-004 | The system may retrieve policy, renewal, notice, document, premium, status, report, payment, and commission data where permitted and technically feasible. | TBC | Feasibility and authorization dependency |
| FR-PORT-005 | The system should record portal issues such as login, OTP, downtime, and download failures. | Should | Proposed |
| FR-PORT-006 | Portal issues should support assignment, resolution, and history. | Should | Proposed |
| FR-PORT-007 | Insurer notices and downloaded attachments should be linkable to an insurer and, where identifiable, a client or policy. | Should | Proposed |
| FR-PORT-008 | The system should support duplicate detection for insurer notices/documents where feasible. | Could | Proposed |
| FR-PORT-009 | Portal automation must not bypass insurer security controls or operate without authorization. | Must | Business and security constraint |

Portal automation feasibility must be assessed separately for each insurer. API availability, contractual permission, OTP/2FA, CAPTCHA, session behaviour, insurer policies, and technical restrictions may limit or prevent automation. A staff-assisted workflow must remain available where automation is unavailable.

## 8.12 Insurer Email Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-EMAIL-001 | The system should maintain sent and received insurer email history where integration is approved. | Could | Proposed |
| FR-EMAIL-002 | Email attachments should be linkable to relevant insurer, client, policy, claim, or issue records where identifiable. | Could | Proposed |
| FR-EMAIL-003 | The system should support follow-up tracking for relevant insurer emails. | Should | Proposed |
| FR-EMAIL-004 | Email provider, mailbox access, synchronization scope, and permissions shall be confirmed. | TBC | Open |

## 8.13 Claims Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-CLM-001 | The system should maintain cashless and reimbursement claim records. | Should | Proposed |
| FR-CLM-002 | Each claim should be linked to the relevant client, policy, and insurer. | Should | Proposed |
| FR-CLM-003 | Claim information should support claim number/type/amount, hospital or provider, incident/admission dates, documents, submission details, status, approved/settled amounts, rejection reason, notes, and assigned staff. | Should | Proposed |
| FR-CLM-004 | The system should support document checklists and claim preparation tracking. | Should | Proposed |
| FR-CLM-005 | The system should track submission and follow-up activity. | Should | Proposed |
| FR-CLM-006 | Suggested statuses are New, Documents Pending, Documents Received, Form Preparation, Submitted, Under Review, Additional Documents Required, Approved, Rejected, and Settled. | TBC | Suggested statuses |
| FR-CLM-007 | Insurer-specific claim steps, required documents, and status mappings shall be confirmed. | TBC | Open |

The system is intended to record and track claims; it is not described as making insurer claim decisions.

## 8.14 Commission Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-COMM-001 | The system should track commission by insurer and product where the required information is available. | Should | Proposed |
| FR-COMM-002 | Commission records should distinguish expected and actual amounts. | Should | Proposed |
| FR-COMM-003 | Commission records should distinguish new-business and renewal commission. | Should | Proposed |
| FR-COMM-004 | Commission statements and incentives should be recordable. | Could | Proposed |
| FR-COMM-005 | Commission status should support received, pending, and disputed. | Should | Proposed |
| FR-COMM-006 | Commission reconciliation rules and source documents shall be confirmed. | TBC | Open |

## 8.15 Financial Management and Bank Reconciliation

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-FIN-001 | The system should record business income and expenses. | Should | Proposed |
| FR-FIN-002 | Expense categories may include office/home, staff, travel, software, and other approved categories. | Should | Proposed |
| FR-FIN-003 | The system should support recording refunds, borrowing, repayments, interest, and outstanding amounts. | Could | Proposed |
| FR-FIN-004 | The system should support bank statement uploads. | Could | Proposed |
| FR-FIN-005 | The system should support transaction matching, reconciliation, and identification of unmatched items. | Could | Proposed |
| FR-FIN-006 | The system should support financial-year records and historical data. | Should | Proposed |
| FR-FIN-007 | The system should support accountant/CA exports. | Could | Proposed |
| FR-FIN-008 | The business shall confirm whether the requirement is a financial tracker or full accounting software. | TBC | Open |

Accounting rules, chart of accounts, tax calculations, bank file formats, reconciliation tolerances, and approval controls are not defined in the source brief and must be discovered before implementation.

## 8.16 Company, Legal, and Business Documents

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-LEGAL-001 | The system should store business documents, agreements, references, and legal records. | Could | Proposed |
| FR-LEGAL-002 | Legal case records may include case name/number, court/authority, parties, lawyer, dates, next hearing, status, chronology, notes, and documents. | Could | Proposed |
| FR-LEGAL-003 | Access to sensitive legal records shall be restricted. | Must | Proposed security control |
| FR-LEGAL-004 | The business shall confirm whether legal output requires a combined PDF, an index, or both. | TBC | Open |
| FR-BIZ-001 | Business strategy and pricing reference records may be maintained if approved. | Could | Proposed; scope to be confirmed |

## 8.17 Staff, Tasks, and Activity Management

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-STAFF-001 | The system shall support individual staff accounts. | Must | Four staff members confirmed |
| FR-STAFF-002 | The system should support role-based permissions. | Must | Proposed |
| FR-STAFF-003 | The system should support client and policy assignments. | Should | Proposed |
| FR-STAFF-004 | The system should support tasks, follow-ups, reminders, and activity tracking. | Should | Proposed |
| FR-STAFF-005 | The system should support daily reports where approved. | Could | Proposed |
| FR-STAFF-006 | The system shall record who created or changed important records. | Must | Proposed |
| FR-STAFF-007 | The final role and permission matrix shall be approved by the business owner. | TBC | Open |

## 8.18 Calendar and Reminders

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-CAL-001 | The system should support calendar entries and reminders for renewals, claims, meetings, insurer follow-ups, court dates, deadlines, and payments. | Should | Proposed |
| FR-CAL-002 | Calendar entries should be linkable to relevant business records where applicable. | Should | Proposed |
| FR-CAL-003 | Email and Google Calendar integration details shall be confirmed. | TBC | Open |

## 8.19 Gap Analysis

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-GAP-001 | The system should identify missing KYC and family details. | Should | Proposed |
| FR-GAP-002 | The system should identify missing policy, renewal, and policy-document information. | Should | Proposed |
| FR-GAP-003 | The system should identify missing premium, commission/payment, and claim-document information. | Should | Proposed |
| FR-GAP-004 | The system should identify unresolved portal issues, pending company responses, and unreconciled transactions. | Could | Proposed |
| FR-GAP-005 | Gaps should be viewable by severity, owner, status, and due date. | Should | Proposed |

Gap categories, severity levels, due-date rules, and ownership rules require business approval.

## 8.20 Reports and Analytics

| ID | Requirement | Priority | Status |
|---|---|---|---|
| FR-REP-001 | The system should report client counts, new clients, referrals, retention, and family coverage. | Should | Proposed |
| FR-REP-002 | The system should report policies by insurer, product, category, and status. | Should | Proposed |
| FR-REP-003 | The system should report upcoming, overdue, renewed, and missing renewals. | Must | Proposed; core priority |
| FR-REP-004 | The system should report premium changes and renewal discrepancies. | Must | Proposed |
| FR-REP-005 | The system should report claims, missing documents, status, approvals, and settlements. | Should | Proposed |
| FR-REP-006 | The system should report commission earned, received, pending, and disputed. | Should | Proposed |
| FR-REP-007 | The system should report income, expenses, refunds, borrowing, and outstanding amounts if finance scope is approved. | TBC | Proposed |
| FR-REP-008 | The system should report bank reconciliation and insurer/product performance where data is available. | Could | Proposed |
| FR-REP-009 | The system should support monthly, yearly, and five-year reports where historical data is available. | Should | Proposed |
| FR-REP-010 | Reports should support Excel and/or PDF export as applicable. | Should | Proposed |
| FR-REP-011 | Report definitions, filters, access rules, and dashboard KPIs shall be approved. | TBC | Open |

# 9. Business Rules

The following rules are stated or directly represented in the supplied project overview. Additional rules must be confirmed with the business.

| ID | Business Rule | Status |
|---|---|---|
| BR-001 | A client may hold multiple policies, including multiple policies from the same insurer. | Confirmed |
| BR-002 | A policy may cover multiple family members. | Confirmed |
| BR-003 | A family member may be covered by multiple policies. | Confirmed |
| BR-004 | A person may be a policyholder on one policy and a dependent on another. | Confirmed |
| BR-005 | Family members are individual records linked to a family; a member may later become a primary client. | Confirmed |
| BR-006 | Policy history must be retained when a policy is renewed; prior periods/versions, premiums, dates, coverage, and documents must not be lost. | Confirmed |
| BR-007 | Renewal matching must allow configurable fields. | Proposed |
| BR-008 | Renewal discrepancies should be reviewed and followed up rather than silently ignored. | Proposed |
| BR-009 | Reminders should stop when a policy is marked renewed. | Proposed |
| BR-010 | Insurer portal retrieval is permitted only where authorized and technically feasible. | Confirmed constraint |
| BR-011 | WhatsApp automation depends on an authorized provider, approved templates, and consent/compliance controls. | Confirmed constraint |
| BR-012 | Access to sensitive KYC, medical, financial, and legal records must be restricted by role. | Proposed |
| BR-013 | The system should retain an audit trail for important record changes. | Proposed |

# 10. Data Requirements and Information Model

## 10.1 Core Business Entities

The system is expected to manage the following logical entities. This is a conceptual business information model, not a final database schema.

| Entity | Purpose | Key Relationships / Information |
|---|---|---|
| Client | Represents an individual customer | Contact details, family, referrals, assigned staff, policies, claims, documents, communication |
| Family | Groups related individual records | Family members |
| Family Member | Represents a person within a family | Individual identity details and policyholder/dependent relationships |
| Insurer | Represents an insurance company | Products, portal references, notices, contacts, renewal process |
| Product | Represents an insurer's product | Insurer, category, benefits, exclusions, add-ons, deductibles, co-pay |
| Policy | Represents an insurance policy and its current record | Insurer, product, policyholder, insured members, dates, premium, coverage, status |
| Policy Period / Version | Preserves a policy period and changes over time | Prior and current dates, premium, coverage, documents, endorsements |
| Renewal Import | Represents an imported insurer file/batch | Source file, import time, validation, processing outcome |
| Renewal Match / Discrepancy | Represents a comparison result | Existing record, imported record, difference, owner, status, resolution |
| Claim | Represents a cashless or reimbursement claim | Client, policy, insurer, documents, status, amounts, follow-ups |
| Document | Represents a stored file or record | Category, owner/related record, metadata, version, access restrictions |
| Communication | Records interaction history | Client/policy/claim/renewal/insurer issue, channel, time, outcome |
| Task | Tracks assigned work | Owner, due date, status, related record |
| Commission | Tracks expected and actual commission | Insurer, product, policy, new/renewal, statement, status |
| Financial Transaction | Records income or expense where finance scope is approved | Category, date, amount, reference, reconciliation status |
| Bank Statement Item | Represents an imported bank transaction | Statement, transaction details, matching/reconciliation result |
| Staff User | Represents an authenticated employee | Role, permissions, assignments, activity |
| Audit Event | Records important system activity | Actor, action, affected record, timestamp, relevant change metadata |
| Insurer Notice / Portal Issue | Tracks insurer communications and portal problems | Insurer, related records, attachments, owner, status |

## 10.2 Data Quality Requirements

- Duplicate client and policy records should be detected or flagged.
- Imported data should be validated before it is committed to approved records.
- Missing or incomplete values should be identifiable.
- The system should preserve source/import context for renewal review.
- Historical policy-period information should remain retrievable.
- The business must define the authoritative source for conflicting values.
- Data migration must include verification and business-owner approval.

## 10.3 Sensitive Data

The project overview explicitly identifies KYC, medical, financial, and legal records as sensitive. The system design must apply access restrictions and appropriate security safeguards. Specific data classification, retention, masking, encryption, and deletion requirements require security and business approval.

# 11. Data Migration Requirements

## 11.1 Migration Scope

The proposed migration includes approximately 2,000 client records and relevant existing information, where available:

- Client and family records.
- Policy records.
- Renewal records.
- Documents.
- Claims.
- Commission information.
- Financial records.

## 11.2 Proposed Migration Workflow

**Collect sources → Map fields → Clean data → Detect duplicates and missing information → Validate → Import → Verify → Obtain business-owner approval.**

## 11.3 Migration Requirements

| ID | Requirement | Priority |
|---|---|---|
| MIG-001 | The migration process shall identify source files and source owners. | Must |
| MIG-002 | Source fields shall be mapped to approved target fields before import. | Must |
| MIG-003 | Data shall be checked for duplicates, missing values, and invalid formats. | Must |
| MIG-004 | Migration results and rejected/error records shall be reviewable. | Must |
| MIG-005 | Imported records shall be verified against agreed source totals and sample records. | Must |
| MIG-006 | Business-owner approval shall be obtained before migration is treated as accepted. | Must |
| MIG-007 | Historical migration period and source-file inventory shall be agreed. | TBC |

## 11.4 Migration Decisions Required

- Number and formats of Excel/CSV source files.
- Historical period to migrate.
- Availability and organization of scanned/digital documents.
- Whether email and message history is to be migrated.
- Data-cleaning responsibility.
- Duplicate-resolution authority.
- Migration validation owner.
- Cutover approach and treatment of records changed during migration.

# 12. External Integrations and Dependencies

## 12.1 Insurer Systems

Initial insurer list:

- HDFC ERGO
- LIC
- Niva Bupa
- Care Health

Potential retrieval areas include policy, renewal, notice, document, premium, status, report, payment, and commission information. Each insurer must be assessed individually.

**Dependency:** Documented permission, supported APIs or permitted integration mechanisms, credentials/access arrangements, OTP/2FA behaviour, and insurer-specific terms.

**Constraint:** The system must not promise full portal automation before feasibility and authorization are validated. A staff-assisted fallback is required for workflows that cannot be automated.

## 12.2 WhatsApp

Potential use cases include renewal reminders, manual and bulk communication, bilingual templates, delivery tracking, and follow-up creation.

**Dependencies:** Authorized provider, approved templates where required, consent and compliance controls, provider credentials, delivery-status support, and commercial approval.

## 12.3 Email

Potential use cases include reminders, insurer email history, attachment association, and follow-ups.

**Open decisions:** Email provider, mailbox scope, authorization, send/receive requirements, synchronization behaviour, and retention.

## 12.4 Calendar

Google Calendar integration is mentioned as a possible requirement, but the exact provider and integration details are unconfirmed.

## 12.5 File Import and Export

The system is expected to support Excel/CSV import and Excel/PDF export for applicable workflows. Exact file formats, templates, field mappings, size limits, and export layouts must be agreed.

# 13. Non-Functional Requirements

The project overview proposes the following non-functional characteristics. Numeric thresholds are intentionally left open until the business and technical stakeholders approve them.

| ID | Area | Requirement | Status |
|---|---|---|---|
| NFR-001 | Accessibility | The system should be web-based and support authorized remote access. | Proposed |
| NFR-002 | Responsiveness | The interface should support desktop and mobile screen sizes. | Proposed |
| NFR-003 | Multi-user | The system should support multiple staff users with individual accounts. | Proposed |
| NFR-004 | Language | The system should support English and Hindi. | Proposed |
| NFR-005 | Usability | The interface should be simple to use and support global search and quick Client 360 access. | Proposed |
| NFR-006 | Data storage | The system should use a central database. | Proposed |
| NFR-007 | Hosting | Cloud hosting is preferred; final hosting model is unconfirmed. | Open |
| NFR-008 | Security | The system shall provide secure login and role-based access. | Proposed |
| NFR-009 | Data protection | Sensitive documents and insurer credentials must be protected. | Proposed |
| NFR-010 | Auditability | Important record changes should be traceable through audit history. | Proposed |
| NFR-011 | Backup | Backup and disaster-recovery arrangements shall be provided. | Proposed; targets TBC |
| NFR-012 | Import/export | The system should support agreed Excel/CSV imports and Excel/PDF exports. | Proposed |
| NFR-013 | Performance | Response-time and import-processing targets shall be defined and tested. | TBC |
| NFR-014 | Availability | Availability and maintenance expectations shall be agreed. | TBC |
| NFR-015 | Scalability | The solution should accommodate business growth beyond the current approximate client base. | Proposed |
| NFR-016 | Compatibility | Supported browsers and minimum device requirements shall be agreed. | TBC |
| NFR-017 | Recovery | Recovery time and recovery point objectives shall be agreed. | TBC |
| NFR-018 | Retention | Data and document retention periods shall be defined by the business and applicable obligations. | TBC |

## 13.1 Security Requirements to Be Validated

The following controls are proposed for detailed design and security review:

- Individual user authentication.
- Role-based access control and least-privilege permissions.
- Restricted access to KYC, medical, financial, and legal information.
- Secure handling of insurer credentials; credentials should not be exposed in ordinary application screens or logs.
- Encryption in transit and appropriate protection at rest.
- Secure document storage and access-controlled downloads.
- Audit logging for record creation, modification, upload, and relevant access events.
- Session management and account lifecycle controls.
- Backup protection and restoration testing.
- Secure import validation and file handling.
- Monitoring of failed authentication and suspicious access activity.

Specific standards, encryption algorithms, authentication factors, session timeouts, retention periods, and security testing requirements are TBC.

# 14. Operational Workflows

## 14.1 Client and Policy Onboarding

1. Authorized staff creates or locates a client record.
2. The system checks for potential duplicates.
3. Staff creates or links family-member records.
4. Staff records the relevant policyholder and dependent relationships.
5. Staff uploads and categorizes available KYC and supporting documents.
6. Staff records insurer, product, policy, dates, premium, coverage, and other available policy information.
7. The system links the policy to the appropriate people and documents.
8. The record becomes available in the relevant client and policy views.

Exact mandatory fields and approval steps are TBC.

## 14.2 Renewal Processing

1. Staff obtains renewal data from an authorized insurer source or an approved file.
2. Staff imports the Excel/CSV file.
3. The system validates file structure and data.
4. The system compares imported data with existing policy and historical records using approved matching rules.
5. The system classifies matched records and exceptions.
6. Staff reviews discrepancies, missing records, premium differences, and other changes.
7. Staff assigns follow-up actions where required.
8. Staff records outcomes and approved updates.
9. The system retains prior policy-period information and creates/updates the relevant renewal-period record according to the approved workflow.
10. Reminder and reporting views reflect the resulting status.

## 14.3 Claims Tracking

1. Staff creates a claim record and links it to the relevant client, policy, and insurer.
2. Staff records claim type and available claim details.
3. Staff attaches available documents and checks the required checklist.
4. Staff records submission and status updates.
5. Staff records requests for additional documents and follow-up activity.
6. Staff records approval, rejection, or settlement information when received.

## 14.4 Document Retrieval

1. An authorized user searches using agreed metadata.
2. The system returns only records the user is permitted to access.
3. The user previews or downloads the selected document.
4. Relevant document access or changes are recorded according to the approved audit policy.

## 14.5 Task and Follow-up Management

1. A task is created from a renewal, claim, insurer issue, customer interaction, or manual action.
2. The task is assigned to an authorized staff member.
3. A due date and status are recorded where applicable.
4. Staff updates progress and records the outcome.
5. Management can review pending and overdue work according to permissions.

# 15. Proposed Delivery Phases

The following phases are proposed in the project overview. Final release scope and sequencing require approval.

| Phase | Name | Proposed Focus |
|---|---|---|
| 1 | Core CRM | Clients, families, KYC, documents, insurer/product masters, and policy records |
| 2 | Renewal Operations | Excel import, matching, comparison, discrepancies, staff follow-up, and reminders |
| 3 | Portal Automation | Authorized portal integrations, retrieval, notices, monitoring, and assisted fallback |
| 4 | Claims | Claim records, document checklists, submission tracking, and follow-ups |
| 5 | Finance | Commission, income/expenses, refunds, reconciliation, and financial-year records |
| 6 | Business Intelligence | Staff, strategy/legal records, advanced reporting, historical analytics, and automation |

Renewal operations should receive particular attention because renewal management is identified as a core business priority. Phase boundaries, dependencies, and release acceptance criteria must be confirmed.

# 16. Risks, Constraints, and Mitigations

| ID | Risk / Constraint | Potential Impact | Proposed Mitigation / Response |
|---|---|---|---|
| R-01 | Insurer portal automation may be restricted by API access, OTP/2FA, CAPTCHA, sessions, insurer policies, or technical limitations. | Automation may be unavailable or unreliable. | Conduct insurer-by-insurer feasibility and authorization checks; retain assisted fallback. |
| R-02 | WhatsApp automation requires an approved provider, templates, and consent/compliance controls. | Messaging capability may be delayed or constrained. | Confirm provider, template, consent, opt-out, and delivery requirements before implementation. |
| R-03 | Existing data may contain duplicates, missing values, or inconsistent formats. | Migration and renewal matching may produce inaccurate results. | Profile, clean, validate, and reconcile source data; retain exception reports and owner approval. |
| R-04 | KYC, medical, financial, and legal records are sensitive. | Unauthorized disclosure or misuse could cause significant harm. | Apply least-privilege access, protected storage, audit controls, and security review. |
| R-05 | Finance scope is unclear between financial tracking and full accounting. | Scope expansion, incorrect assumptions, and rework. | Obtain an explicit finance scope decision before detailed design. |
| R-06 | Email and calendar providers are not confirmed. | Integration design and delivery may be delayed. | Confirm providers, access, and synchronization requirements. |
| R-07 | Historical migration scope is unknown. | Migration effort and completeness may be underestimated. | Inventory files and agree historical period, document scope, and validation ownership. |
| R-08 | Staff roles and permission matrix are not finalized. | Users may receive excessive or insufficient access. | Approve role-permission matrix before production use. |
| R-09 | Renewal matching rules and exception handling are not defined. | Incorrect matches or unresolved renewal exceptions. | Agree matching fields, review controls, exception categories, and approval authority. |
| R-10 | Hosting, backup, recovery, and performance targets are not confirmed. | Operational expectations may not be met. | Define measurable non-functional targets before production readiness approval. |

# 17. Assumptions

The following are working assumptions for requirements planning only. They must be validated.

1. The business will nominate an owner or authorized representative to approve requirements and migrated data.
2. The four current employees will require individual user accounts.
3. The initial insurer master will include HDFC ERGO, LIC, Niva Bupa, and Care Health.
4. The current approximate client base is 2,000; actual migration volume may differ after source-file assessment.
5. English and Hindi are the required initial working languages.
6. The system is intended for internal business operations unless customer-facing access is separately approved.
7. Insurer data will be obtained through authorized sources, approved files, or supported integrations.
8. Existing data quality and document availability will vary and must be assessed during discovery.
9. The proposed development phases are planning guidance and not an approved delivery commitment.
10. The proposed role model and suggested policy, claim, and reminder statuses are subject to business approval.

# 18. Dependencies

| ID | Dependency | Required For |
|---|---|---|
| DEP-01 | Business owner and stakeholder availability for discovery and approvals | Requirements validation and scope sign-off |
| DEP-02 | Sample Excel/CSV files from insurers and existing business records | Renewal import, matching, and migration design |
| DEP-03 | Insurer permissions, APIs, or other permitted access mechanisms | Portal retrieval and automation |
| DEP-04 | Approved WhatsApp provider, templates, and consent process | WhatsApp reminders |
| DEP-05 | Email provider and mailbox access approval | Email integration |
| DEP-06 | Calendar provider and integration details | Calendar synchronization |
| DEP-07 | Historical source files and digital document inventory | Data migration |
| DEP-08 | Approved role and permission matrix | Access control implementation |
| DEP-09 | Finance scope and accounting rules | Finance and reconciliation capabilities |
| DEP-10 | Hosting, backup, security, and recovery decisions | Production architecture and operations |
| DEP-11 | Business-approved report definitions and KPIs | Dashboard and reporting acceptance |

# 19. Open Questions and Decisions Required

The following items must be resolved through stakeholder discovery. They are not assumed decisions.

## 19.1 Business and User Management

1. Who is the business owner and final approver for requirements?
2. Are all four employees expected to use the system?
3. What are the actual staff responsibilities?
4. Are the proposed roles (Owner/Admin, Renewal Staff, Claims Staff, Finance Staff, General Staff) suitable?
5. Which records and fields should each role be able to view, create, edit, export, or delete?
6. Is customer or policyholder login required, or is the system strictly internal?

## 19.2 Client, Family, and Policy Data

7. What are the mandatory client and family-member fields?
8. What identifiers should be used for duplicate detection?
9. How should duplicate records be merged or resolved?
10. Which insurance categories beyond health insurance are currently handled?
11. Which policy fields are mandatory for each insurance category?
12. Who can approve policy changes and status overrides?
13. What is the required policy-history and endorsement process?

## 19.3 Renewal Management

14. Can the business provide sample previous-year and current-year insurer renewal files?
15. Are insurer files consistent, or does each insurer use a different format?
16. What are the primary and secondary matching fields?
17. How should changed policy numbers be matched?
18. What should happen when a record has insufficient matching information?
19. Who reviews and approves a match or discrepancy?
20. How should refunds, cancellations, lapses, and incomplete records be handled?
21. Should imported data update records automatically after approval, or should all updates be manual?
22. What import history and audit information must be retained?

## 19.4 Reminders and Communication

23. Is the suggested reminder schedule of 60, 30, 15, 7, and 3 days before expiry, on expiry, and post-expiry approved?
24. Which WhatsApp provider will be used?
25. Are approved WhatsApp templates already available?
26. How will customer consent and opt-out preferences be recorded?
27. Should reminders be sent automatically, manually, or through a combination?
28. What email provider and mailboxes should be connected?
29. Should incoming and outgoing emails be synchronized or only selected emails recorded?
30. Is Google Calendar integration required?

## 19.5 Insurer Portals and Notices

31. Does the business have explicit permission or supported access for each insurer portal integration?
32. Do any insurers provide APIs or downloadable standardized reports?
33. Which insurer data must be retrieved, and at what frequency?
34. How should OTP/2FA and CAPTCHA-dependent sessions be handled?
35. What is the staff-assisted fallback process?
36. Which notices and company documents need to be tracked?

## 19.6 Claims

37. Which claim types are handled in practice?
38. What are the insurer-specific claim document checklists?
39. Are claim statuses different for each insurer?
40. Does the system only track claims, or must it prepare forms or submit information through authorized channels?
41. Who is responsible for claim follow-up and status approval?

## 19.7 Finance and Commission

42. Is the requirement a financial tracker or full accounting software?
43. Which commission statements and formats are received?
44. How are expected commission amounts calculated or sourced?
45. Which bank statement formats must be supported?
46. Is bank reconciliation manual, assisted, or expected to be automated?
47. Which financial years and historical periods are required?
48. What exports does the accountant/CA require?

## 19.8 Documents and Legal Records

49. Which document categories are mandatory?
50. What are the document retention and deletion rules?
51. What file formats and maximum file sizes are required?
52. Is legal case tracking part of the initial release?
53. Is a combined PDF, document index, or both required for legal records?
54. Which users may access legal and medical documents?

## 19.9 Technical and Operational Requirements

55. Is cloud hosting approved, and are there hosting/vendor constraints?
56. What backup frequency and recovery expectations are required?
57. What availability and performance targets should apply?
58. Which browsers and devices must be supported?
59. Is offline access required?
60. What is the expected growth in staff, clients, policies, and document volume?
61. What audit-log retention period is required?
62. Who will administer users, permissions, and master data?

## 19.10 Migration and Acceptance

63. How many source files exist, and who owns each source?
64. How many historical years should be migrated?
65. Are scanned documents organized by client, policy, or another convention?
66. Who will clean and validate existing data?
67. Who will approve migration results?
68. Which reports and dashboard KPIs are mandatory for initial acceptance?
69. What business scenarios and sample records will be used for user acceptance testing?
70. Who will provide final business sign-off?

# 20. Acceptance Criteria and User Acceptance Testing

## 20.1 General Acceptance Principles

A requirement should be considered accepted only when:

- Its agreed behaviour is implemented.
- The relevant user role can perform the permitted action.
- Validation and error behaviour are tested.
- Related data is correctly linked and retrievable.
- Sensitive information is not exposed to unauthorized roles.
- Audit information is recorded where required.
- The business representative has reviewed and approved the outcome.

Detailed test data, thresholds, and sign-off authority must be agreed during test planning.

## 20.2 Proposed Business Acceptance Scenarios

| ID | Scenario | Expected Result |
|---|---|---|
| UAT-001 | Create a client and link family members. | Client and family records are saved and linked correctly. |
| UAT-002 | Associate one policy with multiple family members. | All insured members are linked to the policy. |
| UAT-003 | Associate a family member with multiple policies. | The person is linked to each applicable policy without duplicate person records being required. |
| UAT-004 | Record a person as policyholder on one policy and dependent on another. | Both relationships are represented correctly. |
| UAT-005 | Upload and categorize a KYC or policy document. | An authorized user can retrieve it through the relevant record and unauthorized access is denied. |
| UAT-006 | Import a valid renewal file. | The file is validated and import results are available for review. |
| UAT-007 | Import a file with missing or invalid columns. | The system reports validation errors and does not silently process invalid data. |
| UAT-008 | Compare previous-period policies with current insurer data. | Matching records and exceptions are classified according to approved matching rules. |
| UAT-009 | Review a premium difference or changed policy number. | The discrepancy is visible and can be assigned and tracked. |
| UAT-010 | Complete a policy renewal. | The new policy period is recorded while historical policy information remains retrievable. |
| UAT-011 | Generate a renewal reminder. | The approved template, recipient, schedule, and delivery outcome are recorded as supported by the provider. |
| UAT-012 | Mark a policy as renewed. | Further scheduled renewal reminders for that policy stop according to the approved rule. |
| UAT-013 | Create and update a claim. | Claim details, documents, status, and follow-up history remain linked to the relevant policy and client. |
| UAT-014 | Record expected and received commission. | Commission status and amounts are visible in the relevant record and report. |
| UAT-015 | Restrict access to sensitive records. | Users without the required permission cannot access the protected information. |
| UAT-016 | Review an audit event. | The relevant user and action can be identified in the audit history. |
| UAT-017 | Export an approved report. | The output contains the agreed fields and respects the user's permissions. |
| UAT-018 | Complete migration verification. | Source-to-target totals and agreed sample records are reconciled and approved. |

## 20.3 UAT Sign-Off

The business owner or nominated approver must review the agreed test scenarios, record defects or exceptions, confirm resolution or approved deferral, and provide written acceptance before the relevant release is treated as business-approved.

# 21. Governance and Change Control

- The business owner shall nominate authorized decision-makers for requirements, data, and scope approval.
- Requirements changes after sign-off shall be recorded with a description, reason, impact, priority, and approval.
- Changes affecting insurer integrations, messaging, sensitive data, or finance scope shall receive specific feasibility and risk review.
- Proposed features shall not be treated as committed scope until approved.
- Open questions shall be tracked to closure or explicitly accepted as deferred decisions.
- The BRD shall be version-controlled; material changes shall be recorded in the revision history.

# 22. Constraints and Important Implementation Notes

1. The current client count and staff count are approximate/current business context and should be revalidated before sizing production infrastructure.
2. Insurer portal automation is conditional and must be validated separately for each insurer.
3. WhatsApp automation is conditional on provider approval, templates, and consent/compliance controls.
4. The source brief does not define detailed API contracts, database design, application architecture, hosting vendor, or technology stack.
5. The source brief does not define numeric performance, availability, backup, or disaster-recovery targets.
6. Full accounting scope has not been confirmed.
7. The proposed staff roles and several workflow statuses are suggestions rather than approved business rules.
8. Data migration scope depends on source-file availability, data quality, historical period, and document organization.
9. No automatic policy issuance, underwriting, insurer claim adjudication, or payment processing capability is established by this BRD.
10. All business-critical workflows must retain a controlled manual or staff-assisted path when external integrations are unavailable.

# 23. Glossary

| Term | Definition in This Document |
|---|---|
| BRD | Business Requirements Document |
| CRM | Customer Relationship Management |
| Client 360 | Consolidated view of a client's profile and related business records |
| KYC | Know Your Customer information and supporting identity documents |
| Insurer | Insurance company providing the relevant insurance product or policy |
| Policyholder | Person who holds the insurance policy |
| Insured Member / Dependent | Person covered under a policy |
| Renewal | Continuation or replacement of a policy for a subsequent period, subject to insurer process |
| Policy Period / Version | A retained representation of policy details for a particular period or version |
| Claim | A request made under an insurance policy and tracked by the advisor |
| Commission | Amount expected or received by the advisor in relation to business placed or renewed |
| Reconciliation | Matching recorded transactions against bank or other financial records |
| OTP | One-Time Password |
| 2FA | Two-Factor Authentication |
| UAT | User Acceptance Testing |
| AS-IS | Current business process |
| TO-BE | Proposed future business process |
| TBC | To Be Confirmed |

# 24. Approval and Sign-Off

Approval of this document confirms that the described business context, proposed scope, and requirements are an agreed baseline for the next stage of analysis and delivery. It does not imply that unapproved integrations, external permissions, or open decisions have been resolved.

| Approval Role | Name | Signature / Approval Reference | Date |
|---|---|---|---|
| Business Owner / Client Representative | TBC | TBC | TBC |
| GNT Project / Delivery Lead | TBC | TBC | TBC |
| Business Analyst / Requirements Owner | TBC | TBC | TBC |

## 24.1 Revision History

| Version | Date | Author | Description |
|---|---|---|---|
| 1.0 | 23 November 2026 | GNT — Business Analysis / Project Documentation | Initial BRD draft prepared from the supplied project overview; open decisions explicitly identified. |

---

## Appendix A — Source Basis

This BRD is grounded in the supplied seven-page document titled **“Insurance Advisor CRM & Business Management System — Project Overview & Developer BRD Preparation Brief.”**

The source document provides the business profile, current problems, objectives, proposed modules, client/family/policy relationships, policy lifecycle, renewal requirements, reminders, insurer portal considerations, claims, finance and commission, documents and legal records, staff and tasks, communications, gap analysis, reporting, migration, non-functional considerations, proposed delivery phases, risks, open questions, and developer instructions.

Where the source identifies a capability as proposed, suggested, dependent, or requiring confirmation, this BRD retains that qualification. Detailed decisions not supported by the source are marked TBC rather than invented.

## Appendix B — Items Requiring Priority Discovery

The following items should be addressed early because they materially affect scope, architecture, delivery estimates, or operational risk:

1. Obtain representative insurer renewal files and agree the renewal matching rules.
2. Confirm how renewal discrepancies are reviewed, assigned, approved, and resolved.
3. Confirm the four staff members' responsibilities and approve the role-permission matrix.
4. Assess insurer-by-insurer portal/API access and permitted automation methods.
5. Confirm the WhatsApp provider, template approval, and consent process.
6. Decide whether finance is a financial tracker or a full accounting capability.
7. Inventory existing client, policy, renewal, and document sources for migration.
8. Agree historical migration period and data-validation ownership.
9. Confirm email and calendar integration requirements.
10. Approve measurable non-functional targets, backup, recovery, and hosting decisions.

**End of Document**
