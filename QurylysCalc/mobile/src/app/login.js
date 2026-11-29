import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Redirect } from "expo-router";
import { Bot, Eye, EyeOff, Lock, Mail, Server, Sigma, Sparkles, User, Zap } from "lucide-react-native";
import { Alert, Button, C, Field, IconButton, Logo, Seg, T } from "../components/ui";
import { BASE, api, setBase } from "../lib/api";
import { useAuth } from "../lib/auth";

const FEATURES = [
  [Bot, "ЖИ есептің шартын түсінеді"],
  [Sigma, "25 формула, бірліктерді өзі түрлендіреді"],
  [Sparkles, "Қадамдық шешім және түсіндірме"],
];

export default function Login() {
  const { user, signIn } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(null);
  const [show, setShow] = useState(false);
  const [srv, setSrv] = useState(null);
  const [srvMsg, setSrvMsg] = useState(null);

  async function saveServer() {
    setSrvMsg(null);
    await setBase(srv);
    try {
      const h = await api("/api/health");
      setSrvMsg({ ok: true, text: `Қосылды · ${h.formulas} формула${h.ai ? ` · ЖИ: ${h.ai.provider}` : ""}` });
      setSrv(null);
    } catch (e) {
      setSrvMsg({ ok: false, text: e.message });
    }
  }

  if (user) return <Redirect href="/" />;

  async function submit() {
    setErr(null);
    setErrors({});
    setBusy("form");
    try {
      const body = mode === "login" ? { email: form.email.trim(), password: form.password } : { ...form, email: form.email.trim() };
      await signIn(await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", { method: "POST", body }));
    } catch (e) {
      const fe = {};
      for (const x of e.errors || []) fe[x.field] = x.message;
      setErrors(fe);
      if (!Object.keys(fe).length) setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function demo() {
    setErr(null);
    setBusy("demo");
    try {
      await signIn(await api("/api/auth/demo", { method: "POST" }));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(null);
    }
  }

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.navy }} edges={["top"]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={{ padding: 24, paddingBottom: 32, gap: 18 }}>
            <Logo dark />
            <Text style={{ color: "#fff", fontSize: 28, lineHeight: 36, fontWeight: "800" }}>
              Құрылыс материалдары бойынша есептерді <Text style={{ color: C.amber }}>ЖИ</Text> шығарады
            </Text>
            <View style={{ gap: 10 }}>
              {FEATURES.map(([Icon, t]) => (
                <View key={t} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: "rgba(245,158,11,0.15)", alignItems: "center", justifyContent: "center" }}><Icon size={18} color={C.amber} /></View>
                  <Text style={{ color: "#DCE5F2", fontSize: 15, flex: 1 }}>{t}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={{ flex: 1, backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, gap: 16 }}>
            <Button variant="amber" icon={Zap} title="Демо режимде кіру" onPress={demo} loading={busy === "demo"} disabled={!!busy} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
              <Text style={T.bodyS}>немесе</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: C.border }} />
            </View>
            <Seg value={mode} onChange={(m) => { setMode(m); setErrors({}); setErr(null); }} items={[["login", "Кіру"], ["register", "Тіркелу"]]} />
            {err && <Alert type="error" title={err} />}
            {mode === "register" && (
              <Field label="Аты-жөні" icon={User} value={form.name} onChangeText={set("name")} placeholder="Мысалы: Аружан Ахметжанова" error={errors.name} autoComplete="name" />
            )}
            <Field label="Email" icon={Mail} value={form.email} onChangeText={set("email")} placeholder="student@kazgasa.kz" error={errors.email}
              keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
            <Field label="Құпиясөз" icon={Lock} value={form.password} onChangeText={set("password")} secureTextEntry={!show} error={errors.password}
              autoCapitalize="none" placeholder="••••••••" onSubmitEditing={submit}
              helper={mode === "register" ? "Кемінде 6 таңба" : "Тест: demo@qurylys.kz / Qurylys2026"}
              right={<IconButton icon={show ? EyeOff : Eye} label={show ? "Құпиясөзді жасыру" : "Құпиясөзді көрсету"} color={C.text3} onPress={() => setShow(!show)} style={{ width: 40, height: 40 }} />} />
            <Button title={mode === "login" ? "Кіру" : "Тіркелу"} onPress={submit} loading={busy === "form"} disabled={!!busy} />
            {srv === null ? (
              <Pressable onPress={() => setSrv(BASE)} accessibilityRole="button" accessibilityLabel="Сервер мекенжайын өзгерту"
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44 }}>
                <Server size={14} color={C.text3} />
                <Text style={[T.bodyS, { fontSize: 12 }]} numberOfLines={1}>Сервер: {BASE}</Text>
              </Pressable>
            ) : (
              <View style={{ gap: 10 }}>
                <Field label="Сервер мекенжайы (API)" icon={Server} value={srv} onChangeText={setSrv} autoCapitalize="none" keyboardType="url"
                  placeholder="https://qurylyscalc.onrender.com" helper="Бос қалдырсаңыз — әдепкі мекенжай" />
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Button small variant="outline" title="Бас тарту" onPress={() => setSrv(null)} style={{ flex: 1 }} />
                  <Button small title="Сақтау және тексеру" onPress={saveServer} style={{ flex: 2 }} />
                </View>
              </View>
            )}
            {srvMsg && <Alert type={srvMsg.ok ? "success" : "error"} title={srvMsg.text} />}
            <Text style={[T.bodyS, { textAlign: "center", fontSize: 12 }]}>ҚазБСҚА · РПЗС 25-6 · Qurylys Team</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
