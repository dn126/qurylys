import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { ChevronDown, ChevronUp, Search, SearchX } from "lucide-react-native";
import { Badge, C, Card, Empty, ErrorState, Field, Header, Screen, Seg, SkeletonList, T, mono, s } from "../../components/ui";
import { api } from "../../lib/api";
import { useAsync } from "../../lib/hooks";

const PROPS = [
  ["rho", "ρ, г/см³"],
  ["rho_m", "ρₘ, кг/м³"],
  ["porosity", "П, %"],
  ["water_abs", "Wₘ, %"],
  ["strength", "R, МПа"],
  ["lam", "λ, Вт/(м·°C)"],
];

function Materials() {
  const [q, setQ] = useState("");
  const m = useAsync(() => api("/api/materials"), []);
  const items = useMemo(() => (m.data || []).filter((x) => !q.trim() || (x.name + x.group).toLowerCase().includes(q.trim().toLowerCase())), [m.data, q]);
  if (m.loading) return <SkeletonList n={5} h={150} />;
  if (m.error) return <ErrorState error={m.error} onRetry={m.reload} />;
  return (
    <View style={{ gap: 12 }}>
      <Field icon={Search} value={q} onChangeText={setQ} placeholder="Материал іздеу" accessibilityLabel="Материал іздеу" />
      {items.length === 0 ? <Empty icon={SearchX} title="Материал табылмады" /> : items.map((x) => (
        <Card key={x.id} style={{ gap: 10 }}>
          <View style={{ gap: 4 }}>
            <Badge type="amber">{x.group}</Badge>
            <Text style={{ fontSize: 17, fontWeight: "700", color: C.text }}>{x.name}</Text>
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PROPS.filter(([k]) => x[k] != null && x[k] !== "").map(([k, l]) => (
              <View key={k} style={{ width: "31%", flexGrow: 1, padding: 8, borderRadius: 10, backgroundColor: "#F4F6FA" }}>
                <Text style={{ fontSize: 11, color: C.text3, fontWeight: "600" }}>{l}</Text>
                <Text style={{ fontFamily: mono, fontSize: 14, fontWeight: "700", color: C.navy }}>{String(x[k]).replace(".", ",")}</Text>
              </View>
            ))}
          </View>
          {x.note ? <Text style={T.bodyS}>{x.note}</Text> : null}
        </Card>
      ))}
    </View>
  );
}

function Units() {
  const u = useAsync(() => api("/api/units"), []);
  if (u.loading) return <SkeletonList n={5} h={110} />;
  if (u.error) return <ErrorState error={u.error} onRetry={u.reload} />;
  return (
    <View style={{ gap: 12 }}>
      {u.data.map((g) => (
        <Card key={g.q} style={{ gap: 8 }}>
          <Text style={T.h3}>{g.q}</Text>
          {g.rows.map((r) => (
            <View key={r} style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.amber50 }}>
              <Text selectable style={{ fontFamily: mono, fontSize: 14, color: C.navy }}>{r}</Text>
            </View>
          ))}
        </Card>
      ))}
    </View>
  );
}

function Theory() {
  const t = useAsync(() => api("/api/theory"), []);
  const [open, setOpen] = useState("physical");
  if (t.loading) return <SkeletonList n={6} h={64} />;
  if (t.error) return <ErrorState error={t.error} onRetry={t.reload} />;
  return (
    <View style={{ gap: 10 }}>
      {t.data.map((x) => {
        const on = open === x.id;
        return (
          <Card key={x.id} style={{ padding: 0, overflow: "hidden" }}>
            <Pressable onPress={() => setOpen(on ? null : x.id)} accessibilityRole="button" accessibilityState={{ expanded: on }}
              style={[s.row10, { padding: 16, minHeight: 56 }]}>
              <Text style={[T.h3, { flex: 1 }]}>{x.title}</Text>
              {on ? <ChevronUp size={20} color={C.text2} /> : <ChevronDown size={20} color={C.text2} />}
            </Pressable>
            {on && (
              <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 10 }}>
                {x.body.map((p, i) => <Text key={i} style={{ fontSize: 15, lineHeight: 23, color: C.text2 }}>{p}</Text>)}
              </View>
            )}
          </Card>
        );
      })}
    </View>
  );
}

export default function Reference() {
  const [tab, setTab] = useState("materials");
  return (
    <Screen>
      <Header subtitle="Анықтамалық" title={tab === "materials" ? "Материалдар" : tab === "units" ? "Бірліктер" : "Теория"} />
      <Seg value={tab} onChange={setTab} items={[["materials", "Материалдар"], ["units", "Бірліктер"], ["theory", "Теория"]]} />
      {tab === "materials" ? <Materials /> : tab === "units" ? <Units /> : <Theory />}
    </Screen>
  );
}
