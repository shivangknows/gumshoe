import logging
from pathlib import Path

from pydantic import ValidationError

from app.config import settings
from app.schemas.case_bible import CaseBible
from app.services.case_validator import SUSPECTS, check_rules, check_solvable
from app.services.llm_client import LLMError, ask_json, time_limit

ROOT = Path(__file__).resolve().parents[2]
PROMPT = (ROOT / "app" / "prompts" / "case_generation.md").read_text(encoding="utf-8")
HANDWRITTEN = ROOT / "data" / "handwritten_cases" / "easy_001.json"
log = logging.getLogger("uvicorn.error")
# The website's proxy gives up after 120 seconds, so answer before that.
TIME_LIMIT = 90


def generate(difficulty: str) -> CaseBible:
    low, high = SUSPECTS[difficulty]
    request = f"Write a new {difficulty} case with {low} to {high} suspects."
    feedback = ""
    for attempt in range(1, 4):
        try:
            case = CaseBible.model_validate(ask_json(PROMPT, request + feedback))
            problems = check_rules(case, difficulty)
            if not problems and not check_solvable(case):
                problems = ["a solver could not single out the culprit from the evidence"]
            if not problems:
                return case
        except ValidationError as err:
            problems = [f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in err.errors()[:5]]
        log.warning("Case attempt %s rejected: %s", attempt, problems)
        feedback = " Your last attempt failed for these reasons, so fix them: " + "; ".join(problems)
    raise LLMError("No valid case after 3 attempts.")


def new_case(difficulty: str) -> tuple[CaseBible, str]:
    """Returns (case, source). Easy falls back to the handwritten case."""
    if settings.llm_api_key:
        try:
            with time_limit(TIME_LIMIT):
                return generate(difficulty), "ai"
        except LLMError as err:
            log.warning("Case generation failed: %s", err)
            if difficulty != "easy":
                raise
    elif difficulty != "easy":
        raise LLMError("Medium and hard cases need an AI key.")
    return CaseBible.model_validate_json(HANDWRITTEN.read_text(encoding="utf-8")), "handwritten"