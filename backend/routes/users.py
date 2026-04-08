import logging
from flask import Blueprint, jsonify, request
from middleware.auth_middleware import require_auth
from models.user import User

logger = logging.getLogger(__name__)
users_bp = Blueprint("users", __name__)


@users_bp.route("/", methods=["GET"])
@require_auth
def list_users():
    """
    Returns a paginated list of all users.
    Query params:
      - page (int, default 1)
      - per_page (int, default 20, max 100)
      - search (str, optional) — filter by login or name
    """
    try:
        page = max(1, int(request.args.get("page", 1)))
        per_page = min(100, max(1, int(request.args.get("per_page", 20))))
    except (ValueError, TypeError):
        return jsonify({
            "error": "invalid_params",
            "message": "page and per_page must be positive integers"
        }), 400

    search = request.args.get("search", "").strip()
    query = User.query

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (User.github_login.ilike(pattern)) |
            (User.github_name.ilike(pattern)) |
            (User.github_email.ilike(pattern))
        )

    pagination = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify({
        "users": [u.to_dict() for u in pagination.items],
        "pagination": {
            "page": pagination.page,
            "per_page": per_page,
            "total": pagination.total,
            "pages": pagination.pages,
            "has_next": pagination.has_next,
            "has_prev": pagination.has_prev,
        }
    }), 200


@users_bp.route("/<int:user_id>", methods=["GET"])
@require_auth
def get_user(user_id):
    """Returns a single user by internal DB ID."""
    user = User.query.get(user_id)
    if not user:
        return jsonify({
            "error": "not_found",
            "message": f"User with id {user_id} not found"
        }), 404
    return jsonify({"user": user.to_dict()}), 200
