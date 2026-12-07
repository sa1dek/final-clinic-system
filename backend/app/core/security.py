from datetime import datetime, timedelta, timezone
from typing import Any, Union
import jwt
from pwdlib import PasswordHash
from app.config.settings import settings

# Initialize password hasher (Argon2)
password_hash = PasswordHash.recommended()


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a hashed one."""
    return password_hash.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password using Argon2."""
    return password_hash.hash(password)


def create_access_token(
    subject: Union[str, Any], tenant_id: Union[str, None], is_super_admin: bool
) -> str:
    """
    Create a JWT access token.
    Includes user_id (subject), tenant_id, and is_super_admin flag.
    """
    if not settings.JWT_SECRET:
        raise RuntimeError("JWT_SECRET must be configured before issuing tokens")

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )

    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "tenant_id": str(tenant_id) if tenant_id else None,
        "is_super_admin": is_super_admin,
    }

    encoded_jwt = jwt.encode(
        to_encode, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM
    )
    return encoded_jwt


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    if not settings.JWT_SECRET:
        return {}
    try:
        decoded_token = jwt.decode(
            token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM]
        )
        return decoded_token
    except jwt.PyJWTError:
        return {}
