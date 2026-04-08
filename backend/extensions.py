from flask_sqlalchemy import SQLAlchemy

# Shared SQLAlchemy instance — avoids circular imports
db = SQLAlchemy()
