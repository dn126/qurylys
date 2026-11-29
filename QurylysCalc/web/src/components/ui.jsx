import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle, Bot, Calculator, CheckCircle2, ChevronLeft, HardHat, Info, Loader2, Sigma, ThumbsDown, ThumbsUp, WifiOff, XCircle,
} from "lucide-react";
import { api } from "../lib/api";

export function Logo({ light }) {
  return (
    <span className={`logo${light ? " light" : ""}`}>
      <span className="mark"><HardHat size={22} aria-hidden /></span>
      <span>Qurylys<b>Calc</b></span>
    </span>
  );
}

export function Button({ variant = "primary", block, loading, children, className = "", sm, ...rest }) {
  return (
    <button className={`btn ${variant}${block ? " block" : ""}${sm ? " sm" : ""} ${className}`} disabled={loading || rest.disabled} {...rest}>
      {loading && <Loader2 size={18} className="spin" aria-hidden />}
      {children}
    </button>
  );
}

export function Field({ label, icon: Icon, error, helper, id, ...input }) {
  const fid = id || `f-${label}`;
  return (
    <div className="field">
      <label htmlFor={fid}>{label}</label>
      <div className={`control${error ? " invalid" : ""}`}>
        {Icon && <Icon size={20} aria-hidden />}
        <input id={fid} aria-invalid={!!error} {...input} />
      </div>
      {error ? <span className="helper err" role="alert"><AlertTriangle size={16} aria-hidden />{error}</span> : helper ? <span className="helper">{helper}</span> : null}
    </div>
  );
}

export function Chips({ items, value, onChange, wrap, label }) {
  return (
    <div className={`chips${wrap ? " wrap" : ""}`} role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.value} type="button" className="chip" aria-pressed={value === it.value} onClick={() => onChange(it.value)}>{it.label}</button>
      ))}
    </div>
  );
}

const AL = { error: XCircle, warning: AlertTriangle, info: Info, success: CheckCircle2 };

export function Alert({ type = "info", title, children, action }) {
  const Icon = AL[type];
  return (
    <div className={`alert ${type}`} role={type === "error" ? "alert" : "status"}>
      <Icon size={22} aria-hidden />
      <div className="b"><strong>{title}</strong>{children && <p>{children}</p>}{action}</div>
    </div>
  );
}

export function ModeBadge({ mode, provider, model }) {
  if (mode === "ai") return <span className="badge ai"><Bot size={14} aria-hidden />ЖИ · {provider === "gemini" ? "Gemini" : provider === "openai" ? "OpenAI" : provider === "anthropic" ? "Claude" : provider}{model ? ` (${model})` : ""}</span>;
  return <span className="badge rules"><Sigma size={14} aria-hidden />Ережелік модуль</span>;
}

export function Skeleton({ h = 16, w = "100%" }) {
  return <div className="skeleton" style={{ height: h, width: w }} aria-hidden />;
}

export function Loading({ text = "Жүктелуде…", rows = 3 }) {
  return (
    <div className="page" aria-busy="true">
      <div className="alert info" role="status"><Loader2 size={20} className="spin" aria-hidden /><div className="b"><strong>{text}</strong></div></div>
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="card pad" style={{ display: "grid", gap: 10 }}><Skeleton h={18} w="50%" /><Skeleton h={14} /><Skeleton h={14} w="70%" /></div>)}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="empty" role="alert">
      <div className="ic" style={{ background: "var(--error-50)", color: "var(--error)" }}>{error?.status ? <XCircle size={40} /> : <WifiOff size={40} />}</div>
      <h2 style={{ color: "var(--text)" }}>{error?.status ? "Деректерді жүктеу мүмкін болмады" : "Сервермен байланыс жоқ"}</h2>
      <p>{error?.message}</p>
      {onRetry && <Button onClick={onRetry}>Қайта көру</Button>}
    </div>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      <div className="ic"><Icon size={40} aria-hidden /></div>
      <h2 style={{ color: "var(--text)" }}>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function TopBar({ title, sub, back, right }) {
  const nav = useNavigate();
  return (
    <header className="topbar">
      {back && <button className="icon-btn" onClick={() => (window.history.length > 1 ? nav(-1) : nav(back))} aria-label="Артқа"><ChevronLeft size={22} /></button>}
      <div className="t">
        {sub && <div className="caps">{sub}</div>}
        <h1 style={back ? { fontSize: 22, lineHeight: "30px" } : undefined}>{title}</h1>
      </div>
      {right}
    </header>
  );
}

export function Steps({ steps }) {
  return (
    <ol className="steps" style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {steps.map((s, i) => {
        const textual = s.title === "Қорытынды" || s.title === "Белгісізді өрнектейміз" && s.lines[0].includes("сандық");
        return (
          <li key={i} className={`step${s.title === "Жауабы" ? " final" : ""}`}>
            <span className="no" aria-hidden>{i + 1}</span>
            <div>
              <h3>{s.title}</h3>
              <ul>{s.lines.map((l, j) => <li key={j} className={textual || (s.title === "Формула" && j > 0) ? "text" : ""}>{l}</li>)}</ul>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Rating({ solution }) {
  const [rating, setRating] = useState(solution.rating || 0);
  const [busy, setBusy] = useState(false);
  async function rate(v) {
    const next = rating === v ? 0 : v;
    setBusy(true);
    try {
      await api(`/api/history/${solution.id}/rate`, { method: "POST", body: { rating: next } });
      setRating(next);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="rate" aria-live="polite">
      <span className="small" style={{ fontWeight: 600, flex: 1 }}>{rating === 0 ? "Шешім пайдалы болды ма?" : rating === 1 ? "Рақмет! Пікіріңіз сақталды." : "Рақмет! Бұл есепті жақсартамыз."}</span>
      <button className="btn outline sm" aria-pressed={rating === 1} disabled={busy} onClick={() => rate(1)} aria-label="Пайдалы"><ThumbsUp size={18} />Иә</button>
      <button className="btn outline sm" aria-pressed={rating === -1} disabled={busy} onClick={() => rate(-1)} aria-label="Пайдалы емес"><ThumbsDown size={18} />Жоқ</button>
    </div>
  );
}

export function ResultView({ data, onPrefill }) {
  const r = data.result;
  return (
    <section className="result" aria-live="polite">
      <div className="row between wrap">
        <ModeBadge mode={data.mode} provider={data.provider} model={data.model} />
        {r && <Link className="link" to={`/formulas/${r.formula_id}`}><Calculator size={14} style={{ verticalAlign: -2 }} /> Калькуляторда ашу</Link>}
      </div>
      {data.warnings?.map((w) => <Alert key={w} type="warning" title={w} />)}
      {r && (
        <>
          <div className="answer">
            <span className="n">{r.formula_name} · {r.formula_name_ru}</span>
            <span className="v">{r.answer}</span>
            {r.interpretation && <span style={{ color: "#fde7b0", fontSize: 15 }}>{r.interpretation}</span>}
          </div>
          {data.ai?.reasoning && <div className="ai-box"><span className="h"><Bot size={18} aria-hidden />Неге осы формула?</span><p>{data.ai.reasoning}</p></div>}
          <div className="formula-box" aria-label="Формула">{r.formula}</div>
          <Steps steps={r.steps} />
          {data.ai?.explanation && <div className="ai-box"><span className="h"><Bot size={18} aria-hidden />{data.mode === "ai" ? "ЖИ түсіндірмесі" : "Теориялық түсіндірме"}</span><p>{data.ai.explanation}</p></div>}
        </>
      )}
      {data.kind === "theory" && data.theory && (
        <div className="card pad" style={{ display: "grid", gap: 10 }}>
          <span className="badge info" style={{ justifySelf: "start" }}>Теориялық сұрақ</span>
          <h2>{data.theory.title}</h2>
          {data.theory.answer.split("\n\n").map((p, i) => <p key={i} className="muted">{p}</p>)}
        </div>
      )}
      {!r && data.error && (
        <Alert type={data.kind === "unsupported" ? "info" : "warning"} title={data.kind === "unsupported" ? "Пәнге қатысы жоқ сұрақ" : "Есепті толық шешу мүмкін болмады"}
          action={data.formula && onPrefill && <button className="link" onClick={() => onPrefill(data)}>Мәндерді қолмен енгізу → {data.formula.name}</button>}>
          {data.error}
        </Alert>
      )}
      {!r && data.suggestions?.length > 0 && data.kind !== "theory" && (
        <div className="card pad" style={{ display: "grid", gap: 8 }}>
          <span className="small" style={{ fontWeight: 600 }}>Мүмкін болатын формулалар:</span>
          <div className="chips wrap">{data.suggestions.map((s) => <Link key={s.id} className="chip" to={`/formulas/${s.id}`}>{s.name}</Link>)}</div>
        </div>
      )}
      {data.id && <Rating solution={data} />}
    </section>
  );
}
