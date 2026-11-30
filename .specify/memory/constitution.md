# KYC API Constitution

## Core Principles

### I. Contract-First (NON-NEGOTIABLE)
The OpenAPI 3.1 specification is the single source of truth for every endpoint, schema, status code, and error shape. Contract changes MUST be made in the spec first; implementation MUST conform to it. Schemathesis contract tests MUST pass in CI before any change is merged.

### II. Typed Python Stack
The service MUST use Python 3.12+, FastAPI, and Pydantic for all input and output validation. Code MUST follow PEP 8 and be enforced by a linter and formatter in CI. Unvalidated data MUST NOT cross an API boundary.

### III. Exact Decimal Arithmetic
All monetary amounts, risk-score thresholds, and limits MUST use `decimal.Decimal` and be serialized as strings or exact decimals. `float` MUST NOT be used for these values. Rounding rules MUST be explicit and tested at boundary values.

### IV. Secure by Default
Every endpoint MUST require a valid, expiring JWT and enforce role-based authorization. Access is denied unless a role is explicitly granted. Secrets MUST come from configuration, never from source code.

### V. Immutable Audit Trail
Every data access, change, verification decision, screening run, and denied attempt MUST produce an append-only audit entry recording actor, action, target, time, and outcome. Audit entries MUST NOT be modified or deleted through the API.

### VI. Privacy by Design (GDPR/CCPA)
PII MUST be masked in responses according to caller role and MUST NOT appear in logs, audit payloads, or error messages. The system MUST support data-subject access and erasure or anonymization, honoring legally required retention periods, with retention rules documented.

### VII. Test-First
Integration tests and contract tests MUST be written before or alongside implementation and MUST fail before the feature is built. A feature is not done until its acceptance scenarios from the spec are covered by passing automated tests.

### VIII. Replaceable External Providers
OCR, document authenticity, sanctions (OFAC, EU, UN), and PEP checks MUST sit behind defined interfaces. Mock implementations are used in this version; swapping in real providers MUST NOT require changes to business logic or the API contract.

### IX. Consistent, Non-Leaking Errors
All failures MUST return one documented error format with stable codes. Errors MUST NOT expose stack traces, internal identifiers, or PII, and unauthorized and not-found responses MUST NOT reveal whether protected records exist.

### X. Simplicity and Documented Decisions
Choose the simplest design that satisfies the spec. Any added complexity or deviation from this constitution MUST be justified in writing in the plan. Significant decisions MUST be recorded alongside the feature's design documents.

## Compliance and Technical Constraints

- Compliance data (sanctions lists, PEP lists) MUST carry a version or timestamp so screening results are reproducible.
- Verification decisions MUST be explainable: each outcome lists its reasons.
- API documentation MUST be generated from or validated against the OpenAPI spec.
- Dependencies MUST be pinned and reviewed; known-vulnerable packages MUST NOT ship.

## Development Workflow and Quality Gates

- Every change goes through review, and reviewers MUST verify compliance with this constitution.
- CI gates: lint and format, type checks, unit and integration tests, Schemathesis contract tests.
- Feature work follows the Spec Kit flow: specify, plan, tasks, implement, each stored under `specs/`.
- A change touching authentication, authorization, audit, or PII handling requires a dedicated security review.

## Governance

This constitution supersedes other project practices. Amendments require a written proposal, reviewer approval, and a migration plan for affected code or specs. Versioning follows semantic versioning: MAJOR for removed or redefined principles, MINOR for added or materially expanded principles, PATCH for clarifications. Compliance is checked in every pull request and reviewed at each feature plan.

**Version**: 1.0.0 | **Ratified**: 2026-11-30 | **Last Amended**: 2026-11-30
