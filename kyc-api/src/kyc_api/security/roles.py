"""Roles and the explicit permission grants (deny unless granted)."""

from __future__ import annotations

from enum import StrEnum


class Role(StrEnum):
    ONBOARDING_OFFICER = "onboarding_officer"
    COMPLIANCE_ANALYST = "compliance_analyst"
    AUDITOR = "auditor"
    ADMINISTRATOR = "administrator"


class Permission(StrEnum):
    CUSTOMER_CREATE = "customer:create"
    CUSTOMER_READ = "customer:read"
    DOCUMENT_UPLOAD = "document:upload"
    DOCUMENT_READ = "document:read"
    SCREENING_RUN = "screening:run"
    SCREENING_READ = "screening:read"
    VERIFICATION_RUN = "verification:run"
    VERIFICATION_READ = "verification:read"
    REPORT_READ = "report:read"
    AUDIT_READ = "audit:read"
    PRIVACY_EXPORT = "privacy:export"
    PRIVACY_ERASE = "privacy:erase"


_O = Role.ONBOARDING_OFFICER
_C = Role.COMPLIANCE_ANALYST
_A = Role.AUDITOR
_ADM = Role.ADMINISTRATOR

GRANTS: dict[Permission, frozenset[Role]] = {
    Permission.CUSTOMER_CREATE: frozenset({_O, _ADM}),
    Permission.CUSTOMER_READ: frozenset({_O, _C, _A, _ADM}),
    Permission.DOCUMENT_UPLOAD: frozenset({_O, _ADM}),
    Permission.DOCUMENT_READ: frozenset({_O, _C, _A, _ADM}),
    Permission.SCREENING_RUN: frozenset({_C, _ADM}),
    Permission.SCREENING_READ: frozenset({_C, _A, _ADM}),
    Permission.VERIFICATION_RUN: frozenset({_C, _ADM}),
    Permission.VERIFICATION_READ: frozenset({_C, _A, _ADM}),
    Permission.REPORT_READ: frozenset({_C, _A, _ADM}),
    Permission.AUDIT_READ: frozenset({_A, _ADM}),
    Permission.PRIVACY_EXPORT: frozenset({_ADM}),
    Permission.PRIVACY_ERASE: frozenset({_ADM}),
}


def is_allowed(role: Role, permission: Permission) -> bool:
    return role in GRANTS.get(permission, frozenset())
