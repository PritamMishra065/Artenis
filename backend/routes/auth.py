import logging
import requests
import jwt as pyjwt
from datetime import datetime
from flask import Blueprint, redirect, request, jsonify, current_app, session, g
from extensions import db
from middleware.auth_middleware import require_auth
from models.user import User
from utils.token_utils import (
    generate_state_token,
    verify_state_token,
    create_access_token,
    create_refresh_token,
    decode_token,
)

logger = logging.getLogger(__name__)
auth_bp = Blueprint("auth", __name__)


# ─────────────────────────────────────────────────────────────────────────────
# STEP 1 — Redirect user to GitHub's OAuth authorization page
# ─────────────────────────────────────────────────────────────────────────────
@auth_bp.route("/github/login", methods=["GET"])
def github_login():
    """
    Initiates the GitHub OAuth flow.
    Generates a state token (CSRF protection) and redirects to GitHub.
    """
    state = generate_state_token()
    session["oauth_state"] = state          # store for callback verification

    params = {
        "client_id": current_app.config["GITHUB_CLIENT_ID"],
        "scope": current_app.config["GITHUB_SCOPE"],
        "state": state,
        "allow_signup": "true",
    }

    auth_url = current_app.config["GITHUB_AUTHORIZE_URL"]
    query_string = "&".join(f"{k}={v}" for k, v in params.items())
    return redirect(f"{auth_url}?{query_string}")


# ─────────────────────────────────────────────────────────────────────────────
# STEP 2 — GitHub redirects back here with ?code=... &state=...
# ─────────────────────────────────────────────────────────────────────────────
@auth_bp.route("/github/callback", methods=["GET"])
@auth_bp.route("/callback", methods=["GET"])
def github_callback():
    """
    Handles GitHub's redirect after user authorizes.
    - Verifies state (CSRF)
    - Exchanges code for GitHub access token
    - Fetches user profile from GitHub API
    - Creates/updates user in DB
    - Returns our own JWT access + refresh tokens
    """
    error = request.args.get("error")
    error_description = request.args.get("error_description", "")

    # ── User denied access ──────────────────────────────────────────────────
    if error == "access_denied":
        logger.warning("User denied GitHub OAuth access.")
        return redirect("http://localhost:5173?error=access_denied&message=You+denied+access+to+GitHub")

    if error:
        logger.error(f"GitHub OAuth error: {error} — {error_description}")
        return redirect(f"http://localhost:5173?error=oauth_error&message={error_description}")

    # ── CSRF state verification ─────────────────────────────────────────────
    received_state = request.args.get("state", "")
    stored_state = session.pop("oauth_state", None)

    if not verify_state_token(stored_state, received_state):
        logger.warning("OAuth state mismatch — possible CSRF attack.")
        return redirect("http://localhost:5173?error=state_mismatch&message=Security+verification+failed")

    code = request.args.get("code", "")
    if not code:
        logger.error("No code parameter in OAuth callback.")
        return redirect("http://localhost:5173?error=no_code&message=Authorization+code+missing")

    # ── Exchange code for GitHub access token ───────────────────────────────
    try:
        token_response = requests.post(
            current_app.config["GITHUB_TOKEN_URL"],
            headers={"Accept": "application/json"},
            data={
                "client_id": current_app.config["GITHUB_CLIENT_ID"],
                "client_secret": current_app.config["GITHUB_CLIENT_SECRET"],
                "code": code,
            },
            timeout=10,
        )
        token_response.raise_for_status()
    except requests.exceptions.Timeout:
        logger.error("GitHub token exchange timed out.")
        return redirect("http://localhost:5173?error=timeout&message=GitHub+server+timeout")
    except requests.exceptions.RequestException as e:
        logger.error(f"GitHub token exchange failed: {e}")
        return redirect("http://localhost:5173?error=token_exchange_failed&message=Could+not+reach+GitHub")

    token_data = token_response.json()

    if "error" in token_data:
        logger.error(f"GitHub token error: {token_data}")
        return redirect(f"http://localhost:5173?error=token_error&message={token_data.get('error_description', 'Token error')}")

    github_access_token = token_data.get("access_token")
    # Note: GitHub currently issues long-lived tokens (no refresh tokens for standard OAuth Apps).
    # If using GitHub Apps or device flow, refresh_token may be present.
    github_refresh_token = token_data.get("refresh_token")  # may be None

    if not github_access_token:
        logger.error("No access_token in GitHub response.")
        return redirect("http://localhost:5173?error=no_access_token&message=Failed+to+get+access+token")

    # ── Fetch GitHub user profile ───────────────────────────────────────────
    try:
        profile_response = requests.get(
            f"{current_app.config['GITHUB_API_BASE']}/user",
            headers={
                "Authorization": f"Bearer {github_access_token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            timeout=10,
        )
        profile_response.raise_for_status()
    except requests.exceptions.Timeout:
        return redirect("http://localhost:5173?error=profile_timeout&message=Fetching+GitHub+profile+timed+out")
    except requests.exceptions.RequestException as e:
        logger.error(f"GitHub profile fetch failed: {e}")
        return redirect("http://localhost:5173?error=profile_fetch_failed&message=Could+not+fetch+GitHub+profile")

    if profile_response.status_code == 401:
        return redirect("http://localhost:5173?error=invalid_token&message=GitHub+access+token+is+invalid")

    github_user = profile_response.json()

    # ── Upsert user in database ─────────────────────────────────────────────
    try:
        user = User.query.filter_by(github_id=github_user["id"]).first()

        if user:
            # Update existing user
            user.github_login = github_user.get("login", user.github_login)
            user.github_name = github_user.get("name")
            user.github_email = github_user.get("email")
            user.github_avatar_url = github_user.get("avatar_url")
            user.github_bio = github_user.get("bio")
            user.github_company = github_user.get("company")
            user.github_location = github_user.get("location")
            user.github_public_repos = github_user.get("public_repos", 0)
            user.github_followers = github_user.get("followers", 0)
            user.github_following = github_user.get("following", 0)
            user.github_html_url = github_user.get("html_url")
            user.github_access_token = github_access_token
            user.github_refresh_token = github_refresh_token
            user.last_login_at = datetime.utcnow()
        else:
            # Create new user
            user = User(
                github_id=github_user["id"],
                github_login=github_user.get("login"),
                github_name=github_user.get("name"),
                github_email=github_user.get("email"),
                github_avatar_url=github_user.get("avatar_url"),
                github_bio=github_user.get("bio"),
                github_company=github_user.get("company"),
                github_location=github_user.get("location"),
                github_public_repos=github_user.get("public_repos", 0),
                github_followers=github_user.get("followers", 0),
                github_following=github_user.get("following", 0),
                github_html_url=github_user.get("html_url"),
                github_access_token=github_access_token,
                github_refresh_token=github_refresh_token,
                last_login_at=datetime.utcnow(),
            )
            db.session.add(user)

        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.error(f"Database error during user upsert: {e}")
        return redirect("http://localhost:5173?error=db_error&message=Database+error+occurred")

    # ── Issue our own JWT tokens ────────────────────────────────────────────
    access_token = create_access_token(user.id)
    refresh_token = create_refresh_token(user.id)

    # Redirect to frontend with tokens in query params
    # In production: use HttpOnly cookies instead of query params
    return redirect(
        f"http://localhost:5173/get-started"
        f"?access_token={access_token}"
        f"&refresh_token={refresh_token}"
        f"&user_id={user.id}"
    )


# ─────────────────────────────────────────────────────────────────────────────
# REFRESH — Exchange a valid refresh token for a new access token
# ─────────────────────────────────────────────────────────────────────────────
@auth_bp.route("/refresh", methods=["POST"])
def refresh_token():
    """
    Body: { "refresh_token": "<token>" }
    Returns a new access token if the refresh token is valid.
    """
    data = request.get_json(silent=True) or {}
    token = data.get("refresh_token", "").strip()

    if not token:
        return jsonify({
            "error": "missing_token",
            "message": "refresh_token is required in request body"
        }), 400

    try:
        payload = decode_token(token)
    except pyjwt.ExpiredSignatureError:
        return jsonify({
            "error": "refresh_token_expired",
            "message": "Refresh token has expired. Please log in again."
        }), 401
    except pyjwt.InvalidTokenError:
        return jsonify({
            "error": "invalid_refresh_token",
            "message": "Refresh token is invalid or tampered."
        }), 401

    if payload.get("type") != "refresh":
        return jsonify({
            "error": "wrong_token_type",
            "message": "Provided token is not a refresh token."
        }), 401

    user = User.query.get(payload["sub"])
    if not user:
        return jsonify({
            "error": "user_not_found",
            "message": "User no longer exists."
        }), 401

    new_access_token = create_access_token(user.id)
    return jsonify({
        "access_token": new_access_token,
        "token_type": "Bearer",
        "expires_in_minutes": current_app.config["JWT_ACCESS_TOKEN_EXPIRY_MINUTES"],
    }), 200


# ─────────────────────────────────────────────────────────────────────────────
# ME — Return current authenticated user's profile
# ─────────────────────────────────────────────────────────────────────────────
@auth_bp.route("/me", methods=["GET"])
@require_auth
def me():
    """Returns the current user's profile from the access token."""
    return jsonify({"user": g.current_user.to_dict()}), 200


# ─────────────────────────────────────────────────────────────────────────────
# LOGOUT — Frontend should discard tokens; this is a confirmation endpoint
# ─────────────────────────────────────────────────────────────────────────────
@auth_bp.route("/logout", methods=["POST"])
def logout():
    """
    Stateless logout — the client discards tokens.
    In production you'd maintain a token blocklist (Redis etc.)
    """
    return jsonify({"message": "Logged out successfully. Please discard your tokens."}), 200
