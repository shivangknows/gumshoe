import json
from pathlib import Path

from app.schemas.case_bible import CaseBible
from app.services.llm_client import ask_json

SOLVER_PROMPT = (Path(__file__).resolve().parents[1] / "prompts" / "solver.md").read_text(encoding="utf-8")
SUSPECTS = {"easy": (3, 3), "medium": (5, 6), "hard": (8, 10)}


def check_rules(case: CaseBible, difficulty: str) -> list[str]:
    """Checks that need no AI. Returns a list of problems."""
    names = [s.name for s in case.suspects]
    low, high = SUSPECTS[difficulty]
    problems = []
    if not low <= len(names) <= high:
        problems.append(f"needs {low} to {high} suspects, got {len(names)}")
    if len(set(names)) != len(names):
        problems.append("suspect names repeat")
    if case.culprit not in names:
        problems.append("the culprit is not one of the suspects")
    return problems


def check_solvable(case: CaseBible) -> bool:
    """A second AI call must reach the same culprit from the evidence alone."""
    evidence = {
        **case.public(),
        "timeline": [e.model_dump() for e in case.initial_timeline],
        "suspects": [{"name": s.name, "role": s.role, "alibi": s.alibi} for s in case.suspects],
        "discoverable_evidence": case.solution_evidence + case.red_herrings,
    }
    answer = ask_json(SOLVER_PROMPT, json.dumps(evidence))
    return answer.get("culprit") == case.culprit and answer.get("unambiguous") is True