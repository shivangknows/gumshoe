from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, chat, games
from app.config import settings

# Tables are created and changed by Alembic: run "alembic upgrade head".
app = FastAPI(title="Gumshoe API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type"],
)
app.include_router(auth.router)
app.include_router(games.router)
app.include_router(chat.router)


@app.get("/health")
def health():
    # No database query, so frequent checks don't keep the database awake.
    return {"status": "ok"}
