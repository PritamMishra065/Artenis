from extensions import db
from datetime import datetime


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    # GitHub profile info
    github_id = db.Column(db.BigInteger, unique=True, nullable=False, index=True)
    github_login = db.Column(db.String(100), nullable=False)
    github_name = db.Column(db.String(200), nullable=True)
    github_email = db.Column(db.String(255), nullable=True)
    github_avatar_url = db.Column(db.String(500), nullable=True)
    github_bio = db.Column(db.Text, nullable=True)
    github_company = db.Column(db.String(200), nullable=True)
    github_location = db.Column(db.String(200), nullable=True)
    github_public_repos = db.Column(db.Integer, default=0)
    github_followers = db.Column(db.Integer, default=0)
    github_following = db.Column(db.Integer, default=0)
    github_html_url = db.Column(db.String(500), nullable=True)

    # OAuth tokens (store securely — consider encryption in production)
    # IMPORTANT: In production, encrypt these tokens before storing
    github_access_token = db.Column(db.Text, nullable=True)
    github_refresh_token = db.Column(db.Text, nullable=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login_at = db.Column(db.DateTime, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "github_id": self.github_id,
            "github_login": self.github_login,
            "github_name": self.github_name,
            "github_email": self.github_email,
            "github_avatar_url": self.github_avatar_url,
            "github_bio": self.github_bio,
            "github_company": self.github_company,
            "github_location": self.github_location,
            "github_public_repos": self.github_public_repos,
            "github_followers": self.github_followers,
            "github_following": self.github_following,
            "github_html_url": self.github_html_url,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
        }

    def __repr__(self):
        return f"<User github_login={self.github_login}>"
