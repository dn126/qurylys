import re

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..db import get_db
from ..models import Token, User
from ..security import current_user, hash_password, issue_token, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])
DEMO_EMAIL, DEMO_PASSWORD = "demo@qurylys.kz", "Qurylys2026"


class RegisterIn(BaseModel):
    name: str
    email: str
    password: str
    role: str = "Студент"

    @field_validator("name")
    @classmethod
    def _n(cls, v):
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Аты-жөніңізді жазыңыз")
        return v

    @field_validator("email")
    @classmethod
    def _e(cls, v):
        v = v.strip().lower()
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", v):
            raise ValueError("E-mail дұрыс емес. Мысалы: name@mail.kz")
        return v

    @field_validator("password")
    @classmethod
    def _p(cls, v):
        if len(v) < 6:
            raise ValueError("Құпиясөз кемінде 6 таңбадан тұруы керек")
        return v


class LoginIn(BaseModel):
    email: str
    password: str


def user_out(u: User) -> dict:
    return {"id": u.id, "name": u.name, "email": u.email, "role": u.role}


@router.post("/register", status_code=201)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == data.email)):
        raise HTTPException(409, "Бұл поштамен аккаунт бар. «Кіру» бетіне өтіңіз.")
    u = User(name=data.name, email=data.email, role=data.role, password_hash=hash_password(data.password))
    db.add(u)
    db.commit()
    return {"token": issue_token(db, u), "user": user_out(u)}


@router.post("/login")
def login(data: LoginIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == data.email.strip().lower()))
    if not u or not verify_password(data.password, u.password_hash):
        raise HTTPException(401, "Пошта немесе құпиясөз қате. Қайта тексеріп көріңіз.")
    return {"token": issue_token(db, u), "user": user_out(u)}


@router.post("/demo")
def demo(db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    return {"token": issue_token(db, u), "user": user_out(u)}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_out(user)


@router.post("/logout", status_code=204)
def logout(authorization: str | None = Header(default=None), user: User = Depends(current_user), db: Session = Depends(get_db)):
    row = db.get(Token, authorization.split(" ", 1)[1].strip())
    if row:
        db.delete(row)
        db.commit()
