from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[1] / ".env", extra="ignore")

    database_url: str
    secret_key: str = Field(min_length=32)
    frontend_origin: str = "http://localhost:3000"
    cookie_secure: bool = False
    session_days: int = 7
    # Any OpenAI-compatible chat API. Without a key, the handwritten easy case is used.
    llm_api_key: str = ""
    llm_base_url: str = "https://generativelanguage.googleapis.com/v1beta/openai/"
    llm_model: str = "gemini-3.8-flash"

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, url: str) -> str:
        # Hosts such as Neon give a plain postgresql:// address. SQLAlchemy needs the driver named.
        return url.replace("postgresql://", "postgresql+psycopg://", 1)


settings = Settings()