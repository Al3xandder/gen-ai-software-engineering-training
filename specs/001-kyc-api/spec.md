# Feature Specification: KYC API

**Feature Branch**: `001-kyc-api`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "KYC API: a banking-grade Know Your Customer API with an API contract as the source of truth. Validate customer data, verify identity documents, and run compliance checks for banking onboarding. Customer onboarding and lookup; document upload and verification (passport, license, utility bills; mock OCR and authenticity checks); KYC verification workflow; compliance screening (sanctions OFAC/EU/UN, PEP, AML risk scoring, compliance reports); token-based authentication with role-based access, audit logging, and GDPR/CCPA-aware PII handling; full audit trails; exact decimal handling for monetary values. Deliverables: API contract, working service, compliance and document modules, auth layer, integration and contract tests, API docs."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Onboard and look up a customer (Priority: P1)

An onboarding officer submits a new customer's personal details. The system validates the data, stores the customer with a unique identifier and an initial "pending" KYC status, and lets authorized staff retrieve the customer record later.

**Why this priority**: Every other capability depends on a customer record existing. On its own it gives a usable intake and lookup service.

**Independent Test**: Create a customer with valid data, retrieve it by identifier, and confirm invalid submissions are rejected with clear errors.

**Acceptance Scenarios**:

1. **Given** an authenticated onboarding officer, **When** they submit complete and valid customer details, **Then** a customer is created with a unique ID and status "pending".
2. **Given** a submission with missing or malformed fields (e.g., invalid date of birth, bad email), **When** it is submitted, **Then** it is rejected with field-level error details and nothing is stored.
3. **Given** an existing customer, **When** an authorized user requests it by ID, **Then** the record is returned with sensitive fields masked according to the caller's role.
4. **Given** an unknown customer ID, **When** it is requested, **Then** a "not found" response is returned.
5. **Given** a submission that duplicates an existing customer's identity, **When** it is submitted, **Then** the system flags the duplicate instead of silently creating a second record.

---

### User Story 2 - Upload and verify identity documents (Priority: P2)

A customer or officer uploads identity documents (passport, driving license, utility bill) for a customer. The system extracts the key fields using simulated OCR, runs simulated authenticity checks, and records a per-document verification result.

**Why this priority**: Document verification is the core evidence needed to approve a customer.

**Independent Test**: Upload each supported document type for an existing customer and confirm extracted data, authenticity result, and status are recorded and retrievable.

**Acceptance Scenarios**:

1. **Given** an existing customer, **When** a supported document of an allowed format and size is uploaded, **Then** it is stored, linked to the customer, and its extracted fields and authenticity result are available.
2. **Given** an unsupported type, unreadable file, or oversized file, **When** it is uploaded, **Then** it is rejected with a clear reason.
3. **Given** a document whose extracted name or date of birth conflicts with the customer record, **When** verification runs, **Then** the document is marked as mismatched with the discrepancy listed.
4. **Given** an expired identity document, **When** verification runs, **Then** it is marked failed with reason "expired".
5. **Given** a document that fails authenticity checks, **When** verification runs, **Then** it is marked suspicious and flagged for manual review.

---

### User Story 3 - Run the KYC verification workflow (Priority: P3)

A compliance analyst triggers verification for a customer. The system combines document results and compliance screening into one decision: approved, rejected, or manual review, with reasons.

**Why this priority**: It delivers the end-to-end onboarding decision but needs stories 1, 2 and 4.

**Independent Test**: Trigger verification for customers in clean, failing-document, and high-risk states and confirm the resulting status and reasons.

**Acceptance Scenarios**:

1. **Given** a customer with all required documents verified and a clean screening, **When** verification is triggered, **Then** status becomes "approved" with a recorded decision and timestamp.
2. **Given** a customer missing required documents, **When** verification is triggered, **Then** it is not approved and the missing items are listed.
3. **Given** a customer with a sanctions match or high risk score, **When** verification is triggered, **Then** status is "rejected" or "manual review" per policy, with reasons.
4. **Given** a customer already decided, **When** verification is re-triggered, **Then** the new decision is recorded and the earlier decision stays in history.

---

### User Story 4 - Compliance screening and reporting (Priority: P3)

A compliance officer screens a customer against sanctions lists (OFAC, EU, UN) and politically exposed person (PEP) lists, receives an AML risk score, and generates a compliance report.

**Why this priority**: Screening is a regulatory necessity and feeds the verification decision; it can be exercised independently.

**Independent Test**: Screen known matching, near-matching, and clean customers; confirm hits, risk score, and report contents.

**Acceptance Scenarios**:

1. **Given** a customer whose name matches a sanctions list entry, **When** screening runs, **Then** the match is reported with list name, matched entry, and match confidence.
2. **Given** a customer who is a PEP, **When** screening runs, **Then** the PEP flag is recorded and the risk score is raised.
3. **Given** screening completes, **When** results are read, **Then** an AML risk score and risk tier (low/medium/high) with contributing factors are returned.
4. **Given** a screened customer, **When** a compliance report is requested, **Then** it summarizes identity, documents, screening hits, risk, and decision history.
5. **Given** a customer with a possible but uncertain match, **When** screening runs, **Then** the result is flagged for human review rather than auto-cleared.

---

### User Story 5 - Secure, audited, privacy-aware access (Priority: P2)

Staff sign in and can only perform actions allowed for their role. Every access or change to customer data is recorded, and personal data is handled to satisfy privacy rules.

**Why this priority**: For a banking system this is a prerequisite for any real use, so it applies across all stories.

**Independent Test**: Call each capability with each role and with invalid or expired credentials; confirm allow/deny outcomes and audit entries.

**Acceptance Scenarios**:

1. **Given** a request without valid credentials, **When** any protected capability is called, **Then** access is denied.
2. **Given** a user whose role lacks permission (e.g., an onboarding officer requesting compliance reports), **When** they attempt it, **Then** access is denied and the attempt is logged.
3. **Given** any create, read, verify, or screening action, **When** it occurs, **Then** an immutable audit entry records who, what, when, and outcome.
4. **Given** a customer's request to access or delete their personal data, **When** an authorized admin processes it, **Then** data is exported or erased/anonymized, except records the law requires retaining, and the action is audited.
5. **Given** audit logs and error messages, **When** inspected, **Then** they never contain full sensitive identifiers in clear text.

---

### Edge Cases

- Duplicate submissions of the same customer or the same document.
- Names with diacritics, transliterations, or multiple spellings affecting sanctions matching.
- Documents that are blurry, partially visible, or in an unexpected language.
- Screening lists being stale or unavailable at screening time.
- Concurrent verification requests for the same customer.
- Customers under the legal onboarding age.
- Monetary or risk-threshold values at exact boundary amounts (no rounding errors).
- Data-erasure request for a customer under an active compliance hold.
- Expired credentials during a multi-step workflow.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST allow authorized users to create a customer with validated personal details and assign a unique identifier and initial "pending" status.
- **FR-002**: System MUST reject invalid customer data with field-level error messages and store nothing.
- **FR-003**: System MUST allow authorized users to retrieve a customer by identifier and MUST return "not found" for unknown identifiers.
- **FR-004**: System MUST detect and flag probable duplicate customers.
- **FR-005**: System MUST accept uploads of passport, driving license, and utility bill documents, restricted to allowed formats and a maximum size.
- **FR-006**: System MUST extract key fields from uploaded documents using simulated OCR and expose them with a confidence value.
- **FR-007**: System MUST perform simulated authenticity checks and record a result of authentic, suspicious, or failed per document.
- **FR-008**: System MUST compare document data with the customer record, detect expiry, and report discrepancies.
- **FR-009**: System MUST provide a verification workflow that returns approved, rejected, or manual review, with reasons and timestamp.
- **FR-010**: System MUST keep a full history of verification decisions per customer.
- **FR-011**: System MUST screen customers against OFAC, EU, and UN sanctions lists and report each match with list, entry, and confidence.
- **FR-012**: System MUST screen customers against PEP lists and record PEP status.
- **FR-013**: System MUST compute an AML risk score and tier with the contributing factors listed.
- **FR-014**: System MUST generate a compliance report per customer covering identity, documents, screening, risk, and decisions.
- **FR-015**: System MUST authenticate every request using expiring tokens and MUST deny unauthenticated access.
- **FR-016**: System MUST enforce role-based permissions (at minimum: onboarding officer, compliance analyst, auditor, administrator) on every capability.
- **FR-017**: System MUST write an immutable audit entry for every data access, change, decision, and denied attempt.
- **FR-018**: System MUST mask or protect PII in responses, logs, and errors according to the caller's role.
- **FR-019**: System MUST support data-subject access and erasure/anonymization requests while honoring legally required retention.
- **FR-020**: System MUST handle all monetary and threshold values with exact decimal precision.
- **FR-021**: System MUST publish a machine-readable API contract that is the authoritative definition of all capabilities, and behavior MUST conform to it.
- **FR-022**: System MUST return consistent, non-leaking error responses for all failure cases.

### Key Entities *(include if feature involves data)*

- **Customer**: Person being onboarded; personal details, contact info, nationality, KYC status, risk tier, timestamps.
- **Document**: Identity or address proof linked to a customer; type, upload metadata, extracted fields, authenticity result, verification status.
- **Verification Decision**: Outcome of a KYC workflow run; status, reasons, decider, timestamp; one customer has many over time.
- **Screening Result**: Sanctions and PEP check outcome; lists checked, matches, confidence, run time.
- **Risk Assessment**: AML score, tier, and contributing factors for a customer.
- **Compliance Report**: Consolidated snapshot of a customer's KYC and compliance state at a point in time.
- **User / Role**: Staff identity and permissions governing access.
- **Audit Entry**: Immutable record of who did what, when, to which record, with what outcome.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An officer can onboard a customer and see the created record in under 1 minute.
- **SC-002**: A document's verification result is available within 10 seconds of upload in 95% of cases.
- **SC-003**: A full KYC verification decision is returned within 30 seconds for 95% of customers with complete documents.
- **SC-004**: 100% of known test sanctions and PEP matches are detected, and no more than 5% of clean test customers are falsely flagged.
- **SC-005**: 100% of data access, changes, decisions, and denied attempts appear in the audit trail with who, what, and when.
- **SC-006**: 0 instances of unauthorized role actions succeed in role-permission testing.
- **SC-007**: 0 occurrences of full sensitive identifiers in logs or error responses during review.
- **SC-008**: 100% of described API behaviors pass automated conformance testing against the published contract.
- **SC-009**: Data-subject access and erasure requests are completed within the legally required timeframe (30 days or less).

## Assumptions

- Sanctions, PEP, OCR, and authenticity checks use simulated or mock data sources for this version; real provider integration is out of scope.
- Users are internal bank staff; there is no customer self-service portal in this version.
- Roles: onboarding officer, compliance analyst, auditor (read-only), administrator.
- Supported document formats are common image and PDF types, with a reasonable size limit (assumed 10 MB).
- Risk tiers and approval/rejection thresholds follow configurable industry-standard defaults.
- Audit records are retained for a regulatory period (assumed 5 years or longer) and are not editable.
- Requested technology and standards (Python 3.12+, FastAPI, OpenAPI 3.1, Pydantic, JWT, Decimal, PEP 8, Schemathesis) are implementation constraints to be applied in the planning phase.
- Deliverables include the API contract, service, compliance and document modules, auth layer, integration and contract tests, and API documentation.
