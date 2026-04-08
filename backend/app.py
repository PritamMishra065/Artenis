from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from config import Config
from extensions import db
from routes.auth import auth_bp
from routes.users import users_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS for React frontend
    CORS(app, origins=["http://localhost:5173"], supports_credentials=True)

    # Initialize extensions
    db.init_app(app)

    from routes.auth import auth_bp
    from routes.users import users_bp
    from routes.onboard import onboard_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(users_bp, url_prefix="/api/users")
    app.register_blueprint(onboard_bp, url_prefix="/api/onboard")

    # Create all tables
    with app.app_context():
        db.create_all()

    # Add base route for healthcheck
    @app.route("/")
    @app.route("/callback")
    def index():
        from flask import request, redirect
        # Auto-heal GitHub callback misconfigurations if they accidentally put the backend root in their settings
        if request.args.get("code"):
            query_string = request.query_string.decode("utf-8")
            return redirect(f"/api/auth/github/callback?{query_string}")
        return {"status": "ok", "message": "API is running"}

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, port=5000)
