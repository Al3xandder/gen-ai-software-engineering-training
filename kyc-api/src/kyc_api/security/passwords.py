"""PBKDF2-SHA256 password hashing (stdlib only).

Format: ``pbkdf2_sha256$<iterations>$<salt-hex>$<hash-hex>``.
Run ``python -m kyc_api.security.passwords`` to hash a password for the users file.
"""

from __future__ import annotations

import getpass
import hashlib
import hmac
import secrets

_ALGO = "pbkdf2_sha256"
_ITERATIONS = 600_000


def hash_password(password: str, *, iterations: int = _ITERATIONS) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, iterations)
    return f"{_ALGO}${iterations}${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algo, iterations, salt_hex, digest_hex = encoded.split("$")
        if algo != _ALGO:
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt_hex), int(iterations)
        )
    except ValueError:
        return False
    return hmac.compare_digest(digest.hex(), digest_hex)


if __name__ == "__main__":  # pragma: no cover
    print(hash_password(getpass.getpass("Password: ")))
