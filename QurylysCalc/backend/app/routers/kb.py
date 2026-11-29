from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from ..engine import SolveError, formula_public, solve
from ..kb.formulas import BY_ID, CATEGORIES, FORMULAS
from ..kb.materials import MATERIALS, UNIT_TABLE
from ..kb.theory import THEORY

router = APIRouter(prefix="/api", tags=["knowledge"])


@router.get("/categories")
def categories():
    return [{"id": k, "name": v, "count": sum(1 for f in FORMULAS if f["category"] == k)} for k, v in CATEGORIES.items()]


@router.get("/formulas")
def formulas(q: str | None = None, category: str | None = None):
    out = []
    for f in FORMULAS:
        if category and f["category"] != category:
            continue
        if q:
            hay = f"{f['name']} {f['name_ru']} {f['formula']} {' '.join(f['keywords'])}".lower()
            if q.lower().strip() not in hay:
                continue
        out.append(formula_public(f, full=False) | {"category_name": CATEGORIES[f["category"]]})
    return out


@router.get("/formulas/{formula_id}")
def formula(formula_id: str):
    f = BY_ID.get(formula_id)
    if not f:
        raise HTTPException(404, "Формула табылмады.")
    return formula_public(f) | {"category_name": CATEGORIES[f["category"]]}


class CalcIn(BaseModel):
    formula_id: str
    givens: dict[str, dict]
    unknown: str | None = None


@router.post("/calc")
def calc(data: CalcIn):
    try:
        return solve(data.formula_id, data.givens, data.unknown)
    except SolveError as e:
        raise HTTPException(422, str(e))


@router.get("/examples")
def examples():
    return [{"formula_id": f["id"], "name": f["name"], "category": f["category"], "category_name": CATEGORIES[f["category"]], "text": f["example"]["text"], "answer": f["example"]["answer"]} for f in FORMULAS]


@router.get("/materials")
def materials():
    return MATERIALS


@router.get("/theory")
def theory():
    return THEORY


@router.get("/units")
def units():
    return UNIT_TABLE
