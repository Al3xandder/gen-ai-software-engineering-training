Project: KYC API
A banking-grade Know Your Customer (KYC) API built with FastAPI and OpenAPI 3.1 as the source of truth.

Purpose: Validate customer data, verify identity documents, and run compliance checks for banking onboarding.

Core capabilities:

Customer onboarding and lookup (POST/GET /customers)
Document upload and verification (passport, license, utility bills; mock OCR and authenticity checks)
KYC verification workflow (POST /customers/{id}/verify)
Compliance screening: sanctions (OFAC, EU, UN), PEP, AML risk scoring, and compliance reports
JWT auth with role-based access, audit logging, and GDPR/CCPA-aware PII handling
Stack & standards: Python 3.12+, Pydantic, JWT, Decimal for money, PEP 8, full audit trails.

Deliverables: OpenAPI spec, FastAPI app, compliance/document modules, auth layer, integration + Schemathesis contract tests, and API docs.