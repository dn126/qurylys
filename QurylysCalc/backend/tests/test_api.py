import os

os.environ["QC_DB"] = "sqlite:///./test_qc.db"
for k in ("GEMINI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "AI_PROVIDER"):
    os.environ.pop(k, None)
if os.path.exists("test_qc.db"):
    os.remove("test_qc.db")

from fastapi.testclient import TestClient

from app import ai
from app.engine import solve
from app.kb.formulas import FORMULAS
from app.main import app
from app.parser import rule_parse

client = TestClient(app).__enter__()


def demo():
    return {"Authorization": f"Bearer {client.post('/api/auth/demo').json()['token']}"}


def test_examples_solved_by_rules():
    for f in FORMULAS:
        p = rule_parse(f["example"]["text"])
        assert p["formula_id"] == f["id"], f["id"]
        r = solve(p["formula_id"], p["givens"], p["unknown"])
        assert r["value"] > 0


def test_unit_conversion_and_inverse():
    r = solve("porosity", {"rho_m": {"value": 1700, "unit": "кг/м3"}, "rho": {"value": 2.6, "unit": "г/см3"}})
    assert abs(r["value"] - 34.615) < 0.01
    r = solve("avg_density", {"rho_m": {"value": 1800, "unit": "кг/м3"}, "v": {"value": 2, "unit": "м3"}}, "m")
    assert abs(r["value"] - 3600) < 1e-6


def test_solve_endpoint_rules_mode():
    h = demo()
    r = client.post("/api/solve", json={"text": "Кірпіштің құрғақ массасы 2,6 кг, сумен қаныққаннан кейін 2,88 кг. Масса бойынша су сіңіргіштікті анықтаңыз."}, headers=h)
    assert r.status_code == 200
    d = r.json()
    assert d["mode"] == "rules" and d["result"]["formula_id"] == "water_abs_mass"
    assert client.post(f"/api/history/{d['id']}/rate", json={"rating": 1}, headers=h).json()["rating"] == 1
    assert client.get("/api/history", headers=h).json()[0]["id"] == d["id"]


def test_solve_endpoint_with_mock_ai(monkeypatch):
    monkeypatch.setattr(ai, "provider_info", lambda: ("gemini", "mock"))
    monkeypatch.setattr(ai, "analyze", lambda text: {"type": "problem", "formula_id": "compressive_cube", "unknown": "r", "givens": {"f": {"value": 675, "unit": "кН"}, "a": {"value": 15, "unit": "см"}}, "reasoning": "Текше үлгі", "explanation": "Түсіндірме", "_provider": "gemini", "_model": "mock"})
    d = client.post("/api/solve", json={"text": "Қыры 15 см бетон текшесі 675 кН күште бұзылды. Беріктігі қандай?"}, headers=demo()).json()
    assert d["mode"] == "ai" and abs(d["result"]["value"] - 30) < 1e-9 and d["ai"]["reasoning"] == "Текше үлгі"


def test_incomplete_returns_prefill():
    d = client.post("/api/solve", json={"text": "Кірпіштің массасы 3,5 кг. Орташа тығыздығын табыңыз."}, headers=demo()).json()
    assert d["result"] is None and d["error"] and d["formula"]["id"] in ("avg_density", "cube_density")


def test_calc_and_kb():
    assert len(client.get("/api/formulas").json()) == len(FORMULAS)
    r = client.post("/api/calc", json={"formula_id": "softening", "givens": {"r_sat": {"value": 24, "unit": "мпа"}, "r_dry": {"value": 32, "unit": "мпа"}}})
    assert r.json()["value"] == 0.75
    assert client.post("/api/calc", json={"formula_id": "softening", "givens": {"r_sat": {"value": 24, "unit": "кг"}}}).status_code == 422
    assert client.get("/api/materials").status_code == 200
