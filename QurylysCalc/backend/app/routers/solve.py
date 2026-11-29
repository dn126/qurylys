import json
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import ai
from ..db import get_db
from ..engine import SolveError, formula_public, solve
from ..kb.formulas import BY_ID
from ..kb.theory import THEORY
from ..models import Solution, User
from ..parser import rule_parse
from ..security import current_user

router = APIRouter(prefix="/api", tags=["solve"])
log = logging.getLogger("qurylys")


class SolveIn(BaseModel):
    text: str = Field(min_length=3, max_length=2000)


class RateIn(BaseModel):
    rating: int = Field(ge=-1, le=1)
    comment: str = Field(default="", max_length=500)


def _theory_fallback(text: str):
    t = text.lower()
    best, score = None, 0
    for topic in THEORY:
        words = set(w.strip(".,()«»—") for w in " ".join(topic["body"]).lower().split() if len(w) > 5)
        s = sum(1 for w in words if w[:6] in t)
        if s > score:
            best, score = topic, s
    return best if score >= 2 else None


def _pack(sol: Solution) -> dict:
    data = json.loads(sol.payload)
    data.update({"id": sol.id, "question": sol.question, "rating": sol.rating, "comment": sol.comment, "created_at": sol.created_at.isoformat()})
    return data


@router.post("/solve")
def solve_text(data: SolveIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    text = data.text.strip()
    prov, model = ai.provider_info()
    out = {"kind": "problem", "mode": "rules", "provider": None, "model": None, "ai": None, "result": None, "error": None, "warnings": []}
    ai_data = None
    if prov:
        try:
            ai_data = ai.analyze(text)
        except Exception as e:
            log.warning("AI error: %s", e)
            out["warnings"].append("ЖИ сервисі уақытша қолжетімсіз — есеп ережелік модульмен шешілді.")
    rules = rule_parse(text)

    if ai_data:
        out["provider"], out["model"] = ai_data.get("_provider"), ai_data.get("_model")
        out["ai"] = {k: ai_data.get(k) for k in ("reasoning", "explanation", "missing")}
        kind = ai_data.get("type")
        if kind == "theory":
            out.update(kind="theory", mode="ai", theory={"title": "ЖИ жауабы", "answer": ai_data.get("answer") or ""})
        elif kind == "unsupported":
            out.update(kind="unsupported", mode="ai", error=ai_data.get("answer") or "Бұл сұрақ «Құрылыс материалдары» пәніне қатысты емес. Есептің шартын немесе пән бойынша сұрақты жазыңыз.")
        elif ai_data.get("formula_id") in BY_ID:
            try:
                out["result"] = solve(ai_data["formula_id"], ai_data.get("givens") or {}, ai_data.get("unknown"))
                out["mode"] = "ai"
            except SolveError as e:
                out["error"] = str(e)
                out["formula"] = formula_public(BY_ID[ai_data["formula_id"]])
                out["prefill"] = {"givens": ai_data.get("givens") or {}, "unknown": ai_data.get("unknown")}

    if out["result"] is None and out["kind"] == "problem":
        if rules["formula_id"] and rules["confidence"] > 0:
            try:
                out["result"] = solve(rules["formula_id"], rules["givens"], rules["unknown"])
                out["error"] = None
                if out["mode"] != "ai":
                    out["mode"] = "rules"
            except SolveError as e:
                if not out["error"]:
                    out["error"] = str(e)
                    out["formula"] = formula_public(BY_ID[rules["formula_id"]])
                    out["prefill"] = {"givens": rules["givens"], "unknown": rules["unknown"]}
        elif not out["error"]:
            topic = _theory_fallback(text)
            if topic:
                out.update(kind="theory", theory={"title": topic["title"], "answer": "\n\n".join(topic["body"])})
            else:
                out.update(kind="unknown", error="Есептің түрін анықтай алмадық. Шартты толығырақ жазыңыз (шамалар мен өлшем бірліктерін көрсетіңіз) немесе «Формулалар» бөлімінен формуланы өзіңіз таңдаңыз.")

    if out["result"]:
        f = BY_ID[out["result"]["formula_id"]]
        out["formula"] = formula_public(f)
        if not out["ai"] or not out["ai"].get("explanation"):
            out["ai"] = (out["ai"] or {}) | {"explanation": f["theory"]}
    out["suggestions"] = [{"id": i, "name": BY_ID[i]["name"]} for i in rules["candidates"][:4]]

    answer = out["result"]["answer"] if out["result"] else (out.get("theory") or {}).get("title", "") if out["kind"] == "theory" else ""
    sol = Solution(user_id=user.id, question=text, kind=out["kind"] if not out["error"] or out["result"] else "error",
                   formula_id=out["result"]["formula_id"] if out["result"] else None, answer=answer[:300], mode=out["mode"], payload=json.dumps(out, ensure_ascii=False))
    db.add(sol)
    db.commit()
    return _pack(sol)


@router.get("/history")
def history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(Solution).where(Solution.user_id == user.id).order_by(Solution.created_at.desc()).limit(100)).all()
    return [{"id": s.id, "question": s.question, "kind": s.kind, "answer": s.answer, "mode": s.mode, "formula_id": s.formula_id,
             "formula_name": BY_ID[s.formula_id]["name"] if s.formula_id in BY_ID else None, "rating": s.rating, "created_at": s.created_at.isoformat()} for s in rows]


@router.get("/history/{sid}")
def history_item(sid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    s = db.get(Solution, sid)
    if not s or s.user_id != user.id:
        raise HTTPException(404, "Шешім табылмады.")
    return _pack(s)


@router.delete("/history/{sid}", status_code=204)
def delete_item(sid: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    s = db.get(Solution, sid)
    if not s or s.user_id != user.id:
        raise HTTPException(404, "Шешім табылмады.")
    db.delete(s)
    db.commit()


@router.post("/history/{sid}/rate")
def rate(sid: int, data: RateIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    s = db.get(Solution, sid)
    if not s or s.user_id != user.id:
        raise HTTPException(404, "Шешім табылмады.")
    s.rating, s.comment = data.rating, data.comment
    db.commit()
    return {"id": s.id, "rating": s.rating}


@router.get("/stats")
def stats(user: User = Depends(current_user), db: Session = Depends(get_db)):
    q = select(Solution).where(Solution.user_id == user.id)
    rows = db.scalars(q).all()
    by = {}
    for s in rows:
        if s.formula_id:
            by[s.formula_id] = by.get(s.formula_id, 0) + 1
    top = sorted(by.items(), key=lambda x: -x[1])[:5]
    return {
        "total": len(rows), "solved": sum(1 for s in rows if s.formula_id), "ai": sum(1 for s in rows if s.mode == "ai"),
        "liked": sum(1 for s in rows if s.rating == 1), "disliked": sum(1 for s in rows if s.rating == -1),
        "top": [{"id": k, "name": BY_ID[k]["name"], "count": v} for k, v in top],
    }
