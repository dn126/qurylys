import { useMemo, useState } from "react";
import { Calculator as CalcIcon } from "lucide-react";
import { api } from "../lib/api";
import { Alert, Button, Chips, Steps } from "./ui";

function normUnit(v, u) {
  if (!u) return v.units[0]?.code ?? "";
  const low = String(u).toLowerCase().replace("³", "3").replace("²", "2");
  const hit = v.units.find((x) => x.code === low || x.label.toLowerCase() === String(u).toLowerCase());
  return hit ? hit.code : low;
}

export default function Calculator({ formula, prefill }) {
  const vars = useMemo(() => [{ ...formula.target, const: null }, ...formula.inputs], [formula]);
  const [unknown, setUnknown] = useState(prefill?.unknown || formula.target.key);
  const [vals, setVals] = useState(() => {
    const init = {};
    for (const v of vars) {
      const g = prefill?.givens?.[v.key];
      init[v.key] = { value: g ? String(g.value).replace(".", ",") : v.const != null ? String(v.const).replace(".", ",") : "", unit: normUnit(v, g?.unit) };
    }
    return init;
  });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const solvable = vars.filter((v) => v.const == null && (v.key === formula.target.key || formula.inverse?.[v.key] !== undefined || true));

  async function run(e) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setRes(null);
    const givens = {};
    for (const v of vars) {
      if (v.key === unknown) continue;
      const raw = vals[v.key].value.trim().replace(",", ".");
      if (raw === "") continue;
      const num = Number(raw);
      if (Number.isNaN(num)) {
        setErr(`${v.symbol}: сан енгізіңіз (мысалы, 2,65).`);
        setBusy(false);
        return;
      }
      givens[v.key] = { value: num, unit: vals[v.key].unit };
    }
    try {
      setRes(await api("/api/calc", { method: "POST", body: { formula_id: formula.id, givens, unknown } }));
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card pad" style={{ display: "grid", gap: 14 }} onSubmit={run}>
      <div className="row"><CalcIcon size={20} color="var(--primary)" aria-hidden /><h2>Калькулятор</h2></div>
      <div className="field">
        <span className="lbl">Нені табамыз?</span>
        <Chips wrap label="Белгісіз шама" value={unknown} onChange={(k) => { setUnknown(k); setRes(null); }} items={solvable.map((v) => ({ value: v.key, label: `${v.symbol} — ${v.name.toLowerCase()}` }))} />
      </div>
      {vars.filter((v) => v.key !== unknown).map((v) => (
        <div className="field" key={v.key}>
          <label htmlFor={`c-${v.key}`}>{v.symbol} — {v.name}{v.const != null ? " (анықтамалық)" : ""}</label>
          <div className="control">
            <span className="mono" style={{ fontWeight: 600, color: "var(--navy)", minWidth: 28 }}>{v.symbol}</span>
            <input id={`c-${v.key}`} inputMode="decimal" placeholder="мәнін енгізіңіз" value={vals[v.key].value} onChange={(e) => setVals({ ...vals, [v.key]: { ...vals[v.key], value: e.target.value } })} />
            {v.units.length > 1 ? (
              <select className="unit" aria-label={`${v.symbol} өлшем бірлігі`} value={vals[v.key].unit} onChange={(e) => setVals({ ...vals, [v.key]: { ...vals[v.key], unit: e.target.value } })}>
                {v.units.map((u) => <option key={u.code} value={u.code}>{u.label}</option>)}
              </select>
            ) : <span style={{ fontWeight: 600, color: "var(--text-2)" }}>{v.units[0]?.label}</span>}
          </div>
        </div>
      ))}
      {err && <Alert type="error" title="Есептеу мүмкін болмады">{err}</Alert>}
      <Button type="submit" loading={busy} block>Есептеу</Button>
      {res && (
        <div className="result">
          <div className="answer"><span className="n">Нәтиже</span><span className="v">{res.answer}</span>{res.interpretation && <span style={{ color: "#fde7b0" }}>{res.interpretation}</span>}</div>
          <Steps steps={res.steps} />
        </div>
      )}
    </form>
  );
}
