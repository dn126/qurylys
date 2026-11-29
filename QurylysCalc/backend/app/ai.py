import json
import os
import re

import httpx

from .kb.formulas import CATEGORIES, FORMULAS, all_vars
from .kb.theory import THEORY
from .engine import pu
from .parser import candidates_for

SYSTEM_PROMPT = """Сен — QurylysCalc жүйесінің ЖИ модулісің: «Құрылыс материалдары» пәні бойынша студенттерге есеп шығаруға көмектесетін оқу көмекшісісің.

Сенің міндетің:
1. Пайдаланушы мәтінін талда: бұл сандық ЕСЕП пе (problem), әлде теориялық СҰРАҚ па (theory). Пәнге қатысы жоқ сұрақ болса — unsupported.
2. ЕСЕП болса: тек берілген БІЛІМ БАЗАСЫНДАҒЫ формулалардың ішінен ең сәйкесін таңда (formula_id). Өз бетіңше жаңа формула ойлап таппа.
3. Есептің шартынан берілген шамаларды тауып, оларды формула айнымалыларының кілттеріне (key) сәйкестендір. Әр мәнді мәтінде қалай жазылса, солай өз өлшем бірлігімен бер (value — сан, unit — мәтіндегі бірлік, мысалы "г", "кг", "см3", "кН", "МПа", "%"). Бірлікті өзің түрлендірме — оны жүйе өзі жасайды.
4. Мәтінде өлшемдер «250×120×65 мм» түрінде берілсе, қажетті шаманы өзің есепте (мысалы, көлем = 250·120·65 = 1950000, unit "мм3"; қима ауданы = a·b, unit "мм2").
5. Нені табу керек екенін анықта (unknown — айнымалы кілті). Әдетте бұл формуланың нәтижесі, бірақ кері есептерде (мысалы, массаны немесе күшті табу) ол басқа айнымалы болуы мүмкін.
6. Есептеуді ӨЗІҢ ЖАСАМА — сандық есептеуді жүйенің тексерілген есептеу модулі орындайды. Сен тек талдау мен түсіндіру жасайсың.
7. reasoning: неге осы формула таңдалғанын 1–2 сөйлеммен қазақ тілінде түсіндір.
8. explanation: студентке есептің физикалық мағынасын және нәтижені қалай түсіну керектігін 2–4 сөйлеммен қазақ тілінде түсіндір (білім базасындағы теорияға сүйен).
9. ТЕОРИЯЛЫҚ сұрақ болса: answer өрісінде тек берілген теория мен формулаларға сүйеніп, қазақ тілінде 3–6 сөйлеммен жауап бер. Базада жоқ ақпаратты ойдан шығарма — «бұл туралы оқу базасында мәлімет жоқ» деп жаз.
10. Есепте деректер жетіспесе, missing өрісіне жетіспейтін шамаларды жаз.

Жауапты ТЕК JSON түрінде қайтар:
{"type": "problem" | "theory" | "unsupported",
 "formula_id": "...",
 "unknown": "...",
 "givens": {"<key>": {"value": <сан>, "unit": "<бірлік>"}},
 "missing": ["..."],
 "reasoning": "...",
 "explanation": "...",
 "answer": "..."}"""


def _kb_context(text: str) -> str:
    cands = candidates_for(text, 6)
    detailed = []
    for f in cands:
        detailed.append({
            "formula_id": f["id"], "name": f["name"], "name_ru": f["name_ru"], "formula": f["formula"],
            "variables": [{"key": v["key"], "symbol": v["symbol"], "name": v["name"], "unit": pu(v["unit"]), **({"default": v["const"]} if v["const"] is not None else {})} for v in all_vars(f)],
            "result": f["target"]["key"], "theory": f["theory"],
        })
    others = [{"formula_id": f["id"], "name": f["name"], "formula": f["formula"]} for f in FORMULAS if f not in cands]
    theory = [{"title": t["title"], "text": " ".join(t["body"])} for t in THEORY]
    return json.dumps({"candidates": detailed, "other_formulas": others, "theory": theory}, ensure_ascii=False)


def provider_info():
    prov = os.getenv("AI_PROVIDER", "").lower()
    if not prov:
        if os.getenv("GEMINI_API_KEY"):
            prov = "gemini"
        elif os.getenv("OPENAI_API_KEY"):
            prov = "openai"
        elif os.getenv("ANTHROPIC_API_KEY"):
            prov = "anthropic"
    model = {
        "gemini": os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
        "openai": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        "anthropic": os.getenv("ANTHROPIC_MODEL", "claude-haiku-4-5"),
    }.get(prov)
    return (prov, model) if model else (None, None)


def _extract_json(text: str) -> dict:
    text = text.strip()
    text = re.sub(r"^```(?:json)?|```$", "", text, flags=re.M).strip()
    start, end = text.find("{"), text.rfind("}")
    return json.loads(text[start:end + 1])


def _call(prov: str, model: str, user: str) -> str:
    timeout = httpx.Timeout(45.0)
    if prov == "gemini":
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        body = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"role": "user", "parts": [{"text": user}]}],
            "generationConfig": {"temperature": 0.1, "responseMimeType": "application/json"},
        }
        r = httpx.post(url, params={"key": os.environ["GEMINI_API_KEY"]}, json=body, timeout=timeout)
        r.raise_for_status()
        return r.json()["candidates"][0]["content"]["parts"][0]["text"]
    if prov == "openai":
        base = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        body = {"model": model, "temperature": 0.1, "response_format": {"type": "json_object"},
                "messages": [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": user}]}
        r = httpx.post(f"{base}/chat/completions", headers={"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"}, json=body, timeout=timeout)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"]
    if prov == "anthropic":
        body = {"model": model, "max_tokens": 1500, "temperature": 0.1, "system": SYSTEM_PROMPT, "messages": [{"role": "user", "content": user}]}
        r = httpx.post("https://api.anthropic.com/v1/messages", headers={"x-api-key": os.environ["ANTHROPIC_API_KEY"], "anthropic-version": "2023-06-01"}, json=body, timeout=timeout)
        r.raise_for_status()
        return "".join(b.get("text", "") for b in r.json()["content"])
    raise RuntimeError("AI provider not configured")


def analyze(text: str) -> dict | None:
    prov, model = provider_info()
    if not prov:
        return None
    user = f"БІЛІМ БАЗАСЫ (JSON):\n{_kb_context(text)}\n\nПАЙДАЛАНУШЫ МӘТІНІ:\n{text}"
    raw = _call(prov, model, user)
    data = _extract_json(raw)
    data["_provider"], data["_model"] = prov, model
    return data
