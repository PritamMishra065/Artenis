import logging
import functools
import jwt as pyjwt
from flask import request, jsonify, g
from models.user import User
from utils.token_utils import decode_token

logger = logging.getLogger(__name__)


def require_auth(f):
    """
    Decorator: validates Bearer JWT in Authorization header.
    Sets g.current_user on success.
    """
    @functools.wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({
                "error": "unauthorized",
                "message": "Missing or invalid Authorization header. Expected: Bearer <token>"
            }), 401

        token = auth_header.split(" ", 1)[1].strip()
        if not token:
            return jsonify({
                "error": "unauthorized",
                "message": "Token is empty"
            }), 401

        try:
            payload = decode_token(token)
        except pyjwt.ExpiredSignatureError:
            return jsonify({
                "error": "token_expired",
                "message": "Access token has expired. Please refresh."
            }), 401
        except pyjwt.InvalidTokenError as e:
            logger.warning(f"Invalid token attempt: {e}")
            return jsonify({
                "error": "invalid_token",
                "message": "Token is invalid or tampered."
            }), 401

        if payload.get("type") != "access":
            return jsonify({
                "error": "wrong_token_type",
                "message": "Expected an access token, got a different type."
            }), 401

        user = User.query.get(payload["sub"])
        if not user:
            return jsonify({
                "error": "user_not_found",
                "message": "User associated with this token no longer exists."
            }), 401

        g.current_user = user
        return f(*args, **kwargs)

    return decorated
