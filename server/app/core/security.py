from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

from app.config import settings

hasher = PasswordHasher()
# Checked when the email is unknown, so both kinds of failed login take about as long.
DUMMY_HASH = hasher.hash("not-a-real-password")


def hash_password(password: str) -> str:
    return hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return hasher.verify(password_hash, password)
    except VerificationError:
        return False


def create_token(user_id: int, version: int) -> str:
    expires = datetime.now(timezone.utc) + timedelta(days=settings.session_days)
    return jwt.encode({"sub": str(user_id), "ver": version, "exp": expires}, settings.secret_key, algorithm="HS256")


def read_token(token: str) -> tuple[int, int] | None:
    try:
        data = jwt.decode(token, settings.secret_key, algorithms=["HS256"], options={"require": ["sub", "ver", "exp"]})
        return int(data["sub"]), int(data["ver"])
    except (jwt.InvalidTokenError, ValueError):
        return None