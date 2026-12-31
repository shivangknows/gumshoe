from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine

from app.api import auth, chat, games  # noqa: F401  (importing the routes registers every table)
from app.config import settings
from app.core.db import Base

config = context.config
if config.config_file_name:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

engine = create_engine(config.attributes.get("url") or settings.database_url)
with engine.connect() as connection:
    context.configure(connection=connection, target_metadata=Base.metadata)
    with context.begin_transaction():
        context.run_migrations()
engine.dispose()
