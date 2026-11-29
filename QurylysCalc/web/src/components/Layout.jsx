import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, Bot, FlaskConical, HardHat, History, Library, Sigma } from "lucide-react";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";
import { Logo } from "./ui";

export const NAV = [
  { to: "/", label: "Есеп шығару", short: "Есеп", icon: Bot, end: true },
  { to: "/formulas", label: "Формулалар", short: "Формула", icon: Sigma },
  { to: "/materials", label: "Анықтамалық", short: "Анықтама", icon: Library },
  { to: "/theory", label: "Теория", short: "Теория", icon: BookOpen },
  { to: "/history", label: "Тарих", short: "Тарих", icon: History },
];

export default function Layout() {
  const health = useAsync(() => api("/api/health"), []);
  const ai = health.data?.ai;
  return (
    <div className="app">
      <a href="#main" className="sr-only">Негізгі мазмұнға өту</a>
      <aside className="side" aria-label="Негізгі мәзір">
        <div style={{ padding: "6px 6px 28px" }}><Logo light /></div>
        <nav>{NAV.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><Icon size={21} aria-hidden />{label}</NavLink>)}</nav>
        <div className="ai-card">
          <div className="row" style={{ gap: 8, color: "#fff", fontWeight: 600 }}><FlaskConical size={16} aria-hidden />ЖИ модулі</div>
          <span>{ai ? `Қосулы: ${ai.provider} · ${ai.model}` : "Ережелік режим (ЖИ кілті қосылмаған)"}</span>
          <span>{health.data?.formulas ?? "…"} формула · 16 материал</span>
        </div>
      </aside>
      <nav className="rail" aria-label="Негізгі мәзір">
        <span className="logo light" style={{ marginBottom: 14 }}><span className="mark"><HardHat size={22} aria-hidden /></span></span>
        {NAV.map(({ to, short, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><span className="pill"><Icon size={23} aria-hidden /></span>{short}</NavLink>)}
      </nav>
      <main id="main" className="main"><Outlet /></main>
      <nav className="tabbar" aria-label="Негізгі мәзір">
        {NAV.map(({ to, short, icon: Icon, end }) => <NavLink key={to} to={to} end={end}><span className="pill"><Icon size={23} aria-hidden /></span>{short}</NavLink>)}
      </nav>
    </div>
  );
}
