from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import text

from app.core.db import Base, engine

from .conftest import DATABASE_URL

CONFIG = Path(__file__).resolve().parents[1] / "alembic.ini"


def test_migrations_match_the_models(database):
    """Fails when a model changes without a new migration."""
    with engine.begin() as connection:
        Base.metadata.drop_all(connection)
        connection.execute(text("DROP TABLE IF EXISTS alembic_version"))

    config = Config(str(CONFIG))
    config.attributes["url"] = DATABASE_URL
    command.upgrade(config, "head")
    command.check(config)  # raises if the database and the models differ
