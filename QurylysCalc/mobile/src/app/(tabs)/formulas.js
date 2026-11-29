import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { router } from "expo-router";
import { ChevronRight, Search, SearchX } from "lucide-react-native";
import { Badge, C, Card, Chips, Empty, ErrorState, Field, Header, Screen, SkeletonList, T, mono } from "../../components/ui";
import { api } from "../../lib/api";
import { useAsync } from "../../lib/hooks";

export default function Formulas() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const cats = useAsync(() => api("/api/categories"), []);
  const list = useAsync(() => api("/api/formulas"), []);

  const items = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (list.data || []).filter((f) => (cat === "all" || f.category === cat)
      && (!t || [f.name, f.name_ru, f.formula, f.target.symbol].some((x) => x.toLowerCase().includes(t))));
  }, [list.data, q, cat]);

  return (
    <Screen onRefresh={list.refresh} refreshing={list.refreshing}>
      <Header subtitle="Білім базасы" title="Формулалар" />
      <Field icon={Search} value={q} onChangeText={setQ} placeholder="Іздеу: кеуектілік, беріктік, В/Ц…" accessibilityLabel="Формула іздеу" />
      <Chips value={cat} onChange={setCat} items={[{ value: "all", label: `Барлығы${list.data ? ` · ${list.data.length}` : ""}` }, ...(cats.data || []).map((c) => ({ value: c.id, label: `${c.name} · ${c.count}` }))]} />
      {list.loading ? <SkeletonList n={6} /> : list.error ? <ErrorState error={list.error} onRetry={list.reload} /> : items.length === 0 ? (
        <Empty icon={SearchX} title="Формула табылмады" text="Басқа сөзбен іздеп көріңіз немесе санатты өзгертіңіз." />
      ) : (
        <View style={{ gap: 10 }}>
          {items.map((f) => (
            <Card key={f.id} label={f.name} onPress={() => router.push(`/formula/${f.id}`)} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: C.amber50, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontFamily: mono, fontWeight: "800", fontSize: 18, color: C.navy }}>{f.target.symbol}</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ fontSize: 16, fontWeight: "700", color: C.text }}>{f.name}</Text>
                <Text style={{ fontFamily: mono, fontSize: 13, color: C.text2 }} numberOfLines={1}>{f.formula}</Text>
                <Badge type="neutral">{f.category_name}</Badge>
              </View>
              <ChevronRight size={20} color={C.text3} />
            </Card>
          ))}
          <Text style={[T.bodyS, { textAlign: "center" }]}>{items.length} формула</Text>
        </View>
      )}
    </Screen>
  );
}
