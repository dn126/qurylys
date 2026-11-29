import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import {
  AlertTriangle, Bot, CheckCircle2, ChevronLeft, Cpu, HardHat, Info, SearchX, ThumbsDown, ThumbsUp, WifiOff, XCircle,
} from "lucide-react-native";
import { api } from "../lib/api";
import { C, T, mono, shadow } from "../lib/theme";

export { C, T, mono };

export function Screen({ children, scroll = true, onRefresh, refreshing, footer, bg = C.bg, edges = ["top"], innerRef }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={edges}>
      {scroll ? (
        <ScrollView ref={innerRef} contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.primary} /> : undefined}>
          {children}
        </ScrollView>
      ) : (
        <View style={[s.screen, { flex: 1 }]}>{children}</View>
      )}
      {footer && <View style={s.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

export function Logo({ dark, size = 22 }) {
  return (
    <View style={s.row10} accessible accessibilityLabel="QurylysCalc">
      <View style={[s.mark, { backgroundColor: dark ? "rgba(255,255,255,0.1)" : C.navy }]}>
        <HardHat size={size} color={C.amber} />
      </View>
      <Text style={{ fontSize: 22, fontWeight: "800", color: dark ? "#fff" : C.text }}>
        Qurylys<Text style={{ color: C.amber }}>Calc</Text>
      </Text>
    </View>
  );
}

export function IconButton({ icon: Icon, label, onPress, color = C.text, style }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [s.iconBtn, pressed && { backgroundColor: C.border }, style]}>
      <Icon size={22} color={color} />
    </Pressable>
  );
}

export function Header({ title, subtitle, back, right }) {
  if (back) {
    return (
      <View style={s.header}>
        <IconButton icon={ChevronLeft} label="Артқа" onPress={() => (router.canGoBack() ? router.back() : router.replace(back))} />
        <Text style={[T.h3, { flex: 1, textAlign: "center" }]} accessibilityRole="header" numberOfLines={1}>{title}</Text>
        {right || <View style={{ width: 48 }} />}
      </View>
    );
  }
  return (
    <View style={s.header}>
      <View style={{ flex: 1 }}>
        {subtitle ? <Text style={T.caption}>{subtitle}</Text> : null}
        <Text style={T.h1} accessibilityRole="header">{title}</Text>
      </View>
      {right}
    </View>
  );
}

const BTN = {
  primary: { bg: C.primary, fg: "#fff" },
  amber: { bg: C.amber, fg: C.navy },
  navy: { bg: C.navy, fg: "#fff" },
  outline: { bg: "#fff", fg: C.primary, border: C.primary },
  ghost: { bg: "transparent", fg: C.primary },
  danger: { bg: C.error, fg: "#fff" },
};

export function Button({ title, variant = "primary", onPress, disabled, loading, icon: Icon, style, small, label }) {
  const v = BTN[variant];
  const off = disabled || loading;
  return (
    <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label || title} accessibilityState={{ disabled: off, busy: loading }}
      style={({ pressed }) => [s.btn, small && { minHeight: 44, paddingVertical: 8, paddingHorizontal: 14 },
        { backgroundColor: off && variant !== "ghost" ? C.border : v.bg, borderColor: off ? C.border : v.border || "transparent" },
        pressed && !off && { opacity: 0.85 }, style]}>
      {loading ? <ActivityIndicator color={C.text3} /> : Icon ? <Icon size={18} color={off ? C.text3 : v.fg} /> : null}
      {title ? <Text style={[T.button, { color: off ? C.text3 : v.fg }, small && { fontSize: 14 }]}>{title}</Text> : null}
    </Pressable>
  );
}

export function Field({ label, icon: Icon, error, helper, right, multiline, ...input }) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={{ fontSize: 14, fontWeight: "600", color: C.text }}>{label}</Text> : null}
      <View style={[s.control, multiline && { alignItems: "flex-start", paddingVertical: 12 }, focus && { borderColor: C.primary, borderWidth: 2 }, error && { borderColor: C.error, borderWidth: 2 }]}>
        {Icon && <Icon size={20} color={error ? C.error : C.text3} />}
        <TextInput style={[s.input, multiline && { minHeight: 110, textAlignVertical: "top" }]} placeholderTextColor={C.text3}
          accessibilityLabel={label} accessibilityHint={error || helper} multiline={multiline}
          onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} {...input} />
        {right}
      </View>
      {error ? (
        <View style={s.row6} accessibilityLiveRegion="polite"><AlertTriangle size={16} color={C.error} /><Text style={{ color: C.error, fontSize: 14, flex: 1 }}>{error}</Text></View>
      ) : helper ? <Text style={T.bodyS}>{helper}</Text> : null}
    </View>
  );
}

export function Chips({ items, value, onChange, wrap, small }) {
  const content = items.map((it) => {
    const v = typeof it === "string" ? it : it.value;
    const l = typeof it === "string" ? it : it.label;
    const on = value === v;
    return (
      <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="button" accessibilityState={{ selected: on }}
        style={[s.chip, small && { minHeight: 36, paddingHorizontal: 12 }, on && { backgroundColor: C.navy, borderColor: C.navy }]}>
        <Text style={{ fontSize: small ? 13 : 14, fontWeight: "600", color: on ? "#fff" : C.text }}>{l}</Text>
      </Pressable>
    );
  });
  if (wrap) return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{content}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ flexGrow: 0 }}>{content}</ScrollView>;
}

export function Seg({ items, value, onChange }) {
  return (
    <View style={s.seg} accessibilityRole="tablist">
      {items.map(([v, l]) => {
        const on = v === value;
        return (
          <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={[s.segItem, on && { backgroundColor: "#fff", ...shadow }]}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: on ? C.navy : C.text2 }}>{l}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const BADGE = { success: [C.success50, C.success], error: [C.error50, C.error], info: [C.primary50, C.primary], warning: [C.warning50, C.warning], amber: [C.amber50, C.warning], violet: [C.violet50, C.violet], neutral: ["#EEF1F5", C.text2] };

export function Badge({ type = "info", children, icon: Icon }) {
  const [bg, fg] = BADGE[type];
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      {Icon ? <Icon size={13} color={fg} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fg }} />}
      <Text style={{ fontSize: 12, fontWeight: "600", color: fg }}>{children}</Text>
    </View>
  );
}

export function Card({ children, style, onPress, label }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [s.card, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[s.card, style]}>{children}</View>;
}

const ALERT = {
  error: [C.error50, C.error, XCircle],
  warning: [C.warning50, C.warning, AlertTriangle],
  info: [C.primary50, C.primary, Info],
  success: [C.success50, C.success, CheckCircle2],
};

export function Alert({ type = "info", title, children, action }) {
  const [bg, fg, Icon] = ALERT[type];
  return (
    <View style={[s.alert, { backgroundColor: bg, borderLeftColor: fg }]} accessibilityRole="alert">
      <Icon size={20} color={fg} />
      <View style={{ flex: 1, gap: 4 }}>
        {title ? <Text style={{ fontSize: 15, fontWeight: "600", color: C.text }}>{title}</Text> : null}
        {children ? <Text style={T.bodyS}>{children}</Text> : null}
        {action}
      </View>
    </View>
  );
}

export function ModeBadge({ mode, provider, model }) {
  if (mode === "ai") return <Badge type="violet" icon={Bot}>ЖИ · {provider}{model ? ` · ${model}` : ""}</Badge>;
  return <Badge type="neutral" icon={Cpu}>Ережелік модуль</Badge>;
}

export function Skeleton({ h = 20, w = "100%", r = 8, style }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.5, duration: 700, useNativeDriver: true }),
    ]));
    a.start();
    return () => a.stop();
  }, [o]);
  return <Animated.View style={[{ height: h, width: w, borderRadius: r, backgroundColor: C.border, opacity: o }, style]} />;
}

export function SkeletonList({ n = 4, h = 84 }) {
  return (
    <View style={{ gap: 12 }} accessibilityLabel="Жүктелуде">
      {Array.from({ length: n }).map((_, i) => <Skeleton key={i} h={h} r={16} />)}
    </View>
  );
}

export function ErrorState({ error, onRetry }) {
  const offline = error?.status === 0;
  const Icon = offline ? WifiOff : AlertTriangle;
  return (
    <View style={s.state}>
      <View style={[s.stateIcon, { backgroundColor: C.error50 }]}><Icon size={32} color={C.error} /></View>
      <Text style={[T.h3, { textAlign: "center" }]}>{offline ? "Сервермен байланыс жоқ" : "Жүктеу сәтсіз аяқталды"}</Text>
      <Text style={[T.bodyS, { textAlign: "center" }]}>{error?.message}</Text>
      {onRetry && <Button title="Қайталау" variant="outline" onPress={onRetry} small />}
    </View>
  );
}

export function Empty({ icon: Icon = SearchX, title, text, action }) {
  return (
    <View style={s.state}>
      <View style={[s.stateIcon, { backgroundColor: C.primary50 }]}><Icon size={32} color={C.primary} /></View>
      <Text style={[T.h3, { textAlign: "center" }]}>{title}</Text>
      {text ? <Text style={[T.bodyS, { textAlign: "center" }]}>{text}</Text> : null}
      {action}
    </View>
  );
}

export function Steps({ steps }) {
  return (
    <View style={{ gap: 10 }}>
      {steps.map((st, i) => {
        const final = st.title === "Жауабы";
        const textual = st.title === "Қорытынды" || (st.title === "Белгісізді өрнектейміз" && st.lines[0]?.includes("сандық"));
        return (
          <View key={i} style={[s.step, final && { borderColor: C.amber, backgroundColor: "#FFFBF0" }]}>
            <View style={[s.stepNo, final && { backgroundColor: C.amber }]}><Text style={{ color: final ? C.navy : "#fff", fontWeight: "700", fontSize: 13 }}>{i + 1}</Text></View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: "700", color: C.text }}>{st.title}</Text>
              {st.lines.map((l, j) => (
                <Text key={j} selectable style={textual || (st.title === "Формула" && j > 0)
                  ? { fontSize: 14, lineHeight: 21, color: C.text2 }
                  : { fontFamily: mono, fontSize: 14, lineHeight: 22, color: final ? C.navy : C.text, fontWeight: final ? "700" : "400" }}>{l}</Text>
              ))}
            </View>
          </View>
        );
      })}
    </View>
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
    } catch {}
    setBusy(false);
  }
  const btn = (v, Icon, l) => (
    <Pressable onPress={() => rate(v)} disabled={busy} accessibilityRole="button" accessibilityLabel={v === 1 ? "Пайдалы" : "Пайдалы емес"} accessibilityState={{ selected: rating === v }}
      style={[s.rateBtn, rating === v && { backgroundColor: v === 1 ? C.success50 : C.error50, borderColor: v === 1 ? C.success : C.error }]}>
      <Icon size={18} color={rating === v ? (v === 1 ? C.success : C.error) : C.text2} />
      <Text style={{ fontWeight: "600", color: C.text }}>{l}</Text>
    </Pressable>
  );
  return (
    <View style={s.rate} accessibilityLiveRegion="polite">
      <Text style={{ flex: 1, fontSize: 14, fontWeight: "600", color: C.text }}>
        {rating === 0 ? "Шешім пайдалы болды ма?" : rating === 1 ? "Рақмет! Пікіріңіз сақталды." : "Рақмет! Бұл есепті жақсартамыз."}
      </Text>
      {btn(1, ThumbsUp, "Иә")}
      {btn(-1, ThumbsDown, "Жоқ")}
    </View>
  );
}

export function AiBox({ title, text }) {
  return (
    <View style={s.aiBox}>
      <View style={s.row6}><Bot size={18} color={C.violet} /><Text style={{ fontWeight: "700", color: C.violet }}>{title}</Text></View>
      <Text style={{ fontSize: 15, lineHeight: 22, color: C.text }}>{text}</Text>
    </View>
  );
}

export function FormulaBox({ children }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.formulaBox} contentContainerStyle={{ padding: 16 }}>
      <Text selectable style={{ fontFamily: mono, fontSize: 18, fontWeight: "700", color: C.navy }} accessibilityLabel="Формула">{children}</Text>
    </ScrollView>
  );
}

export function AnswerCard({ label, answer, note }) {
  return (
    <View style={s.answer}>
      <Text style={{ color: "#B7C6DD", fontSize: 13, fontWeight: "600" }}>{label}</Text>
      <Text selectable style={{ color: C.amber, fontSize: 30, lineHeight: 38, fontWeight: "800", fontFamily: mono }}>{answer}</Text>
      {note ? <Text style={{ color: C.amberText, fontSize: 15, lineHeight: 21 }}>{note}</Text> : null}
    </View>
  );
}

export function ResultView({ data, onPrefill }) {
  const r = data.result;
  return (
    <View style={{ gap: 14 }}>
      <View style={[s.row10, { justifyContent: "space-between", flexWrap: "wrap" }]}>
        <ModeBadge mode={data.mode} provider={data.provider} model={data.model} />
        {r && <Button small variant="ghost" title="Калькулятор" onPress={() => router.push(`/formula/${r.formula_id}`)} />}
      </View>
      {data.warnings?.map((w) => <Alert key={w} type="warning" title={w} />)}
      {r && (
        <>
          <AnswerCard label={`${r.formula_name} · ${r.formula_name_ru}`} answer={r.answer} note={r.interpretation} />
          {data.ai?.reasoning ? <AiBox title="Неге осы формула?" text={data.ai.reasoning} /> : null}
          <FormulaBox>{r.formula}</FormulaBox>
          <Steps steps={r.steps} />
          {data.ai?.explanation ? <AiBox title={data.mode === "ai" ? "ЖИ түсіндірмесі" : "Теориялық түсіндірме"} text={data.ai.explanation} /> : null}
        </>
      )}
      {data.kind === "theory" && data.theory && (
        <Card style={{ gap: 10 }}>
          <Badge type="info">Теориялық сұрақ</Badge>
          <Text style={T.h2}>{data.theory.title}</Text>
          {data.theory.answer.split("\n\n").map((p, i) => <Text key={i} style={{ fontSize: 15, lineHeight: 23, color: C.text2 }}>{p}</Text>)}
        </Card>
      )}
      {!r && data.error && (
        <Alert type={data.kind === "unsupported" ? "info" : "warning"} title={data.kind === "unsupported" ? "Пәнге қатысы жоқ сұрақ" : "Есепті толық шешу мүмкін болмады"}
          action={data.formula && onPrefill ? (
            <Pressable onPress={() => onPrefill(data)} accessibilityRole="button" style={{ paddingVertical: 6 }}>
              <Text style={{ color: C.primary, fontWeight: "700" }}>Мәндерді қолмен енгізу → {data.formula.name}</Text>
            </Pressable>
          ) : null}>
          {data.error}
        </Alert>
      )}
      {!r && data.suggestions?.length > 0 && data.kind !== "theory" && (
        <Card style={{ gap: 10 }}>
          <Text style={{ fontWeight: "600", color: C.text }}>Мүмкін болатын формулалар:</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {data.suggestions.map((x) => (
              <Pressable key={x.id} style={s.chip} onPress={() => router.push(`/formula/${x.id}`)} accessibilityRole="link">
                <Text style={{ fontWeight: "600", color: C.primary }}>{x.name}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
      )}
      {data.id ? <Rating solution={data} /> : null}
    </View>
  );
}

export const s = StyleSheet.create({
  screen: { padding: 16, paddingBottom: 32, gap: 16 },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: "#fff" },
  row6: { flexDirection: "row", alignItems: "center", gap: 6 },
  row10: { flexDirection: "row", alignItems: "center", gap: 10 },
  mark: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56 },
  btn: { minHeight: 52, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderWidth: 1.5 },
  control: { minHeight: 52, borderWidth: 1, borderColor: C.border, borderRadius: 14, backgroundColor: "#fff", flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 },
  input: { flex: 1, fontSize: 16, color: C.text, paddingVertical: 10, minWidth: 0 },
  chip: { minHeight: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  seg: { flexDirection: "row", backgroundColor: "#E7EBF2", borderRadius: 14, padding: 4, gap: 4 },
  segItem: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: "flex-start" },
  card: { backgroundColor: C.surface, borderRadius: 18, padding: 16, borderWidth: 1, borderColor: C.border, ...shadow },
  alert: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, borderLeftWidth: 4 },
  state: { alignItems: "center", gap: 10, paddingVertical: 32, paddingHorizontal: 16 },
  stateIcon: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center" },
  step: { flexDirection: "row", gap: 12, padding: 14, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: C.border },
  stepNo: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.navy, alignItems: "center", justifyContent: "center" },
  rate: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: C.border, flexWrap: "wrap" },
  rateBtn: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: C.border },
  aiBox: { gap: 8, padding: 14, borderRadius: 14, backgroundColor: C.violet50, borderWidth: 1, borderColor: "#DDD0FB" },
  formulaBox: { backgroundColor: C.amber50, borderRadius: 14, borderWidth: 1, borderColor: "#F8D48A", flexGrow: 0 },
  answer: { backgroundColor: C.navy, borderRadius: 18, padding: 18, gap: 6 },
});
