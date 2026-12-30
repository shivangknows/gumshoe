from datetime import datetime

from sqlalchemy import JSON, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class Case(Base):
    __tablename__ = "cases"

    id: Mapped[int] = mapped_column(primary_key=True)
    difficulty: Mapped[str] = mapped_column(String(10))
    source: Mapped[str] = mapped_column(String(20))  # "ai" or "handwritten"
    bible: Mapped[dict] = mapped_column(JSON)  # includes the answer, never send as is
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())