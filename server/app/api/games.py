from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core import rate_limit
from app.core.db import get_db
from app.deps import get_current_user
from app.models.case import Case
from app.models.game import Game
from app.models.user import User
from app.schemas.case_bible import CaseBible
from app.schemas.game import GameOut, Marks, NewGame
from app.services.case_generator import new_case
from app.services.llm_client import LLMError

router = APIRouter(prefix="/games", tags=["games"])


def to_out(game: Game) -> dict:
    # public() is what keeps the culprit on the server.
    return {
        "id": game.id,
        "case_number": game.case_id,
        "difficulty": game.difficulty,
        "case": CaseBible.model_validate(game.case.bible).public(),
        "marks": game.marks,
    }


def own_game(game_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Game:
    game = db.get(Game, game_id)
    if game is None or game.user_id != user.id:
        raise HTTPException(404, "Case not found.")
    return game


@router.post("", response_model=GameOut)
def start_game(data: NewGame, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Resume the unfinished case of this difficulty, or create one."""
    game = db.scalar(
        select(Game).where(Game.user_id == user.id, Game.difficulty == data.difficulty, Game.finished.is_(False))
    )
    if game:
        return to_out(game)

    # Only new cases count; resuming one costs nothing.
    rate_limit.hit(
        db,
        (f"case:{user.id}", rate_limit.CASES_PER_USER_HOUR),
        ("case:all", rate_limit.CASES_TOTAL_DAY),
    )
    try:
        bible, source = new_case(data.difficulty)
    except LLMError as err:
        raise HTTPException(503, str(err))

    case = Case(difficulty=data.difficulty, source=source, bible=bible.model_dump())
    marks = [
        {"id": f"start-{i}", "x": 100 + i * 340, "time": e.time, "note": e.event}
        for i, e in enumerate(bible.initial_timeline)
    ]
    game = Game(user_id=user.id, case=case, difficulty=data.difficulty, marks=marks)
    db.add(game)
    db.commit()
    return to_out(game)


@router.get("/{game_id}", response_model=GameOut)
def read_game(game: Game = Depends(own_game)):
    return to_out(game)


@router.put("/{game_id}/marks", status_code=204)
def save_marks(data: Marks, game: Game = Depends(own_game), db: Session = Depends(get_db)):
    game.marks = [m.model_dump() for m in data.marks]
    db.commit()