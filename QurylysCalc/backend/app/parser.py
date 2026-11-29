import re

from .kb.formulas import FORMULAS, BY_ID, all_vars
from .units import match_unit_at, normalize

LETTERS = "a-zа-яёәғқңөұүһі"
NUM_RE = re.compile(rf"(?<![{LETTERS}\d.,_])(\d+(?:\.\d+)?)")
DIMS_RE = re.compile(r"(\d+(?:\.\d+)?)\s*[×x*хХ]\s*(\d+(?:\.\d+)?)(?:\s*[×x*хХ]\s*(\d+(?:\.\d+)?))?\s*(мм|см|дм|м)(?![a-zа-яәғқңөұүһі\d])")
ASK_RE = re.compile(r"(анықта|табыңыз|тап\b|табу|есепте|шығар|қанша|қандай|найд|определ|вычисл|рассчит|каков|чему)")
SYM_RE = re.compile(r"([a-zа-яρλδτ][a-zа-я_₀-₉0-9ₘₐн]{0,6})\s*=\s*$")


def _clean(text: str) -> str:
    t = normalize(text)
    t = re.sub(r"(?<=\d) (?=\d{3}\b)", "", t)
    return t


def _question_part(t: str) -> str:
    sentences = re.split(r"(?<=[.!?])\s+", t)
    asks = [s for s in sentences if ASK_RE.search(s)]
    return " ".join(asks) if asks else sentences[-1]


def extract_quantities(text: str) -> list[dict]:
    t = _clean(text)
    out, used = [], []
    for m in DIMS_RE.finditer(t):
        nums = [float(x) for x in m.groups()[:3] if x]
        unit = m.group(4)
        ctx = t[max(0, m.start() - 60):m.start()]
        if len(nums) == 3:
            out.append({"value": nums[0] * nums[1] * nums[2], "unit": unit + "3", "dim": "volume", "ctx": ctx, "pos": m.start(), "dims": nums, "dims_unit": unit})
        else:
            out.append({"value": nums[0] * nums[1], "unit": unit + "2", "dim": "area", "ctx": ctx, "pos": m.start(), "dims": nums, "dims_unit": unit})
        used.append((m.start(), m.end()))
    last_end = 0
    for m in NUM_RE.finditer(t):
        if any(a <= m.start() < b for a, b in used):
            continue
        unit, dim, end = match_unit_at(t, m.end())
        start_ctx = max(last_end, m.start() - 70)
        ctx = t[start_ctx:m.start()]
        sym = SYM_RE.search(ctx)
        out.append({"value": float(m.group(1)), "unit": unit or "", "dim": dim or "none", "ctx": ctx, "pos": m.start(), "symbol": sym.group(1) if sym else None})
        last_end = end if unit else m.end()
    out.sort(key=lambda q: q["pos"])
    return out


def _stem(k: str) -> str:
    return k[:-1] if len(k) > 5 and k[-1] in "қкпт" else k


def _kw_score(ctx: str, kws) -> int:
    return sum(len(k) for k in kws if k and _stem(k) in ctx)


def _sym_norm(s: str) -> str:
    table = str.maketrans({"₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "ₘ": "m", "ₐ": "a", "ₒ": "o"})
    return s.translate(table).lower().replace("_", "").replace(" ", "")


def _fits(var, q) -> bool:
    if q["dim"] in var.get("alt", {}):
        return True
    if var["dim"] in ("dimensionless", "ratio"):
        return q["dim"] == "none"
    if var["dim"] == "conductivity":
        return q["dim"] in ("conductivity", "none")
    if var["dim"] == "percent":
        return q["dim"] == "percent"
    return q["dim"] == var["dim"]


def rank_formulas(text: str, quantities=None) -> list[tuple[float, dict]]:
    t = _clean(text)
    ask = _question_part(t)
    qs = quantities if quantities is not None else extract_quantities(text)
    ranked = []
    for f in FORMULAS:
        kw = _kw_score(t, f["keywords"])
        target_hit = _kw_score(ask, f["target"]["keywords"])
        need = [v for v in f["inputs"] if v["const"] is None]
        fit = sum(1 for v in need if any(_fits(v, q) for q in qs))
        fit_ratio = fit / len(need) if need else 0
        score = kw + 2 * target_hit + 12 * fit_ratio
        ranked.append((score, f))
    ranked.sort(key=lambda x: -x[0])
    return ranked


def assign(f: dict, text: str, quantities: list[dict]):
    t = _clean(text)
    ask = _question_part(t)
    vars_ = all_vars(f)
    target = f["target"]
    unknown = target["key"]
    if _kw_score(ask, target["keywords"]) == 0:
        hits = sorted(((_kw_score(ask, v["keywords"]), v) for v in f["inputs"] if v["const"] is None), key=lambda x: -x[0])
        if hits and hits[0][0] >= 4:
            unknown = hits[0][1]["key"]
    pairs = []
    for vi, v in enumerate(vars_):
        if v["key"] == unknown:
            continue
        for qi, q in enumerate(quantities):
            if not _fits(v, q):
                continue
            s = _kw_score(q["ctx"], v["keywords"])
            if q.get("symbol") and _sym_norm(q["symbol"]) == _sym_norm(v["symbol"]):
                s += 50
            if v["dim"] == "dimensionless" and s == 0 and not q.get("symbol"):
                continue
            if v["key"] == target["key"] and s == 0:
                continue
            pairs.append((s, -abs(vi - qi) * 0.01, vi, qi))
    pairs.sort(reverse=True)
    givens, used_v, used_q = {}, set(), set()
    for s, _, vi, qi in pairs:
        if vi in used_v or qi in used_q:
            continue
        v, q = vars_[vi], quantities[qi]
        if "dims" in q and v["dim"] == "length":
            continue
        givens[v["key"]] = {"value": q["value"], "unit": q["unit"]}
        used_v.add(vi)
        used_q.add(qi)
    for q in quantities:
        if "dims" not in q:
            continue
        names = [v["key"] for v in vars_ if v["dim"] == "length" and v["key"] not in givens and v["key"] != unknown]
        if f["id"] == "bending" and len(q["dims"]) >= 2:
            for key, val in zip(["b", "h"], q["dims"][:2]):
                if key in names:
                    givens[key] = {"value": val, "unit": q["dims_unit"]}
        elif f["id"] in ("compressive_cube", "cube_density") and "a" in names:
            givens["a"] = {"value": q["dims"][0], "unit": q["dims_unit"]}
    return givens, unknown


def rule_parse(text: str) -> dict:
    qs = extract_quantities(text)
    ranked = rank_formulas(text, qs)
    best_score, f = ranked[0]
    givens, unknown = assign(f, text, qs)
    need = [v["key"] for v in all_vars(f) if v["const"] is None and v["key"] != unknown]
    got = sum(1 for k in need if k in givens)
    return {
        "formula_id": f["id"] if best_score > 0 else None,
        "givens": givens,
        "unknown": unknown,
        "confidence": round(got / len(need), 2) if need else 0,
        "candidates": [x[1]["id"] for x in ranked[:6]],
        "quantities": [{k: q[k] for k in ("value", "unit", "dim")} for q in qs],
    }


def candidates_for(text: str, k: int = 6) -> list[dict]:
    return [BY_ID[f["id"]] for _, f in rank_formulas(text)[:k]]
