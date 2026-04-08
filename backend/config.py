import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    # ─────────────────────────────────────────────────────────────
    # SECRET KEY — used for session signing / JWT
    # Add your own secret key below or set SECRET_KEY in .env
    SECRET_KEY = os.getenv("SECRET_KEY", "REPLACE_WITH_YOUR_SECRET_KEY")

    # ─────────────────────────────────────────────────────────────
    # DATABASE — SQLAlchemy connection string
    # Default: SQLite for local dev. Replace with your PostgreSQL/MySQL URI.
    # Example PostgreSQL: postgresql://user:password@localhost:5432/dbname
    # Example MySQL:      mysql+pymysql://user:password@localhost:3306/dbname
    SQLALCHEMY_DATABASE_URI = os.getenv(
        "DATABASE_URL",
        "sqlite:///app.db"  # REPLACE WITH YOUR DATABASE URI
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ─────────────────────────────────────────────────────────────
    # GITHUB OAUTH CREDENTIALS
    # Register your OAuth App at: https://github.com/settings/developers
    # Callback URL should be: http://localhost:5000/api/auth/github/callback
    GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "REPLACE_WITH_YOUR_GITHUB_CLIENT_ID")
    GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "REPLACE_WITH_YOUR_GITHUB_CLIENT_SECRET")

    # GitHub OAuth endpoints (do not change)
    GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
    GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
    GITHUB_API_BASE = "https://api.github.com"

    # OAuth scopes — read user profile + email + repo list
    GITHUB_SCOPE = "read:user user:email repo"

    # ─────────────────────────────────────────────────────────────
    # JWT CONFIG
    JWT_ALGORITHM = "HS256"
    JWT_ACCESS_TOKEN_EXPIRY_MINUTES = 60         # 1 hour
    JWT_REFRESH_TOKEN_EXPIRY_DAYS = 30           # 30 days

    # ─────────────────────────────────────────────────────────────
    # AI PROVIDER CONFIG
    AI_PROVIDER = os.getenv("AI_PROVIDER", "gemini")
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
    GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
