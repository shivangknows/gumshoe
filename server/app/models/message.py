from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class ChatMessage(Base):
    """One question and its answer."""

    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(primary_key=True)
    game_id: Mapped[int] = mapped_column(ForeignKey("games.id"), index=True)
    question: Mapped[str] = mapped_column(Text)
    answer: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class CharacterNotes(Base):
    """The player's own notes on the characters, one list per game."""

    __tablename__ = "character_notes"

    game_id: Mapped[int] = mapped_column(ForeignKey("games.id"), primary_key=True)
    notes: Mapped[list] = mapped_column(JSON)