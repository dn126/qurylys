import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Bot, CheckCircle2, Circle, Database, Eraser, Lightbulb, ScanSearch, Sigma, Sparkles } from "lucide-react-native";
import Calculator from "../../components/Calculator";
import { Alert, Badge, Button, C, Card, IconButton, ResultView, Screen, SkeletonList, T, s } from "../../components/ui";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useAsync } from "../../lib/hooks";

const STAGES = [
  [ScanSearch, "Есептің шартын талдау", "ЖИ берілген шамалар мен белгісізді анықтайды"],
  [Database, "Білім базасынан формула іздеу", "25 формула ішінен ең сәйкесі таңдалады"],
  [Sigma, "Бірліктерді түрлендіру және есептеу", "Тексерілген есептеу модулі"],
  [Lightbulb, "Шешімді түсіндіру", "Қадамдар, қорытынды және теория"],
];

const TAGS = [[Bot, "ЖИ талдау"], [Sigma, "25 формула"], [Sparkles, "Қадамдық шешім"]];

export default function Solve() {
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState(0);
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [prefill, setPrefill] = useState(null);
  const scroll = useRef(null);
  const examples = useAsync(() => api("/api/examples"), []);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStage((x) => Math.min(x + 1, STAGES.length - 1)), 650);
    return () => clearInterval(t);
  }, [busy]);

  useEffect(() => {
    if (params.q) {
      setText(String(params.q));
      if (params.auto) submit(String(params.q));
      router.setParams({ q: undefined, auto: undefined, t: undefined });
    }
  }, [params.t]);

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
      setData(await api("/api/solve", { method: "POST", body: { text: value } }));
      setTimeout(() => scroll.current?.scrollTo({ y: 330, animated: true }), 80);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const ex = (examples.data || []).filter((_, i) => [0, 4, 7, 12, 13, 21].includes(i));

  return (
    <Screen innerRef={scroll}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={T.caption}>Сәлем, {user.name.split(" ")[0]}!</Text>
          <Text style={T.h1} accessibilityRole="header">Есепті жазыңыз</Text>
        </View>
        <Pressable onPress={() => router.push("/profile")} accessibilityRole="button" accessibilityLabel="Профиль"
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.navy, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: C.amber, fontWeight: "800", fontSize: 18 }}>{user.name.slice(0, 1)}</Text>
        </Pressable>
      </View>

      <View style={{ backgroundColor: C.navy, borderRadius: 22, padding: 16, gap: 12 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {TAGS.map(([Icon, t]) => (
            <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.08)" }}>
              <Icon size={13} color={C.amber} /><Text style={{ color: "#DCE5F2", fontSize: 12, fontWeight: "600" }}>{t}</Text>
            </View>
          ))}
        </View>
        <TextInput value={text} onChangeText={setText} multiline maxLength={2000} accessibilityLabel="Есептің шарты"
          placeholder="Мысалы: Кірпіштің құрғақ массасы 2,6 кг, сумен қаныққаннан кейін 2,88 кг. Масса бойынша су сіңіргіштікті анықтаңыз."
          placeholderTextColor="#8193AD"
          style={{ minHeight: 130, maxHeight: 260, color: "#fff", fontSize: 16, lineHeight: 23, textAlignVertical: "top", padding: 14, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" }} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button variant="amber" title={busy ? "Шығарылуда…" : "Есептеу"} onPress={() => submit()} loading={busy} style={{ flex: 1 }} />
          {text && !busy ? <IconButton icon={Eraser} label="Тазалау" color="#DCE5F2" onPress={() => { setText(""); setData(null); setPrefill(null); }} style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.08)" }} /> : null}
        </View>
      </View>

      {err && <Alert type="error" title={err} />}

      {busy && (
        <Card style={{ gap: 12 }} accessibilityLiveRegion="polite">
          {STAGES.map(([Icon, t, d], i) => {
            const done = i < stage;
            const on = i === stage;
            return (
              <View key={t} style={[s.row10, { opacity: done || on ? 1 : 0.45 }]}>
                {done ? <CheckCircle2 size={22} color={C.success} /> : on ? <ActivityIndicator color={C.amber} /> : <Circle size={22} color={C.text3} />}
                <Icon size={18} color={on ? C.navy : C.text3} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: C.text }}>{t}</Text>
                  <Text style={T.bodyS}>{d}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {data && <ResultView data={data} onPrefill={(d) => setPrefill(d)} />}
      {prefill && <Calculator key={prefill.id} formula={prefill.formula} prefill={prefill.prefill} />}

      {!data && !busy && (
        <View style={{ gap: 12 }}>
          <View style={[s.row10, { justifyContent: "space-between" }]}>
            <Text style={T.h3}>Үлгі есептермен бастаңыз</Text>
            <Pressable onPress={() => router.push("/formulas")} accessibilityRole="link" hitSlop={8}><Text style={{ color: C.primary, fontWeight: "700" }}>Барлығы</Text></Pressable>
          </View>
          {examples.loading ? <SkeletonList n={3} h={96} /> : ex.map((e) => (
            <Card key={e.formula_id} label={`Үлгі есеп: ${e.name}`} onPress={() => { setText(e.text); submit(e.text); }} style={{ gap: 6 }}>
              <Badge type="info">{e.category_name}</Badge>
              <Text style={{ fontSize: 16, fontWeight: "700", color: C.text }}>{e.name}</Text>
              <Text style={T.bodyS} numberOfLines={2}>{e.text}</Text>
            </Card>
          ))}
          <Card style={{ gap: 10 }}>
            <Text style={T.h3}>Шартты қалай жазған дұрыс?</Text>
            {["Әр шаманы өлшем бірлігімен жазыңыз: 2,6 кг, 19,2 см³, 320 кН.", "Нені табу керек екенін көрсетіңіз: «...анықтаңыз».", "Өлшемдерді «250×120×65 мм» түрінде жазуға болады.", "Теориялық сұрақ та қоюға болады: «Жұмсару коэффициенті не көрсетеді?»"].map((t) => (
              <View key={t} style={{ flexDirection: "row", gap: 8 }}><CheckCircle2 size={18} color={C.success} style={{ marginTop: 1 }} /><Text style={[T.bodyS, { flex: 1 }]}>{t}</Text></View>
            ))}
          </Card>
        </View>
      )}
    </Screen>
  );
}
