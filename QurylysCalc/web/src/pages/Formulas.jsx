import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Play, Search, Sigma } from "lucide-react";
import Calculator from "../components/Calculator";
import { Chips, Empty, ErrorState, Loading, TopBar } from "../components/ui";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";

export function Formulas() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const cats = useAsync(() => api("/api/categories"), []);
  const { data, loading, error, reload } = useAsync(() => api("/api/formulas", { params: { q, category: cat } }), [q, cat]);
  return (
    <div className="page">
      <TopBar sub="Білім базасы" title="Формулалар" />
      <div className="control"><Search size={20} aria-hidden /><input aria-label="Формула іздеу" placeholder="Іздеу: кеуектілік, водопоглощение, В/Ц…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Chips label="Бөлім" value={cat} onChange={setCat} items={[{ value: "", label: "Барлығы" }, ...(cats.data || []).map((c) => ({ value: c.id, label: `${c.name} · ${c.count}` }))]} />
      {loading ? <Loading text="Формулалар жүктелуде…" /> : error ? <ErrorState error={error} onRetry={reload} /> : data.length ? (
        <div className="grid three">
          {data.map((f) => (
            <Link key={f.id} to={`/formulas/${f.id}`} className="card fcard">
              <span className="tiny">{f.category_name}</span>
              <h3>{f.name}</h3>
              <span className="small muted">{f.name_ru}</span>
              <div className="f">{f.formula}</div>
            </Link>
          ))}
        </div>
      ) : <Empty icon={Sigma} title="Формула табылмады">«{q}» бойынша нәтиже жоқ. Басқа сөзбен іздеп көріңіз (қазақша немесе орысша).</Empty>}
    </div>
  );
}

export function FormulaDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { data: f, loading, error, reload } = useAsync(() => api(`/api/formulas/${id}`), [id]);
  if (loading) return <Loading text="Формула жүктелуде…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const vars = [f.target, ...f.inputs];
  return (
    <div className="page">
      <TopBar back="/formulas" sub={f.category_name} title={f.name} />
      <div className="layout-2">
        <div className="page">
          <div className="card pad" style={{ display: "grid", gap: 12 }}>
            <span className="small muted">{f.name_ru}</span>
            <div className="formula-box">{f.formula}</div>
            <div className="scroll-x">
              <table className="table">
                <thead><tr><th>Белгі</th><th>Шама</th><th>Бірлік</th></tr></thead>
                <tbody>{vars.map((v) => <tr key={v.key}><td className="mono">{v.symbol}</td><td>{v.name}{v.const != null ? ` (= ${String(v.const).replace(".", ",")})` : ""}</td><td>{v.unit || "—"}</td></tr>)}</tbody>
              </table>
            </div>
            {Object.keys(f.inverse || {}).length > 0 && (
              <div style={{ display: "grid", gap: 6 }}><span className="lbl">Кері өрнектер</span><div className="chips wrap">{Object.values(f.inverse).map((x) => <span key={x} className="chip mono" style={{ cursor: "default" }}>{x}</span>)}</div></div>
            )}
          </div>
          <div className="card pad" style={{ display: "grid", gap: 8 }}><h3>Теория</h3><p className="muted">{f.theory}</p></div>
          <div className="card pad" style={{ display: "grid", gap: 10 }}>
            <h3>Үлгі есеп</h3>
            <p>{f.example.text}</p>
            <p className="small muted">Жауабы: <b className="mono" style={{ color: "var(--navy)" }}>{f.example.answer}</b></p>
            <button className="btn outline sm" style={{ justifySelf: "start" }} onClick={() => nav("/", { state: { text: f.example.text, auto: true } })}><Play size={16} />ЖИ-мен шығару</button>
          </div>
        </div>
        <div className="sticky"><Calculator key={f.id} formula={f} /></div>
      </div>
    </div>
  );
}
