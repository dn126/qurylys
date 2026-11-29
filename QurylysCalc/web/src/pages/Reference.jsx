import { useState } from "react";
import { BookOpen, Box, Droplets, FlaskConical, Hammer, Layers, Library, Scale, Search, Thermometer } from "lucide-react";
import { Empty, ErrorState, Loading, TopBar } from "../components/ui";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";

const COLS = [["rho", "ρ, г/см³"], ["rho_m", "ρₘ, кг/м³"], ["porosity", "П, %"], ["water_abs", "Wₘ, %"], ["strength", "Rсығ, МПа"], ["lam", "λ, Вт/(м·°С)"]];

export function Materials() {
  const [q, setQ] = useState("");
  const { data, loading, error, reload } = useAsync(() => Promise.all([api("/api/materials"), api("/api/units")]), []);
  if (loading) return <Loading text="Анықтамалық жүктелуде…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const [mats, units] = data;
  const list = mats.filter((m) => `${m.name} ${m.group}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="page">
      <TopBar sub="Анықтамалық" title="Материалдардың қасиеттері" />
      <p className="small muted">Типтік (орташа) мәндер — оқу әдебиеті мен ГОСТ деректері бойынша. Нақты материалдың көрсеткіштері өндірушіге байланысты өзгеруі мүмкін.</p>
      <div className="control"><Search size={20} aria-hidden /><input aria-label="Материал іздеу" placeholder="Материал іздеу: кірпіш, бетон, гранит…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {list.length ? (
        <div className="grid three">
          {list.map((m) => (
            <article key={m.id} className="card pad" style={{ display: "grid", gap: 10 }}>
              <div className="row between"><h3>{m.name}</h3><span className="badge info">{m.group}</span></div>
              <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 12px", margin: 0, fontSize: 14 }}>
                {COLS.map(([k, l]) => <div key={k} style={{ display: "contents" }}><dt className="muted">{l}</dt><dd className="mono" style={{ margin: 0, fontWeight: 600 }}>{String(m[k]).replace(".", ",")}</dd></div>)}
              </dl>
              <p className="small muted">{m.note}</p>
            </article>
          ))}
        </div>
      ) : <Empty icon={Library} title="Материал табылмады">Басқа атаумен іздеп көріңіз.</Empty>}
      <h2 style={{ marginTop: 8 }}>Өлшем бірліктерін түрлендіру</h2>
      <div className="grid three">
        {units.map((u) => <div key={u.q} className="card pad" style={{ display: "grid", gap: 6 }}><h3>{u.q}</h3>{u.rows.map((r) => <span key={r} className="mono small">{r}</span>)}</div>)}
      </div>
    </div>
  );
}

const ICONS = { scale: Scale, droplets: Droplets, hammer: Hammer, thermometer: Thermometer, layers: Layers, box: Box, flask: FlaskConical };

export function Theory() {
  const { data, loading, error, reload } = useAsync(() => api("/api/theory"), []);
  if (loading) return <Loading text="Теория жүктелуде…" />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <TopBar sub="Оқу материалдары" title="Теория" />
      {data.length ? data.map((t, i) => {
        const Icon = ICONS[t.icon] || BookOpen;
        return (
          <details key={t.id} className="acc" open={i === 0}>
            <summary><span style={{ width: 40, height: 40, borderRadius: 12, background: "var(--primary-50)", color: "var(--primary)", display: "grid", placeItems: "center" }}><Icon size={20} aria-hidden /></span>{t.title}</summary>
            <div className="body">{t.body.map((p) => <p key={p}>{p}</p>)}</div>
          </details>
        );
      }) : <Empty icon={BookOpen} title="Теория әзірге жоқ" />}
    </div>
  );
}
