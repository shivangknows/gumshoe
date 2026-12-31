import json
import logging
import time
from contextlib import contextmanager
from contextvars import ContextVar

import httpx

from app.config import settings

log = logging.getLogger("uvicorn.error")

# Tried in order after LLM_MODEL when a model is busy.
BACKUP_MODELS = ["gemini-3.5-flash", "gemini-3.1-flash-lite"]
BUSY = {429, 500, 502, 503, 504}


class LLMError(Exception):
    pass


_deadline: ContextVar[float | None] = ContextVar("llm_deadline", default=None)


@contextmanager
def time_limit(seconds: float):
    """All AI calls made inside this block, retries included, share this much time."""
    token = _deadline.set(time.monotonic() + seconds)
    try:
        yield
    finally:
        _deadline.reset(token)


def _time_left() -> float:
    deadline = _deadline.get()
    return float("inf") if deadline is None else deadline - time.monotonic()


def _send(system: str, user: str) -> httpx.Response:
    """Post the prompt, retrying and switching model while the service is busy."""
    problem = "no reply"
    for model in dict.fromkeys([settings.llm_model, *BACKUP_MODELS]):
        for wait in (3, 8, 0):
            left = _time_left()
            if left < 2:
                raise LLMError(f"The AI service took too long. Last problem: {problem}")
            try:
                res = httpx.post(
                    settings.llm_base_url.rstrip("/") + "/chat/completions",
                    headers={"Authorization": f"Bearer {settings.llm_api_key}"},
                    json={
                        "model": model,
                        "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}],
                        "response_format": {"type": "json_object"},
                    },
                    timeout=min(60, left),
                )
            except httpx.HTTPError as err:
                problem = f"{type(err).__name__}: {err}"
            else:
                if res.status_code == 200:
                    return res
                problem = f"AI service returned {res.status_code}: {res.text[:300]}"
                # A wrong key or request will not fix itself; an unknown model may work under another name.
                if res.status_code == 404:
                    break
                if res.status_code not in BUSY:
                    raise LLMError(problem)
            log.warning("%s is unavailable, %s", model, "trying again" if wait else "moving on")
            time.sleep(max(0, min(wait, _time_left())))
    raise LLMError(problem)


def ask_json(system: str, user: str) -> dict:
    """Send one prompt to the model and return its JSON reply."""
    res = _send(system, user)
    try:
        text = res.json()["choices"][0]["message"]["content"].strip()
        # Some models wrap JSON in a code fence.
        text = text.removeprefix("```json").removeprefix("```").removesuffix("```")
        data = json.loads(text)
    except (KeyError, IndexError, TypeError, AttributeError, ValueError) as err:
        raise LLMError(f"Bad reply from the AI service: {err!r}")
    if not isinstance(data, dict):
        raise LLMError("The AI reply was not a JSON object.")
    return data