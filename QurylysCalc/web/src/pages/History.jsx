import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, Bot, History as HistoryIcon, Sigma, ThumbsDown, ThumbsUp, Trash2, TriangleAlert } from "lucide-react";
import { Alert, Button, Empty, ErrorState, Loading, ResultView, TopBar } from "../components/ui";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";

function when(iso) {
  const d = new Date(/Z|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + "Z");
  return d.toLocaleString("kk-KZ", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function History() {
  const { data, loading, error, reload } = useAsync(() => api("/api/history"), []);
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <TopBar sub="Шешілген есептер" title="Тарих" />
      {loading ? <Loading text="Тарих жүктелуде…" /> : error ? <ErrorState error={error} onRetry={reload} /> : data.length ? data.map((h) => {
        const err = h.kind === "error" || h.kind === "unknown";
        const Icon = h.kind === "theory" ? BookOpen : err ? TriangleAlert : h.mode === "ai" ? Bot : Sigma;
        return (
          <Link key={h.id} to={`/history/${h.id}`} className="card hist">
            <span className="ic" style={{ background: err ? "var(--amber-50)" : h.mode === "ai" ? "var(--violet-50)" : "var(--primary-50)", color: err ? "var(--amber-700)" : h.mode === "ai" ? "var(--violet)" : "var(--primary)" }}><Icon size={20} aria-hidden /></span>
            <div style={{ flex: 1, minWidth: 0, display: "grid", gap: 4 }}>
              <span className="small" style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{h.question}</span>
              <span className="mono small" style={{ fontWeight: 600, color: err ? "var(--amber-700)" : "var(--navy)" }}>{err ? "Шешілмеді — деректер толық емес" : h.answer}</span>
              <span className="tiny">{when(h.created_at)}{h.formula_name ? ` · ${h.formula_name}` : ""}</span>
            </div>
            {h.rating === 1 && <ThumbsUp size={18} color="var(--success)" aria-label="Пайдалы" />}
            {h.rating === -1 && <ThumbsDown size={18} color="var(--error)" aria-label="Пайдалы емес" />}
          </Link>
        );
      }) : <Empty icon={HistoryIcon} title="Әзірге шешілген есеп жоқ" action={<Link className="btn primary" to="/">Алғашқы есепті шығару</Link>}>Шығарылған есептер осында сақталады.</Empty>}
    </div>
  );
}

export function HistoryDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [confirm, setConfirm] = useState(false);
  const { data, loading, error, reload } = useAsync(() => api(`/api/history/${id}`), [id]);
  if (loading) return <Loading text="Шешім жүктелуде…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  async function del() {
    await api(`/api/history/${id}`, { method: "DELETE" });
    nav("/history", { replace: true });
  }
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <TopBar back="/history" title="Шешім" right={<button className="icon-btn" aria-label="Жою" onClick={() => setConfirm(true)}><Trash2 size={20} color="var(--error)" /></button>} />
      {confirm && <Alert type="warning" title="Бұл шешімді тарихтан жоясыз ба?" action={<div className="row" style={{ marginTop: 8 }}><Button sm onClick={del} style={{ background: "var(--error)" }}>Жою</Button><Button sm variant="outline" onClick={() => setConfirm(false)}>Қалдыру</Button></div>}>Әрекетті қайтару мүмкін емес.</Alert>}
      <div className="card pad"><span className="caps">Есептің шарты</span><p style={{ marginTop: 6 }}>{data.question}</p></div>
      <ResultView data={data} />
      <Button variant="outline" onClick={() => nav("/", { state: { text: data.question } })}>Шартты өзгертіп, қайта шығару</Button>
    </div>
  );
}
