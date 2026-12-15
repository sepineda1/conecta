import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { DEMOGRAPHICS, can, sumCounts } from "@ipuc/shared/constants";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

export default function CultosScreen() {
  const { session, records } = useStore();
  const router = useRouter();
  const role = session?.user.role || "CONSULTA";
  const cults = [...records.cults].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Cultos</Text>
      <Text style={styles.sub}>Historial de asistencias por culto</Text>

      {can(role, "registerCult") && (
        <Pressable style={styles.cta} onPress={() => router.push("/asistencia")}>
          <Text style={styles.ctaText}>+ Nueva asistencia</Text>
        </Pressable>
      )}

      {cults.map((c) => (
        <View key={c.id} style={styles.card}>
          <View style={styles.row}>
            <View>
              <Text style={styles.name}>
                {c.date} · {c.type}
              </Text>
              <Text style={styles.meta}>
                {DEMOGRAPHICS.map(
                  (d) => `${d.label}: ${c.counts[d.key as keyof typeof c.counts]}`
                ).join(" · ")}
              </Text>
            </View>
            <Text style={styles.total}>{c.total || sumCounts(c.counts)}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fondo },
  title: { fontSize: 28, fontWeight: "800", color: colors.profundo },
  sub: { color: colors.muted, marginBottom: 14 },
  cta: {
    backgroundColor: colors.principal,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 14,
  },
  ctaText: { color: "white", fontWeight: "700" },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 10,
  },
  row: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  name: { fontWeight: "700", color: colors.profundo },
  meta: { color: colors.muted, fontSize: 12, marginTop: 6, maxWidth: 240 },
  total: { fontSize: 28, fontWeight: "800", color: colors.principal },
});
