import pytest
from pydantic import ValidationError

from app.config import settings
from app.schemas.case_bible import CaseBible
from app.services import case_generator, case_validator
from app.services.llm_client import LLMError

CASE = case_generator.HANDWRITTEN.read_text(encoding="utf-8")


@pytest.fixture
def case():
    return CaseBible.model_validate_json(CASE)


def test_handwritten_case_passes_the_rules(case):
    assert case_validator.check_rules(case, "easy") == []


def test_public_view_has_only_safe_fields(case):
    assert set(case.public()) == {"title", "story", "suspects", "key_clues"}


def test_culprit_must_be_a_suspect(case):
    case.culprit = "Nobody"
    assert case_validator.check_rules(case, "easy")


def test_wrong_number_of_suspects_is_rejected(case):
    assert case_validator.check_rules(case, "hard")


def test_bad_time_format_is_rejected(case):
    data = case.model_dump()
    data["initial_timeline"][0]["time"] = "21:00"
    with pytest.raises(ValidationError):
        CaseBible.model_validate(data)


@pytest.mark.parametrize(
    "reply, solvable",
    [
        ({"culprit": "Bruno", "unambiguous": True}, True),
        ({"culprit": "Ada", "unambiguous": True}, False),
        ({"culprit": "Bruno", "unambiguous": False}, False),
    ],
)
def test_solver_must_agree(case, monkeypatch, reply, solvable):
    monkeypatch.setattr(case_validator, "ask_json", lambda system, user: reply)
    assert case_validator.check_solvable(case) is solvable


@pytest.fixture
def broken_ai(monkeypatch):
    def fail(system, user):
        raise LLMError("busy")

    monkeypatch.setattr(settings, "llm_api_key", "test")
    monkeypatch.setattr(case_generator, "ask_json", fail)


def test_easy_falls_back_when_the_ai_fails(broken_ai):
    assert case_generator.new_case("easy")[1] == "handwritten"


def test_hard_reports_the_failure(broken_ai):
    with pytest.raises(LLMError):
        case_generator.new_case("hard")