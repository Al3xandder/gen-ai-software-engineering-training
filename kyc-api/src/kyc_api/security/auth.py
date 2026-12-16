"""JWT issuance/validation and the request-level authorization dependency."""

from __future__ import annotations

import time
import uuid
from dataclasses import dataclass
from typing import Annotated

import jwt
from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from kyc_api.config import Settings
from kyc_api.errors import ApiError, forbidden, unauthorized
from kyc_api.security.passwords import verify_password
from kyc_api.security.roles import Permission, Role, is_allowed


@dataclass(frozen=True)
class StaffUser:
    username: str
    role: Role
    password_hash: str


@dataclass(frozen=True)
class Principal:
    username: str
    role: Role


class UserDirectory:
    """Staff identities. Loaded from configuration; no customer self-service."""

    def __init__(self, users: list[StaffUser] | None = None) -> None:
        self._users = {u.username: u for u in users or []}

    def add(self, user: StaffUser) -> None:
        self._users[user.username] = user

    def authenticate(self, username: str, password: str) -> StaffUser | None:
        user = self._users.get(username)
        if user is None or not verify_password(password, user.password_hash):
            return None
        return user


class TokenService:
    def __init__(self, settings: Settings) -> None:
        self._s = settings

    def issue(self, user: StaffUser) -> tuple[str, int]:
        now = int(time.time())
        ttl = self._s.token_ttl_seconds
        claims = {
            "sub": user.username,
            "role": user.role.value,
            "iat": now,
            "nbf": now,
            "exp": now + ttl,
            "iss": self._s.jwt_issuer,
            "aud": self._s.jwt_audience,
            "jti": str(uuid.uuid4()),
        }
        return jwt.encode(claims, self._s.jwt_secret, algorithm=self._s.jwt_algorithm), ttl

    def decode(self, token: str) -> Principal:
        try:
            claims = jwt.decode(
                token,
                self._s.jwt_secret,
                algorithms=[self._s.jwt_algorithm],
                audience=self._s.jwt_audience,
                issuer=self._s.jwt_issuer,
                options={"require": ["exp", "iat", "sub", "role", "iss", "aud"]},
            )
            return Principal(username=str(claims["sub"]), role=Role(claims["role"]))
        except (jwt.PyJWTError, ValueError, KeyError) as exc:
            raise unauthorized() from exc


_bearer = HTTPBearer(auto_error=False)


def get_principal(
    request: Request,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> Principal:
    container = request.app.state.container
    if creds is None or creds.scheme.lower() != "bearer":
        container.audit.record(
            actor="anonymous", role=None, action=_action_name(request),
            target_type="endpoint", target_id=request.url.path, outcome="denied",
            details={"reason": "missing_or_invalid_credentials"},
        )
        raise unauthorized()
    try:
        principal: Principal = container.tokens.decode(creds.credentials)
    except ApiError:
        container.audit.record(
            actor="anonymous", role=None, action=_action_name(request),
            target_type="endpoint", target_id=request.url.path, outcome="denied",
            details={"reason": "invalid_or_expired_token"},
        )
        raise
    request.state.principal = principal
    return principal


def _action_name(request: Request) -> str:
    return f"{request.method} {request.scope.get('route').path if request.scope.get('route') else request.url.path}"  # noqa: E501


def require(permission: Permission):  # type: ignore[no-untyped-def]
    """FastAPI dependency factory enforcing an explicit permission grant."""

    def _dep(
        request: Request, principal: Annotated[Principal, Depends(get_principal)]
    ) -> Principal:
        if not is_allowed(principal.role, permission):
            request.app.state.container.audit.record(
                actor=principal.username, role=principal.role.value,
                action=permission.value, target_type="endpoint",
                target_id=request.url.path, outcome="denied",
                details={"reason": "role_not_permitted"},
            )
            raise forbidden()
        return principal

    return _dep
