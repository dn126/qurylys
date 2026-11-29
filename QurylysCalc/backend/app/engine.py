import math
import re

from .kb.formulas import BY_ID, all_vars
from .units import UNITS, convert, fmt, lookup, normalize

PRETTY = {
    "г/см3": "г/см³", "кг/м3": "кг/м³", "т/м3": "т/м³", "см3": "см³", "м3": "м³", "мм3": "мм³", "дм3": "дм³",
    "мм2": "мм²", "см2": "см²", "м2": "м²", "мпа": "МПа", "кпа": "кПа", "па": "Па", "гпа": "ГПа", "н": "Н", "кн": "кН",
    "мн": "МН", "кгс": "кгс", "вт/(м·°с)": "Вт/(м·°С)", "м2·°с/вт": "м²·°С/Вт", "°с": "°С", "дж": "Дж", "кдж": "кДж",
    "мдж": "МДж", "с": "с", "сағ": "сағ", "мин": "мин", "н/мм2": "Н/мм²", "кгс/см2": "кгс/см²",
}


class SolveError(Exception):
    pass


def pu(unit: str) -> str:
    return PRETTY.get(unit, unit)


def num(x: float) -> str:
    return fmt(x).replace(".", ",")


def _to_formula_unit(var, value, unit):
    target = var["unit"]
    if not unit or not target or var["dim"] in ("dimensionless", "ratio"):
        if var["dim"] == "percent" and unit and normalize(unit).strip() not in ("%", ""):
            raise SolveError(f"{var['symbol']} пайызбен берілуі керек.")
        return float(value), False
    u = normalize(unit).strip()
    d, _ = lookup(u)
    if d is None:
        raise SolveError(f"«{unit}» өлшем бірлігі танылмады ({var['symbol']}).")
    if d in var.get("alt", {}) and d != var["dim"]:
        alt_unit, factor = var["alt"][d]
        return convert(float(value), u, alt_unit) * factor, True
    if d != var["dim"]:
        raise SolveError(f"{var['symbol']} үшін {pu(u)} бірлігі сәйкес келмейді: {var['name'].lower()} күтілді.")
    if u == target:
        return float(value), False
    return convert(float(value), u, target), True


def _solve_numeric(f, vals, unknown, target_value, guess):
    def g(x):
        v = dict(vals)
        v[unknown] = x
        return f["expr"](v) - target_value

    x0, x1 = guess, guess * 1.1 if guess else 1.0
    try:
        for _ in range(60):
            f0, f1 = g(x0), g(x1)
            if abs(f1) < 1e-12 * max(1, abs(target_value)):
                if x1 > 0:
                    return x1
                break
            if f1 == f0:
                break
            x2 = x1 - f1 * (x1 - x0) / (f1 - f0)
            if not math.isfinite(x2) or x2 <= 0:
                break
            x0, x1 = x1, x2
            if abs(x1 - x0) < 1e-12 * max(1, abs(x1)):
                if abs(g(x1)) < 1e-6 * max(1, abs(target_value)):
                    return x1
                break
    except (ZeroDivisionError, ValueError, OverflowError):
        pass
    grid = [10 ** (k / 20) for k in range(-180, 181)]
    prev_x, prev_y = None, None
    for x in grid:
        try:
            y = g(x)
        except (ZeroDivisionError, ValueError, OverflowError):
            continue
        if prev_y is not None and prev_y * y <= 0:
            lo, hi = prev_x, x
            for _ in range(200):
                mid = (lo + hi) / 2
                if g(lo) * g(mid) <= 0:
                    hi = mid
                else:
                    lo = mid
            return (lo + hi) / 2
        prev_x, prev_y = x, y
    raise SolveError("Берілген мәндермен белгісізді табу мүмкін болмады. Деректерді тексеріңіз.")


def solve(formula_id: str, givens: dict, unknown: str | None = None) -> dict:
    f = BY_ID.get(formula_id)
    if not f:
        raise SolveError("Формула табылмады.")
    vars_ = {v["key"]: v for v in all_vars(f)}
    vals, given_rows = {}, []
    for key, item in givens.items():
        if key not in vars_ or item is None:
            continue
        value = item["value"] if isinstance(item, dict) else item
        unit = item.get("unit") if isinstance(item, dict) else None
        if value is None:
            continue
        var = vars_[key]
        conv, changed = _to_formula_unit(var, value, unit)
        vals[key] = conv
        orig = f"{num(float(value))} {pu(normalize(unit).strip()) if unit else pu(var['unit'])}".strip()
        shown = f"{var['symbol']} = {orig}"
        if changed:
            shown += f" = {num(conv)} {pu(var['unit'])}"
        given_rows.append({"key": key, "symbol": var["symbol"], "name": var["name"], "text": shown, "value": conv, "unit": pu(var["unit"])})
    for v in f["inputs"]:
        if v["const"] is not None and v["key"] not in vals:
            vals[v["key"]] = v["const"]
            given_rows.append({"key": v["key"], "symbol": v["symbol"], "name": v["name"], "text": f"{v['symbol']} = {num(v['const'])} {pu(v['unit'])} (анықтамалық мән)".replace("  ", " "), "value": v["const"], "unit": pu(v["unit"])})
    target = f["target"]
    missing = [k for k in vars_ if k not in vals]
    if unknown is None:
        unknown = target["key"] if target["key"] in missing else (missing[0] if len(missing) == 1 else None)
    if unknown is None:
        raise SolveError("Барлық шамалар берілген — нені табу керек екенін көрсетіңіз.")
    still = [k for k in missing if k != unknown]
    if still:
        names = ", ".join(f"{vars_[k]['symbol']} ({vars_[k]['name'].lower()})" for k in still)
        raise SolveError(f"Есептеуге деректер жеткіліксіз. Мына шамаларды енгізіңіз: {names}.")
    uvar = vars_[unknown]
    steps = [{"title": "Берілгені", "lines": [r["text"] for r in given_rows] + [f"Табу керек: {uvar['symbol']} — {uvar['name'].lower()}"]}]
    steps.append({"title": "Формула", "lines": [f["formula"]] + [f"{v['symbol']} — {v['name'].lower()}" + (f", {pu(v['unit'])}" if v["unit"] else "") for v in all_vars(f)]})
    try:
        if unknown == target["key"]:
            result = f["expr"](vals)
            sub_vals = {k: num(v) for k, v in vals.items()}
            steps.append({"title": "Мәндерді формулаға қоямыз", "lines": [f["sub"].format(**sub_vals) + f" = {num(result)} {pu(target['unit'])}".rstrip()]})
        else:
            inv = f["inverse"].get(unknown)
            result = _solve_numeric(f, {k: v for k, v in vals.items() if k != target["key"]}, unknown, vals[target["key"]], uvar["guess"])
            steps.append({"title": "Белгісізді өрнектейміз", "lines": [inv if inv else f"{uvar['symbol']} формуладан сандық әдіспен табылады."]})
            check_vals = {k: num(v) for k, v in {**vals, unknown: result}.items()}
            steps.append({"title": "Есептейміз", "lines": [f"{uvar['symbol']} = {num(result)} {pu(uvar['unit'])}".rstrip(), "Тексеру: " + f["sub"].format(**check_vals) + f" = {num(vals[target['key']])} {pu(target['unit'])}".rstrip()]})
    except ZeroDivisionError:
        raise SolveError("Нөлге бөлу — нөлге тең емес мәндерді енгізіңіз.")
    except ValueError:
        raise SolveError("Түбір астындағы өрнек теріс — деректерді тексеріңіз.")
    interp = f["interpret"](result) if unknown == target["key"] else None
    if interp:
        interp = re.sub(r"(\d)\.(\d)", r"\1,\2", interp)
    answer = f"{uvar['symbol']} = {num(result)} {pu(uvar['unit'])}".rstrip()
    extra = _alt_display(uvar, result)
    if extra:
        answer += f" = {extra}"
    steps.append({"title": "Жауабы", "lines": [answer]})
    if interp:
        steps.append({"title": "Қорытынды", "lines": [interp]})
    return {
        "formula_id": f["id"], "formula_name": f["name"], "formula_name_ru": f["name_ru"], "formula": f["formula"],
        "unknown": {"key": unknown, "symbol": uvar["symbol"], "name": uvar["name"], "unit": pu(uvar["unit"])},
        "value": result, "value_text": num(result), "answer": answer, "givens": given_rows, "steps": steps, "interpretation": interp,
    }


ALT = {"volume": ["дм3", "см3"], "mass": ["т", "г"], "force": ["кн", "мн"], "energy": ["кдж", "мдж"], "area": ["см2", "мм2"], "length": ["см", "мм"]}


def _alt_display(var, value):
    if var["dim"] not in ALT or not var["unit"]:
        return None
    for u in ALT[var["dim"]]:
        if u == var["unit"]:
            continue
        try:
            x = convert(value, var["unit"], u)
        except ValueError:
            continue
        if 1 <= abs(x) < 10000 and not (1 <= abs(value) < 10000):
            return f"{num(x)} {pu(u)}"
    return None


def formula_public(f: dict, full: bool = True) -> dict:
    base = {"id": f["id"], "name": f["name"], "name_ru": f["name_ru"], "category": f["category"], "formula": f["formula"],
            "target": {k: f["target"][k] for k in ("key", "symbol", "name", "dim")} | {"unit": pu(f["target"]["unit"])}}
    if full:
        base["inputs"] = [{k: v[k] for k in ("key", "symbol", "name", "dim", "const")} | {"unit": pu(v["unit"]), "units": _unit_choices(v)} for v in f["inputs"]]
        base["target"]["units"] = _unit_choices(f["target"])
        base["theory"] = f["theory"]
        base["example"] = f["example"]
        base["inverse"] = f["inverse"]
    return base


def _unit_choices(v):
    if v["dim"] in ("dimensionless", "ratio"):
        return [""]
    pref = {
        "mass": ["г", "кг", "т"], "volume": ["см3", "дм3", "л", "м3"], "density": ["кг/м3", "г/см3", "т/м3"], "force": ["н", "кн", "мн", "кгс"],
        "area": ["мм2", "см2", "м2"], "length": ["мм", "см", "м"], "stress": ["мпа", "кпа", "па", "кгс/см2"], "percent": ["%"],
        "conductivity": ["вт/(м·°с)"], "temperature": ["°с"], "time": ["с", "мин", "сағ"], "energy": ["дж", "кдж", "мдж"], "resistance": ["м2·°с/вт"],
    }.get(v["dim"], list(UNITS.get(v["dim"], {}).keys()))
    return [{"code": u, "label": pu(u)} for u in pref]
