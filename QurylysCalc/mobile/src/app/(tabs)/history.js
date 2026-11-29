import { Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { History as HistoryIcon, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { Badge, Button, C, Card, Empty, ErrorState, Header, ModeBadge, Screen, SkeletonList, T, mono } from "../../components/ui";
import { api } from "../../lib/api";
import { useAsync, useRefreshOnFocus } from "../../lib/hooks";
import { when } from "../../lib/format";

const KIND = { problem: ["success", "Шешілді"], theory: ["info", "Теория"], unsupported: ["neutral", "Пәннен тыс"], unknown: ["warning", "Толық емес"], error: ["warning", "Толық емес"] };

export default function History() {
  const h = useAsync(() => api("/api/history"), []);
  useFocusEffect(useRefreshOnFocus(h.refresh));
  return (
    <Screen onRefresh={h.refresh} refreshing={h.refreshing}>
      <Header subtitle="Менің есептерім" title="Тарих" />
      {h.loading ? <SkeletonList n={5} h={110} /> : h.error ? <ErrorState error={h.error} onRetry={h.reload} /> : h.data.length === 0 ? (
        <Empty icon={HistoryIcon} title="Әзірге есеп жоқ" text="Алғашқы есебіңізді шығарыңыз — ол осында сақталады."
          action={<Button small title="Есеп шығару" onPress={() => router.navigate("/")} />} />
      ) : (
        <View style={{ gap: 10 }}>
          {h.data.map((x) => {
            const [type, label] = KIND[x.kind] || KIND.unknown;
            return (
              <Card key={x.id} label={x.question} onPress={() => router.push(`/history/${x.id}`)} style={{ gap: 8 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <Badge type={type}>{label}</Badge>
                  <ModeBadge mode={x.mode} />
                  {x.rating === 1 ? <ThumbsUp size={16} color={C.success} /> : x.rating === -1 ? <ThumbsDown size={16} color={C.error} /> : null}
                </View>
                <Text style={{ fontSize: 15, lineHeight: 21, color: C.text }} numberOfLines={2}>{x.question}</Text>
                {x.answer ? <Text style={{ fontFamily: mono, fontWeight: "700", color: C.navy }}>{x.answer}</Text> : null}
                <Text style={[T.bodyS, { fontSize: 12 }]}>{x.formula_name ? `${x.formula_name} · ` : ""}{when(x.created_at)}</Text>
              </Card>
            );
          })}
        </View>
      )}
    </Screen>
  );
}
