import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Calculator as CalcIcon } from "lucide-react-native";
import { api } from "../lib/api";
import { Alert, AnswerCard, Button, C, Card, Chips, Steps, T, mono, s } from "./ui";

function normUnit(v, u) {
  if (!u) return v.units[0]?.code ?? "";
  const low = String(u).toLowerCase().replace("³", "3").replace("²", "2");
  const hit = v.units.find((x) => x.code === low || x.label.toLowerCase() === String(u).toLowerCase());
  return hit ? hit.code : v.units[0]?.code ?? "";
}

export default function Calculator({ formula, prefill, onResult }) {
  const vars = useMemo(() => [{ ...formula.target, const: null }, ...formula.inputs], [formula]);
  const [unknown, setUnknown] = useState(prefill?.unknown || formula.target.key);
  const [vals, setVals] = useState(() => {
    const init = {};
    for (const v of vars) {
      const g = prefill?.givens?.[v.key];
      init[v.key] = {
        value: g ? String(g.value).replace(".", ",") : v.const != null ? String(v.const).replace(".", ",") : "",
        unit: normUnit(v, g?.unit),
      };
    }
    return init;
  });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k, patch) => setVals((x) => ({ ...x, [k]: { ...x[k], ...patch } }));

  async function run() {
    setErr(null);
    setRes(null);
    const givens = {};
    for (const v of vars) {
      if (v.key === unknown) continue;
      const raw = vals[v.key].value.trim().replace(",", ".");
      if (raw === "") continue;
      const n = Number(raw);
      if (Number.isNaN(n)) {
        setErr(`${v.symbol}: сан енгізіңіз (мысалы, 2,65).`);
        return;
      }
      givens[v.key] = { value: n, unit: vals[v.key].unit };
    }
    setBusy(true);
    try {
      const r = await api("/api/calc", { method: "POST", body: { formula_id: formula.id, givens, unknown } });
      setRes(r);
      onResult?.();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card style={{ gap: 14 }}>
      <View style={s.row10}><CalcIcon size={20} color={C.primary} /><Text style={T.h2}>Калькулятор</Text></View>
      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "600", color: C.text }}>Нені табамыз?</Text>
        <Chips wrap small value={unknown} onChange={(k) => { setUnknown(k); setRes(null); }}
          items={vars.filter((v) => v.const == null).map((v) => ({ value: v.key, label: `${v.symbol} — ${v.name.toLowerCase()}` }))} />
      </View>
      {vars.filter((v) => v.key !== unknown).map((v) => (
        <View key={v.key} style={{ gap: 6 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: C.text }}>{v.symbol} — {v.name}{v.const != null ? " (анықтамалық)" : ""}</Text>
          <View style={s.control}>
            <Text style={{ fontFamily: mono, fontWeight: "700", color: C.navy, minWidth: 28 }}>{v.symbol}</Text>
            <TextInput style={s.input} keyboardType="decimal-pad" placeholder="мәнін енгізіңіз" placeholderTextColor={C.text3}
              accessibilityLabel={`${v.symbol} — ${v.name}`} value={vals[v.key].value} onChangeText={(t) => set(v.key, { value: t })} />
            {v.units.length === 1 && <Text style={{ fontWeight: "600", color: C.text2 }}>{v.units[0].label}</Text>}
          </View>
          {v.units.length > 1 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }} accessibilityLabel={`${v.symbol} өлшем бірлігі`}>
              {v.units.map((u) => {
                const on = vals[v.key].unit === u.code;
                return (
                  <Pressable key={u.code} onPress={() => set(v.key, { unit: u.code })} accessibilityRole="radio" accessibilityState={{ selected: on }}
                    style={{ minHeight: 34, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, justifyContent: "center",
                      borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary50 : "#fff" }}>
                    <Text style={{ fontSize: 13, fontWeight: "600", color: on ? C.primary : C.text2 }}>{u.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      ))}
      {err && <Alert type="error" title="Есептеу мүмкін болмады">{err}</Alert>}
      <Button title="Есептеу" onPress={run} loading={busy} />
      {res && (
        <View style={{ gap: 12 }}>
          <AnswerCard label="Нәтиже" answer={res.answer} note={res.interpretation} />
          <Steps steps={res.steps} />
        </View>
      )}
    </Card>
  );
}
