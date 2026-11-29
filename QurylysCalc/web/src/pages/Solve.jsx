import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bot, CheckCircle2, Circle, Database, Eraser, Lightbulb, Loader2, ScanSearch, Sigma, Sparkles } from "lucide-react";
import Calculator from "../components/Calculator";
import { Alert, Button, ResultView, TopBar } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useAsync } from "../lib/hooks";

const STAGES = [
  [ScanSearch, "Есептің шартын талдау", "ЖИ берілген шамалар мен белгісізді анықтайды"],
  [Database, "Білім базасынан формула іздеу", "25 формула ішінен ең сәйкесі таңдалады"],
  [Sigma, "Бірліктерді түрлендіру және есептеу", "Тексерілген есептеу модулі"],
  [Lightbulb, "Шешімді түсіндіру", "Қадамдар, қорытынды және теория"],
];

export default function Solve() {
  const { user } = useAuth();
  const loc = useLocation();
  const [text, setText] = useState(loc.state?.text || "");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [prefill, setPrefill] = useState(null);
  const resRef = useRef(null);
  const examples = useAsync(() => api("/api/examples"), []);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStage((s) => Math.min(s + 1, STAGES.length - 1)), 650);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    if (loc.state?.text && loc.state?.auto) submit(loc.state.text);
  }, []);

  async function submit(value = text) {
    if (value.trim().length < 3) {
      setErr("Есептің шартын жазыңыз.");
      return;
    }
    setBusy(true);
    setStage(0);
    setErr(null);
    setData(null);
    setPrefill(null);
    try {
      const d = await api("/api/solve", { method: "POST", body: { text: value } });
      setData(d);
      setTimeout(() => resRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const ex = (examples.data || []).filter((_, i) => [0, 4, 7, 12, 13, 21].includes(i));

  return (
    <div className="page">
      <TopBar sub={`Сәлем, ${user.name.split(" ")[0]}!`} title="Есепті жазыңыз" right={<Link to="/profile" className="avatar" aria-label="Профиль">{user.name.slice(0, 1)}</Link>} />
      <div className="layout-2">
        <div className="page">
          <form className="hero" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <div className="meta">
              <span className="tag"><Bot size={14} aria-hidden />ЖИ талдау</span>
              <span className="tag"><Sigma size={14} aria-hidden />25 формула</span>
              <span className="tag"><Sparkles size={14} aria-hidden />Қадамдық шешім</span>
            </div>
            <label htmlFor="problem" className="sr-only">Есептің шарты</label>
            <textarea id="problem" className="ta" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
              placeholder="Мысалы: Кірпіштің құрғақ массасы 2,6 кг, сумен қаныққаннан кейін 2,88 кг. Масса бойынша су сіңіргіштікті анықтаңыз."
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }} />
            <div className="row wrap" style={{ position: "relative", zIndex: 1 }}>
              <Button type="submit" variant="amber" loading={busy} style={{ flex: "1 1 200px" }}>{busy ? "Шығарылуда…" : "Есептеу"}</Button>
              {text && !busy && <Button type="button" variant="ghost" style={{ color: "#dbe6f6" }} onClick={() => { setText(""); setData(null); }}><Eraser size={18} />Тазалау</Button>}
            </div>
          </form>
          {err && <Alert type="error" title={err} />}
          {!data && !busy && ex.length > 0 && (
            <section style={{ display: "grid", gap: 10 }}>
              <div className="row between"><h3>Үлгі есептермен бастаңыз</h3><Link className="link" to="/formulas">Барлық формулалар</Link></div>
              <div className="grid two">
                {ex.map((e) => (
                  <button key={e.formula_id} className="card pad" style={{ textAlign: "left", border: 0, cursor: "pointer", display: "grid", gap: 6 }} onClick={() => { setText(e.text); submit(e.text); }}>
                    <span className="badge info" style={{ justifySelf: "start" }}>{e.category_name}</span>
                    <b>{e.name}</b>
                    <span className="small muted" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{e.text}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
          {busy && (
            <div className="pipeline" role="status" aria-live="polite">
              {STAGES.map(([Icon, t, d], i) => (
                <div key={t} className={`pipe${i === stage ? " on" : i < stage ? " done" : ""}`}>
                  {i < stage ? <CheckCircle2 size={22} aria-hidden /> : i === stage ? <Loader2 size={22} className="spin" aria-hidden /> : <Circle size={22} aria-hidden />}
                  <Icon size={18} aria-hidden />
                  <div><b>{t}</b><div className="small">{d}</div></div>
                </div>
              ))}
            </div>
          )}
          <div ref={resRef}>{data && <ResultView data={data} onPrefill={(d) => setPrefill(d)} />}</div>
          {prefill && <Calculator key={prefill.id} formula={prefill.formula} prefill={prefill.prefill} />}
        </div>
        <aside className="page sticky desktop-only">
          <div className="card pad" style={{ display: "grid", gap: 10 }}>
            <h3>Шартты қалай жазған дұрыс?</h3>
            {["Әр шаманы өлшем бірлігімен жазыңыз: 2,6 кг, 19,2 см³, 320 кН.", "Нені табу керек екенін көрсетіңіз: «...анықтаңыз», «...табыңыз».", "Қазақ немесе орыс тілінде жаза беріңіз.", "Өлшемдерді «250×120×65 мм» түрінде жазуға болады.", "Теориялық сұрақ та қоюға болады: «Жұмсару коэффициенті не көрсетеді?»"].map((t) => (
              <div key={t} className="row" style={{ alignItems: "flex-start" }}><CheckCircle2 size={18} color="var(--success)" style={{ flex: "none", marginTop: 2 }} aria-hidden /><span className="small muted">{t}</span></div>
            ))}
          </div>
          <div className="card pad" style={{ display: "grid", gap: 8 }}>
            <h3>Жүйе қалай жұмыс істейді?</h3>
            <p className="small muted">1) ЖИ модулі шартты талдап, білім базасынан формуланы және берілген шамаларды анықтайды. 2) Есептеу модулі бірліктерді түрлендіріп, нәтижені дәл есептейді. 3) Жүйе қадамдық шешім мен түсіндірме береді.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
