"""Limits on logins, sign-ups and AI requests, counted in the database so restarts don't reset them."""

import math
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy import DateTime, String, delete, func, select
from sqlalchemy.orm import Mapped, Session, mapped_column

from app.core.db import Base

MINUTE, HOUR, DAY = 60, 3600, 86400

# (how many, in how many seconds). Change the numbers here.
LOGIN_PER_EMAIL = (5, 15 * MINUTE)  # wrong passwords; a correct one resets the count
SIGNUPS_TOTAL = (30, HOUR)
QUESTIONS_PER_USER_MINUTE = (10, MINUTE)
QUESTIONS_PER_USER_DAY = (100, DAY)
QUESTIONS_TOTAL_DAY = (500, DAY)  # all players together, to protect the Gemini quota
CASES_PER_USER_HOUR = (10, HOUR)
CASES_TOTAL_DAY = (100, DAY)


class RateEvent(Base):
    __tablename__ = "rate_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(320), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)


def hit(db: Session, *rules: tuple[str, tuple[int, int]]) -> None:
    """Record one use of every (key, limit) rule, or raise 429 if any of them is used up."""
    now = datetime.now(timezone.utc)
    # Locks stop parallel requests from all slipping under a limit. Sorted to avoid deadlocks.
    for key, _ in sorted(rules):
        db.execute(select(func.pg_advisory_xact_lock(func.hashtext(key))))
    db.execute(delete(RateEvent).where(RateEvent.created_at < now - timedelta(seconds=DAY)))

    for key, (limit, window) in rules:
        start = now - timedelta(seconds=window)
        count, oldest = db.execute(
            select(func.count(), func.min(RateEvent.created_at)).where(RateEvent.key == key, RateEvent.created_at > start)
        ).one()
        if count >= limit:
            db.rollback()
            wait = max(1, math.ceil((oldest - start).total_seconds()))
            number, unit = (math.ceil(wait / HOUR), "hour") if wait > HOUR else (math.ceil(wait / MINUTE), "minute")
            raise HTTPException(
                429,
                f"Too many tries. Try again in about {number} {unit}{'s' if number > 1 else ''}.",
                headers={"Retry-After": str(wait)},
            )

    db.add_all(RateEvent(key=key, created_at=now) for key, _ in rules)
    db.commit()


def clear(db: Session, key: str) -> None:
    db.execute(delete(RateEvent).where(RateEvent.key == key))
    db.commit()