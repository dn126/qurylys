import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bot, Lock, Mail, Sigma, User, Zap } from "lucide-react";
import { Alert, Button, Field, Logo } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { signIn } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null);
  const go = () => nav(loc.state?.from || "/", { replace: true });

  async function submit(e) {
    e.preventDefault();
    setBusy("form");
    setErr(null);
    try {
      signIn(await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", { method: "POST", body: mode === "login" ? { email: form.email, password: form.password } : form }));
      go();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(null);
    }
  }

  async function demo() {
    setBusy("demo");
    setErr(null);
    try {
      signIn(await api("/api/auth/demo", { method: "POST" }));
      go();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="auth">
      <section className="brand" aria-hidden>
        <Logo light />
        <div style={{ display: "grid", gap: 18 }}>
          <h1 style={{ fontSize: 44, lineHeight: "52px" }}>Құрылыс материалдары есептерін ЖИ көмегімен қадам бойынша шешу</h1>
          <p style={{ color: "#c3cfe2", fontSize: 18, maxWidth: 520 }}>Есептің шартын жазыңыз — жүйе формуланы табады, мәндерді қояды, бірліктерді түрлендіреді және әр қадамды түсіндіреді.</p>
          <div style={{ display: "grid", gap: 12 }}>
            {[[Bot, "ЖИ есептің шартын талдап, формуланы таңдайды"], [Sigma, "25 формула, 16 материал, 7 теория тақырыбы"], [Zap, "Есептеу тексерілген модульмен — қатесіз"]].map(([I, t]) => (
              <div key={t} className="row" style={{ color: "#dbe6f6" }}><span style={{ width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,.1)", display: "grid", placeItems: "center", color: "#f59e0b" }}><I size={20} /></span>{t}</div>
            ))}
          </div>
        </div>
        <span style={{ color: "#8ea3c4", fontSize: 13 }}>Qurylys Team · «Жасанды интеллект негіздері» емтихандық жобасы · 2026</span>
      </section>
      <div className="form">
        <div className="box">
          <Logo />
          <div><h1 style={{ fontSize: 28 }}>{mode === "login" ? "Қош келдіңіз!" : "Тіркелу"}</h1><p className="muted">Есептерді сақтау үшін аккаунтқа кіріңіз немесе демо режимді қолданыңыз.</p></div>
          <Button variant="amber" block loading={busy === "demo"} onClick={demo}><Zap size={18} aria-hidden />Демо режимде кіру</Button>
          <div className="row" style={{ color: "var(--text-3)", fontSize: 13 }}><span style={{ flex: 1, height: 1, background: "var(--border)" }} />немесе<span style={{ flex: 1, height: 1, background: "var(--border)" }} /></div>
          <div className="seg" role="group" aria-label="Режим">
            <button type="button" aria-pressed={mode === "login"} onClick={() => setMode("login")}>Кіру</button>
            <button type="button" aria-pressed={mode === "register"} onClick={() => setMode("register")}>Тіркелу</button>
          </div>
          {err && <Alert type="error" title={err} />}
          <form onSubmit={submit} style={{ display: "grid", gap: 14 }} noValidate>
            {mode === "register" && <Field label="Аты-жөні" icon={User} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Мысалы: Аружан Ахметжанова" />}
            <Field label="E-mail" icon={Mail} type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="demo@qurylys.kz" />
            <Field label="Құпиясөз" icon={Lock} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} helper={mode === "register" ? "Кемінде 6 таңба" : "Тест: demo@qurylys.kz / Qurylys2026"} />
            <Button type="submit" block loading={busy === "form"}>{mode === "login" ? "Кіру" : "Аккаунт жасау"}</Button>
          </form>
        </div>
      </div>
    </div>
  );
}
