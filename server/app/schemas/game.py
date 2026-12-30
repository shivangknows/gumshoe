from typing import Annotated, Literal

from pydantic import BaseModel, Field, StringConstraints

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class Mark(BaseModel):
    id: str = Field(min_length=1, max_length=40)
    x: int = Field(ge=-100_000, le=100_000)  # where the player put it on the line
    time: Annotated[Text, Field(max_length=20)]
    note: Annotated[Text, Field(max_length=140)]


class NewGame(BaseModel):
    difficulty: Literal["easy", "medium", "hard"]


class Marks(BaseModel):
    marks: list[Mark] = Field(max_length=200)


class KeyClueOut(BaseModel):
    text: str
    important: bool


class CaseOut(BaseModel):
    title: str
    story: list[str]
    suspects: list[str]
    key_clues: list[KeyClueOut]


class GameOut(BaseModel):
    id: int
    case_number: int
    difficulty: str
    case: CaseOut
    marks: list[Mark]