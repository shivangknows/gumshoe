from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import settings
from app.core import rate_limit
from app.core.db import get_db
from app.core.security import DUMMY_HASH, create_token, hash_password, verify_password
from app.deps import COOKIE_NAME, get_current_user
from app.models.user import User
from app.schemas.auth import LoginIn, RegisterIn, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


def start_session(response: Response, user: User) -> None:
    # httponly: page scripts cannot read the token.
    response.set_cookie(
        COOKIE_NAME,
        create_token(user.id, user.token_version),
        max_age=settings.session_days * 86400,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


@router.post("/register", response_model=UserOut, status_code=201)
def register(data: RegisterIn, response: Response, db: Session = Depends(get_db)):
    rate_limit.hit(db, ("signup", rate_limit.SIGNUPS_TOTAL))
    user = User(name=data.name, email=data.email.lower(), password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        raise HTTPException(409, "That email already has a file. Log in instead.")
    start_session(response, user)
    return user


@router.post("/login", response_model=UserOut)
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    # Counted before the password is checked, so parallel guesses are limited too.
    key = f"login:{data.email.lower()}"
    rate_limit.hit(db, (key, rate_limit.LOGIN_PER_EMAIL))
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    ok = verify_password(data.password, user.password_hash if user else DUMMY_HASH)
    if not user or not ok:
        raise HTTPException(401, "Wrong email or password.")
    rate_limit.clear(db, key)
    start_session(response, user)
    return user


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.post("/logout", status_code=204)
def logout(response: Response, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.token_version += 1
    db.commit()
    response.delete_cookie(COOKIE_NAME, httponly=True, secure=settings.cookie_secure, samesite="lax")