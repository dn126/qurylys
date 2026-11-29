import { useNavigate } from "react-router-dom";
import { Bot, LogOut, Users } from "lucide-react";
import { Button, TopBar } from "../components/ui";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useAsync } from "../lib/hooks";

const TEAM = [["Ахметжанова Аружан", "Жоба жетекшісі (капитан)"], ["Есенгельдиева Жанэль", "Прототип әзірлеушісі"], ["Дүзбағамбет Гүлжауһар", "ЖИ инженері және деректер талдаушысы"], ["Садуллаев Шахзод", "Есептерді тексеру және контент"]];

export default function Profile() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const st = useAsync(() => Promise.all([api("/api/stats"), api("/api/health")]), []);
  const [s, h] = st.data || [null, null];
  return (
    <div className="page" style={{ maxWidth: 860 }}>
      <TopBar back="/" title="Профиль" />
      <div className="card pad row">
        <span className="avatar" style={{ width: 64, height: 64, fontSize: 24 }}>{user.name.slice(0, 1)}</span>
        <div style={{ flex: 1 }}><h2>{user.name}</h2><span className="small muted">{user.email} · {user.role}</span></div>
      </div>
      <div className="grid three">
        {[["Барлық сұрақ", s?.total], ["Шешілген есеп", s?.solved], ["ЖИ арқылы", s?.ai], ["Пайдалы деп бағаланды", s?.liked]].map(([l, v]) => <div key={l} className="stat"><b>{v ?? "…"}</b><span className="small muted">{l}</span></div>)}
      </div>
      {s?.top?.length > 0 && <div className="card pad" style={{ display: "grid", gap: 8 }}><h3>Жиі қолданылған формулалар</h3>{s.top.map((t) => <div key={t.id} className="row between small"><span>{t.name}</span><b>{t.count}</b></div>)}</div>}
      <div className="card pad" style={{ display: "grid", gap: 8 }}>
        <div className="row"><Bot size={20} color="var(--violet)" /><h3>ЖИ модулі</h3></div>
        <p className="small muted">{h?.ai ? `Қосулы: ${h.ai.provider} · ${h.ai.model}. ЖИ есептің шартын талдап, формула мен шамаларды анықтайды; есептеуді тексерілген модуль орындайды.` : "ЖИ кілті серверде қосылмаған — есептер ережелік модульмен (кілт сөздер мен бірліктер бойынша) талданады."}</p>
      </div>
      <div className="card pad" style={{ display: "grid", gap: 8 }}>
        <div className="row"><Users size={20} color="var(--primary)" /><h3>Qurylys Team</h3></div>
        {TEAM.map(([n, r]) => <div key={n} className="row between small"><span>{n}</span><span className="muted">{r}</span></div>)}
      </div>
      <Button variant="outline" onClick={async () => { await signOut(); nav("/login", { replace: true }); }} style={{ color: "var(--error)", borderColor: "var(--error)" }}><LogOut size={18} />Шығу</Button>
    </div>
  );
}
