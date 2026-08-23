from database import engine, Base
import models


def init_database():
    print("Creating database tables if they do not exist...")
    Base.metadata.create_all(bind=engine)
    print("Database tables initialized successfully!")


if __name__ == "__main__":
    init_database()
