import jwt

from app.core import rate_limit
from app.core.db import SessionLocal
from app.deps import COOKIE_NAME
from app.models.user import User

EMAIL, PASSWORD = "player@example.com", "secret123pw"


def log_in(client, password=PASSWORD, email=EMAIL):
    return client.post("/auth/login", json={"email": email, "password": password})


def test_register_logs_in_with_a_protected_cookie(make_client):
    client = make_client()
    response = client.post("/auth/register", json={"name": "A", "email": EMAIL, "password": PASSWORD})

    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie and "samesite=lax" in cookie
    assert client.get("/auth/me").json()["email"] == EMAIL
    assert "password" not in response.text


def test_password_is_stored_hashed(player):
    player()
    with SessionLocal() as db:
        stored = db.query(User).one().password_hash
    assert stored.startswith("$argon2") and PASSWORD not in stored


def test_same_email_cannot_register_twice(player):
    client = player()
    again = {"name": "B", "email": EMAIL.upper(), "password": PASSWORD}
    assert client.post("/auth/register", json=again).status_code == 409


def test_wrong_password_and_unknown_email_look_the_same(player):
    client = player()
    wrong = log_in(client, "wrongpassword")
    unknown = log_in(client, email="nobody@example.com")
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()


def test_private_routes_need_a_login(make_client):
    client = make_client()
    assert client.get("/auth/me").status_code == 401
    assert client.post("/games", json={"difficulty": "easy"}).status_code == 401
    assert client.get("/games/1").status_code == 401
    assert client.get("/games/1/investigation").status_code == 401


def test_forged_token_is_rejected(player):
    client = player()
    claims = {"sub": "1", "ver": 0, "exp": 9999999999}
    client.cookies.clear()
    client.cookies.set(COOKIE_NAME, jwt.encode(claims, "not-the-real-secret-but-long-enough!!", algorithm="HS256"))
    assert client.get("/auth/me").status_code == 401


def test_logout_revokes_a_copied_token(player):
    client = player()
    stolen = client.cookies[COOKIE_NAME]
    assert client.post("/auth/logout").status_code == 204

    client.cookies.clear()
    client.cookies.set(COOKIE_NAME, stolen)
    assert client.get("/auth/me").status_code == 401


def test_login_locks_after_five_wrong_passwords(player):
    client = player()
    limit = rate_limit.LOGIN_PER_EMAIL[0]
    assert [log_in(client, "wrongpassword").status_code for _ in range(limit)] == [401] * limit

    blocked = log_in(client)  # even the right password
    assert blocked.status_code == 429
    assert int(blocked.headers["retry-after"]) > 0


def test_correct_login_resets_the_count(player):
    client = player()
    for _ in range(4):
        log_in(client, "wrongpassword")
    assert log_in(client).status_code == 200
    assert log_in(client, "wrongpassword").status_code == 401


def test_sign_ups_are_capped(player, monkeypatch):
    monkeypatch.setattr(rate_limit, "SIGNUPS_TOTAL", (1, 3600))
    client = player()
    response = client.post("/auth/register", json={"name": "B", "email": "b@example.com", "password": PASSWORD})
    assert response.status_code == 429