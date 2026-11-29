import { Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Bot, Cpu, LogOut, Server, Users } from "lucide-react-native";
import { Badge, Button, C, Card, ErrorState, Header, Screen, SkeletonList, T, s } from "../../components/ui";
import { BASE, api } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { useAsync, useRefreshOnFocus } from "../../lib/hooks";

const TEAM = [
  ["Ахметжанова Аружан", "Жоба жетекшісі (капитан)"],
  ["Есенгельдиева Жанэль", "Прототип әзірлеушісі"],
  ["Дүзбағамбет Гүлжауһар", "ЖИ инженері және деректер талдаушысы"],
  ["Садуллаев Шахзод", "Есептерді тексеру және контент"],
];

function Stat({ value, label, color = C.navy }) {
  return (
    <View style={{ flex: 1, minWidth: "45%", padding: 14, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: C.border }}>
      <Text style={{ fontSize: 26, fontWeight: "800", color }}>{value}</Text>
      <Text style={T.bodyS}>{label}</Text>
    </View>
  );
}

export default function Profile() {
  const { user, signOut } = useAuth();
  const st = useAsync(() => Promise.all([api("/api/stats"), api("/api/health")]), []);
  useFocusEffect(useRefreshOnFocus(st.refresh));
  const [stats, health] = st.data || [];

  return (
    <Screen onRefresh={st.refresh} refreshing={st.refreshing}>
      <Header subtitle="Профиль" title={user.name} />
      <Card style={[s.row10, { gap: 14 }]}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.navy, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: C.amber, fontSize: 24, fontWeight: "800" }}>{user.name.slice(0, 1)}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: C.text }}>{user.name}</Text>
          <Text style={T.bodyS}>{user.email}</Text>
          <Badge type="amber">{user.role}</Badge>
        </View>
      </Card>

      {st.loading ? <SkeletonList n={2} h={120} /> : st.error ? <ErrorState error={st.error} onRetry={st.reload} /> : (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            <Stat value={stats.total} label="Барлық сұрақ" />
            <Stat value={stats.solved} label="Шешілген есеп" color={C.success} />
            <Stat value={stats.ai} label="ЖИ режимінде" color={C.violet} />
            <Stat value={stats.liked} label="Пайдалы деп бағаланды" color={C.warning} />
          </View>
          {stats.top?.length > 0 && (
            <Card style={{ gap: 8 }}>
              <Text style={T.h3}>Жиі қолданылған формулалар</Text>
              {stats.top.map((t) => (
                <View key={t.id} style={[s.row10, { justifyContent: "space-between" }]}>
                  <Text style={{ flex: 1, color: C.text }} onPress={() => router.push(`/formula/${t.id}`)}>{t.name}</Text>
                  <Badge type="neutral">{t.count}</Badge>
                </View>
              ))}
            </Card>
          )}
          <Card style={{ gap: 10 }}>
            <View style={s.row10}>{health.ai ? <Bot size={20} color={C.violet} /> : <Cpu size={20} color={C.text2} />}<Text style={T.h3}>Жүйе күйі</Text></View>
            <Text style={T.bodyS}>
              {health.ai ? `ЖИ модулі қосулы: ${health.ai.provider} · ${health.ai.model}` : "ЖИ кілті қосылмаған — есептер ережелік модульмен шығарылады."}
            </Text>
            <Text style={T.bodyS}>Білім базасы: {health.formulas} формула · 16 материал · 7 теориялық тақырып</Text>
            <View style={s.row6}><Server size={14} color={C.text3} /><Text style={[T.bodyS, { fontSize: 12, flex: 1 }]} numberOfLines={1}>{BASE}</Text></View>
          </Card>
        </>
      )}

      <Card style={{ gap: 10 }}>
        <View style={s.row10}><Users size={20} color={C.primary} /><Text style={T.h3}>Qurylys Team · РПЗС 25-6</Text></View>
        {TEAM.map(([n, r]) => (
          <View key={n} style={{ gap: 2 }}>
            <Text style={{ fontWeight: "600", color: C.text }}>{n}</Text>
            <Text style={T.bodyS}>{r}</Text>
          </View>
        ))}
      </Card>

      <Button variant="outline" icon={LogOut} title="Шығу" onPress={async () => { await signOut(); router.replace("/login"); }}
        style={{ borderColor: C.error }} />
    </Screen>
  );
}
