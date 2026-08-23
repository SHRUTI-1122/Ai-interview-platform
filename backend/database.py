import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

load_dotenv()

# MySQL URI using pymysql
DEFAULT_MYSQL_URL = "mysql+pymysql://root:password@localhost:3306/interview_db"
DATABASE_URL = os.getenv("DATABASE_URL") or os.getenv("MYSQL_URL") or DEFAULT_MYSQL_URL

# Fallback to SQLite if MySQL isn't available or running locally
try:
    if DATABASE_URL.startswith("sqlite"):
        engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
    else:
        engine = create_engine(DATABASE_URL, pool_pre_ping=True)
        # Test connection; fallback to SQLite if connection fails
        with engine.connect() as conn:
            pass
except Exception:
    # Use local SQLite database as reliable fallback
    SQLITE_URL = "sqlite:///./app.db"
    engine = create_engine(SQLITE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
