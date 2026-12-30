"""Test setup. Uses its own database and never calls the real AI."""

import os

import psycopg
import pytest
from sqlalchemy.engine import make_url

DATABASE_URL = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+psycopg://gumshoe:gumshoe@localhost:5432/gumshoe_test"
)
url = make_url(DATABASE_URL)
# The tests wipe every table, so refuse anything that isn't clearly a test database.
if not url.database.endswith("_test"):
    raise RuntimeError("TEST_DATABASE_URL must point to a database whose name ends in _test.")

# Set before the app is imported. These override server/.env.
os.environ.update(
    DATABASE_URL=DATABASE_URL,
    SECRET_KEY="test-only-secret-key-that-is-long-enough",
    COOKIE_SECURE="false",
    LLM_API_KEY="",
    LLM_BASE_URL="http://127.0.0.1:9/",
)

from fastapi.testclient import TestClient  # noqa: E402

from app.core.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.services.llm_client import LLMError  # noqa: E402


@pytest.fixture(autouse=True)
def no_real_ai(monkeypatch):
    """Any AI call fails at once. Tests that need a reply put their own stand-in on top."""

    def fail(system, user):
        raise LLMError("The AI is switched off in tests.")

    for module in ("app.api.chat", "app.services.case_generator", "app.services.case_validator"):
        monkeypatch.setattr(f"{module}.ask_json", fail)


@pytest.fixture(scope="session")
def database():
    admin = url.set(drivername="postgresql", database="postgres").render_as_string(hide_password=False)
    with psycopg.connect(admin, autocommit=True) as conn:
        if not conn.execute("SELECT 1 FROM pg_database WHERE datname = %s", [url.database]).fetchone():
            conn.execute(f'CREATE DATABASE "{url.database}"')


@pytest.fixture
def make_client(database):
    """Each test starts with empty tables. Call make_client() for each separate browser."""
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    return lambda: TestClient(app)


@pytest.fixture
def player(make_client):
    """Returns a function that signs up a new player and gives back their logged-in client."""

    def sign_up(email="player@example.com", password="secret123pw"):
        client = make_client()
        response = client.post("/auth/register", json={"name": "Player", "email": email, "password": password})
        assert response.status_code == 201, response.text
        return client

    return sign_up