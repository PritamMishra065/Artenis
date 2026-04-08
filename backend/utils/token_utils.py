import os
import jwt
import hashlib
import secrets
import logging
from datetime import datetime, timedelta
from flask import current_app

logger = logging.getLogger(__name__)


def generate_state_token():
    """Generate a cryptographically secure CSRF state token."""
    return secrets.token_urlsafe(32)


def verify_state_token(stored: str, received: str) -> bool:
    """Constant-time comparison to prevent timing attacks."""
    if not stored or not received:
        return False
    return secrets.compare_digest(stored, received)


def create_access_token(user_id: int) -> str:
    """Create a short-lived JWT access token."""
    payload = {
        "sub": user_id,
        "type": "access",
        "iat": datetime.utcnow(),
        "exp": datetime.utcnow() + timedelta(
            minutes=current_app.config["JWT_ACCESS_TOKEN_EXPIRY_MINUTES"]
        ),
    }
    return jwt.encode(
        payload,
        current_app.config["SECRET_KEY"],
        algorithm=current_app.config["JWT_ALGORITHM"],
    )


def create_refresh_token(user_id: int) -> str:
    """Create a long-lived JWT refresh token."""
    payload = {
        "sub": user_id,
        "type": "refresh",
        "iat": datetime.utcnow(),
        "exp": datetime.utcnow() + timedelta(
            days=current_app.config["JWT_REFRESH_TOKEN_EXPIRY_DAYS"]
        ),
    }
    return jwt.encode(
        payload,
        current_app.config["SECRET_KEY"],
        algorithm=current_app.config["JWT_ALGORITHM"],
    )


def decode_token(token: str) -> dict:
    """
    Decode and validate a JWT token.
    Returns decoded payload or raises jwt exceptions.
    """
    return jwt.decode(
        token,
        current_app.config["SECRET_KEY"],
        algorithms=[current_app.config["JWT_ALGORITHM"]],
    )
