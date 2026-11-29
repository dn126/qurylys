import { useState } from "react";
import { Modal, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { RotateCcw, Trash2 } from "lucide-react-native";
import { Alert, Button, C, Card, ErrorState, Header, IconButton, ResultView, Screen, SkeletonList, T } from "../../components/ui";
import { api } from "../../lib/api";
import { useAsync } from "../../lib/hooks";
import { when } from "../../lib/format";

export default function HistoryDetail() {
  const { id } = useLocalSearchParams();
  const h = useAsync(() => api(`/api/history/${id}`), [id]);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);

  async function remove() {
    setBusy(true);
    try {
      await api(`/api/history/${id}`, { method: "DELETE" });
      setAsk(false);
      router.canGoBack() ? router.back() : router.replace("/history");
    } catch (e) {
      setErr(e.message);
      setAsk(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Header back="/history" title="Шешім" right={h.data ? <IconButton icon={Trash2} label="Жою" color={C.error} onPress={() => setAsk(true)} /> : null} />
      {h.loading ? <SkeletonList n={4} h={120} /> : h.error ? <ErrorState error={h.error} onRetry={h.reload} /> : (
        <>
          {err && <Alert type="error" title={err} />}
          <Card style={{ gap: 8 }}>
            <Text style={T.caption}>Есептің шарты · {when(h.data.created_at)}</Text>
            <Text selectable style={{ fontSize: 16, lineHeight: 24, color: C.text }}>{h.data.question}</Text>
            <Button small variant="outline" icon={RotateCcw} title="Қайта шығару"
              onPress={() => router.navigate({ pathname: "/", params: { q: h.data.question, auto: "1", t: String(Date.now()) } })} />
          </Card>
          <ResultView data={h.data} />
        </>
      )}
      <Modal visible={ask} transparent animationType="fade" onRequestClose={() => setAsk(false)}>
        <View style={{ flex: 1, backgroundColor: "rgba(11,31,58,0.5)", justifyContent: "center", padding: 24 }}>
          <View style={{ backgroundColor: "#fff", borderRadius: 20, padding: 20, gap: 14 }} accessibilityViewIsModal>
            <Text style={T.h2}>Шешімді жою керек пе?</Text>
            <Text style={T.bodyS}>Бұл әрекетті болдырмау мүмкін емес.</Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button title="Бас тарту" variant="outline" onPress={() => setAsk(false)} style={{ flex: 1 }} />
              <Button title="Жою" variant="danger" onPress={remove} loading={busy} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
