from pydantic import BaseModel, Field

CLOCK = r"^(1[0-2]|[1-9]):[0-5]\d [ap]\.m\.$"  # for example 9:15 p.m.


class Suspect(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    role: str
    alibi: str
    secret: str
    lies_about: str


class TimedEvent(BaseModel):
    time: str = Field(pattern=CLOCK)
    event: str = Field(min_length=1, max_length=140)


class KeyClue(BaseModel):
    text: str = Field(min_length=1, max_length=160)
    important: bool = False


class CaseBible(BaseModel):
    """The whole truth of one case. Only public() may ever reach the player."""

    title: str = Field(min_length=1, max_length=80)
    story: list[str] = Field(min_length=1, max_length=3)
    suspects: list[Suspect]
    key_clues: list[KeyClue] = Field(min_length=3, max_length=6)
    initial_timeline: list[TimedEvent] = Field(min_length=3, max_length=5)

    # Hidden from the player.
    culprit: str
    motive: str
    method: str
    true_timeline: list[TimedEvent] = Field(min_length=4)
    solution_evidence: list[str] = Field(min_length=2)
    red_herrings: list[str] = Field(min_length=1)

    def public(self) -> dict:
        return {
            "title": self.title,
            "story": self.story,
            "suspects": [s.name for s in self.suspects],
            "key_clues": [c.model_dump() for c in self.key_clues],
        }