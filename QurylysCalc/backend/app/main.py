import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import select

from . import ai
from .db import Base, SessionLocal, engine
from .kb.formulas import FORMULAS
from .models import User
from .routers import auth, kb, solve
from .security import hash_password

STATIC = Path(__file__).resolve().parent.parent / "static"


def seed():
    with SessionLocal() as db:
        if not db.scalar(select(User).where(User.email == auth.DEMO_EMAIL)):
            db.add(User(name="Демо студент", email=auth.DEMO_EMAIL, role="Студент", password_hash=hash_password(auth.DEMO_PASSWORD)))
            db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    seed()
    yield


app = FastAPI(title="QurylysCalc API", version="1.0.0", description="«Құрылыс материалдары» есептерін ЖИ көмегімен шешу жүйесі", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("QC_CORS", "*").split(","), allow_methods=["*"], allow_headers=["*"])


@app.exception_handler(RequestValidationError)
async def validation_handler(request: Request, exc: RequestValidationError):
    errors = [{"field": e.get("loc", [""])[-1], "message": str(e.get("msg", "")).removeprefix("Value error, ")} for e in exc.errors()]
    first = errors[0]["message"] if errors else "Деректер дұрыс емес."
    if errors and errors[0]["field"] == "text":
        first = "Есептің шартын жазыңыз (3–2000 таңба)."
    return JSONResponse(status_code=422, content={"detail": first, "errors": errors})


@app.get("/api/health")
def health():
    prov, model = ai.provider_info()
    return {"status": "ok", "ai": {"provider": prov, "model": model} if prov else None, "formulas": len(FORMULAS)}


app.include_router(auth.router)
app.include_router(kb.router)
app.include_router(solve.router)

if STATIC.exists():
    app.mount("/assets", StaticFiles(directory=STATIC / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str):
        file = STATIC / path
        if path and file.is_file() and STATIC in file.resolve().parents:
            return FileResponse(file)
        return FileResponse(STATIC / "index.html")
