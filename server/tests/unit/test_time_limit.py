import pytest

from app.services import llm_client


class Clock:
    now = 0.0

    def monotonic(self):
        return self.now

    def sleep(self, seconds):
        self.now += seconds


def test_retries_stop_when_time_runs_out(monkeypatch):
    clock, timeouts = Clock(), []

    def hang(*args, timeout, **kwargs):
        timeouts.append(timeout)
        clock.now += timeout  # the service never answers
        raise llm_client.httpx.ReadTimeout("no reply")

    monkeypatch.setattr(llm_client, "time", clock)
    monkeypatch.setattr(llm_client.httpx, "post", hang)

    with llm_client.time_limit(90), pytest.raises(llm_client.LLMError):
        llm_client._send("system", "user")

    assert clock.now <= 90
    assert len(timeouts) == 2
