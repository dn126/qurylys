import { Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { BookOpen, Sparkles } from "lucide-react-native";
import Calculator from "../../components/Calculator";
import { Badge, Button, C, Card, ErrorState, FormulaBox, Header, Screen, Skeleton, SkeletonList, T, mono, s } from "../../components/ui";
import { api } from "../../lib/api";
import { useAsync } from "../../lib/hooks";

export default function FormulaDetail() {
  const { id } = useLocalSearchParams();
  const f = useAsync(() => api(`/api/formulas/${id}`), [id]);
  const d = f.data;

  return (
    <Screen>
      <Header back="/formulas" title={d?.name || "Формула"} />
      {f.loading ? (
        <View style={{ gap: 12 }}><Skeleton h={34} w="70%" /><Skeleton h={64} r={14} /><SkeletonList n={3} /></View>
      ) : f.error ? <ErrorState error={f.error} onRetry={f.reload} /> : (
        <>
          <View style={{ gap: 6 }}>
            <Badge type="info">{d.category_name}</Badge>
            <Text style={T.h1}>{d.name}</Text>
            <Text style={T.bodyS}>{d.name_ru}</Text>
          </View>
          <FormulaBox>{d.formula}</FormulaBox>

          <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
            <View style={{ flexDirection: "row", backgroundColor: "#F1F4F9", paddingHorizontal: 14, paddingVertical: 10 }}>
              <Text style={[T.caption, { width: 52 }]}>Белгі</Text>
              <Text style={[T.caption, { flex: 1 }]}>Шама</Text>
              <Text style={[T.caption, { width: 84, textAlign: "right" }]}>Бірлік</Text>
            </View>
            {[{ ...d.target, target: true }, ...d.inputs].map((v) => (
              <View key={v.key} style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.border }}>
                <Text style={{ width: 52, fontFamily: mono, fontWeight: "800", color: v.target ? C.warning : C.navy, fontSize: 15 }}>{v.symbol}</Text>
                <Text style={{ flex: 1, color: C.text, fontSize: 14 }}>{v.name}{v.target ? " (ізделетін)" : v.const != null ? ` = ${String(v.const).replace(".", ",")}` : ""}</Text>
                <Text style={{ width: 84, textAlign: "right", color: C.text2, fontSize: 14 }}>{v.unit}</Text>
              </View>
            ))}
          </Card>

          {d.inverse && Object.keys(d.inverse).length > 0 && (
            <View style={{ gap: 8 }}>
              <Text style={T.h3}>Кері өрнектер</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {Object.entries(d.inverse).map(([k, v]) => (
                  <View key={k} style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border }}>
                    <Text style={{ fontFamily: mono, fontSize: 14, color: C.navy }}>{v}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {d.theory ? (
            <Card style={{ gap: 8 }}>
              <View style={s.row10}><BookOpen size={18} color={C.primary} /><Text style={T.h3}>Теория</Text></View>
              <Text style={{ fontSize: 15, lineHeight: 23, color: C.text2 }}>{d.theory}</Text>
            </Card>
          ) : null}

          {d.example && (
            <Card style={{ gap: 10, backgroundColor: C.primary50, borderColor: "#CFDDF3" }}>
              <Text style={T.h3}>Үлгі есеп</Text>
              <Text style={{ fontSize: 15, lineHeight: 22, color: C.text }}>{d.example.text}</Text>
              <Text style={{ fontFamily: mono, fontWeight: "700", color: C.navy }}>Жауабы: {d.example.answer}</Text>
              <Button small variant="navy" icon={Sparkles} title="ЖИ-мен шығару"
                onPress={() => router.navigate({ pathname: "/", params: { q: d.example.text, auto: "1", t: String(Date.now()) } })} />
            </Card>
          )}

          <Calculator key={d.id} formula={d} />
        </>
      )}
    </Screen>
  );
}
