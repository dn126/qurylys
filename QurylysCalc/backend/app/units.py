import re

UNITS = {
    "mass": {"мг": 1e-6, "mg": 1e-6, "г": 1e-3, "гр": 1e-3, "g": 1e-3, "кг": 1.0, "kg": 1.0, "т": 1000.0, "t": 1000.0},
    "volume": {"мм3": 1e-9, "мм³": 1e-9, "мл": 1e-6, "см3": 1e-6, "см³": 1e-6, "cm3": 1e-6, "дм3": 1e-3, "дм³": 1e-3, "л": 1e-3, "l": 1e-3, "м3": 1.0, "м³": 1.0, "m3": 1.0},
    "density": {"г/см3": 1000.0, "г/см³": 1000.0, "g/cm3": 1000.0, "кг/м3": 1.0, "кг/м³": 1.0, "kg/m3": 1.0, "т/м3": 1000.0, "т/м³": 1000.0, "кг/дм3": 1000.0, "кг/л": 1000.0},
    "force": {"н": 1.0, "n": 1.0, "кн": 1e3, "kn": 1e3, "мн": 1e6, "кгс": 9.80665, "тс": 9806.65},
    "area": {"мм2": 1e-6, "мм²": 1e-6, "mm2": 1e-6, "см2": 1e-4, "см²": 1e-4, "cm2": 1e-4, "м2": 1.0, "м²": 1.0, "m2": 1.0},
    "length": {"мм": 1e-3, "mm": 1e-3, "см": 1e-2, "cm": 1e-2, "дм": 0.1, "м": 1.0, "m": 1.0},
    "stress": {"па": 1e-6, "pa": 1e-6, "кпа": 1e-3, "kpa": 1e-3, "мпа": 1.0, "mpa": 1.0, "гпа": 1e3, "н/мм2": 1.0, "н/мм²": 1.0, "кгс/см2": 0.0980665, "кгс/см²": 0.0980665},
    "percent": {"%": 1.0},
    "conductivity": {"вт/(м·°с)": 1.0, "вт/(м·к)": 1.0, "вт/м·°с": 1.0, "вт/(м·с)": 1.0, "вт/м·к": 1.0, "w/(m·k)": 1.0, "вт/(м*к)": 1.0, "вт/(м*°с)": 1.0},
    "temperature": {"°с": 1.0, "°c": 1.0, "град": 1.0, "к": 1.0},
    "time": {"с": 1.0, "сек": 1.0, "s": 1.0, "мин": 60.0, "сағ": 3600.0, "ч": 3600.0, "h": 3600.0, "тәул": 86400.0, "сут": 86400.0},
    "energy": {"дж": 1.0, "j": 1.0, "кдж": 1e3, "kj": 1e3, "мдж": 1e6},
    "resistance": {"м2·°с/вт": 1.0, "м²·°с/вт": 1.0},
    "ratio": {},
    "dimensionless": {},
}

DIM_LABEL = {
    "mass": "масса", "volume": "көлем", "density": "тығыздық", "force": "күш", "area": "аудан", "length": "ұзындық",
    "stress": "кернеу / беріктік", "percent": "пайыз", "conductivity": "жылу өткізгіштік", "temperature": "температура",
    "time": "уақыт", "energy": "энергия", "resistance": "термиялық кедергі", "ratio": "қатынас", "dimensionless": "өлшемсіз",
}

_ALL = sorted({(u, d) for d, us in UNITS.items() for u in us}, key=lambda x: -len(x[0]))


def normalize(text: str) -> str:
    t = text.lower().replace(" ", " ")
    t = re.sub(r"(\d),(\d)", r"\1.\2", t)
    t = t.replace("^3", "3").replace("^2", "2").replace("³", "3").replace("²", "2")
    t = t.replace("°c", "°с").replace("·", "·").replace(" / ", "/")
    t = re.sub(r"(см|мм|дм|м)\s*3\b", r"\g<1>3", t)
    t = re.sub(r"(см|мм|дм|м)\s*2\b", r"\g<1>2", t)
    t = re.sub(r"\s*/\s*", "/", t)
    return t


def lookup(unit: str):
    u = normalize(unit or "").strip()
    for d, us in UNITS.items():
        if u in us:
            return d, us[u]
    return None, None


def match_unit_at(text: str, pos: int):
    rest = text[pos:]
    stripped = rest.lstrip(" ")
    offset = len(rest) - len(stripped)
    for u, d in _ALL:
        if stripped.startswith(u):
            nxt = stripped[len(u):len(u) + 1]
            if nxt and (nxt.isalpha() or nxt.isdigit()) and not u.endswith(("3", "2")) and u not in ("сағ", "мин", "сек", "тәул", "сут"):
                continue
            return u, d, pos + offset + len(u)
    return None, None, pos


def convert(value: float, from_unit: str, to_unit: str) -> float:
    d1, f1 = lookup(from_unit)
    d2, f2 = lookup(to_unit)
    if d1 is None or d2 is None or d1 != d2:
        raise ValueError(f"{from_unit} → {to_unit} түрлендіру мүмкін емес")
    return value * f1 / f2


def fmt(x: float, digits: int = 4) -> str:
    if x is None:
        return "—"
    if x == 0:
        return "0"
    ax = abs(x)
    if ax >= 1e6 or ax < 1e-4:
        s = f"{x:.3e}"
        mant, exp = s.split("e")
        return f"{mant.rstrip('0').rstrip('.')}·10^{int(exp)}"
    if ax >= 1000:
        s = f"{x:,.1f}".replace(",", " ")
    elif ax >= 100:
        s = f"{x:.1f}"
    elif ax >= 10:
        s = f"{x:.2f}"
    elif ax >= 1:
        s = f"{x:.3f}"
    else:
        s = f"{x:.{digits}g}"
    if "e" in s:
        return fmt(x, digits)
    if "." in s:
        s = s.rstrip("0").rstrip(".")
    return s
