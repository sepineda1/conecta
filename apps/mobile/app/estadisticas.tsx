import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { DEMOGRAPHICS, sumCounts } from "@ipuc/shared/constants";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

const DAYS = ["L", "M", "M", "J", "V", "S", "D"];

export default function EstadisticasScreen() {
  const { records } = useStore();
  const router = useRouter();

  const data = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay());
    const iso = start.toISOString().slice(0, 10);
    const weekCults = records.cults.filter((c) => c.date >= iso);
    const weekday = [0, 0, 0, 0, 0, 0, 0];
    let totals = {
      caballeros: 0,
      damas: 0,
      jovenes: 0,
      adolescentes: 0,
      ninos: 0,
      amigos: 0,
    };
    for (const c of weekCults) {
      const d = new Date(c.date + "T12:00:00").getDay();
      weekday[d] += c.total || sumCounts(c.counts);
      totals = {
        caballeros: totals.caballeros + c.counts.caballeros,
        damas: totals.damas + c.counts.damas,
        jovenes: totals.jovenes + c.counts.jovenes,
        adolescentes: totals.adolescentes + c.counts.adolescentes,
        ninos: totals.ninos + c.counts.ninos,
        amigos: totals.amigos + c.counts.amigos,
      };
    }
    const ordered = [
      weekday[1],
      weekday[2],
      weekday[3],
      weekday[4],
      weekday[5],
      weekday[6],
      weekday[0],
    ];
    const weekTotal = ordered.reduce((a, b) => a + b, 0);
    return { ordered, weekTotal, totals };
  }, [records.cults]);

  const max = Math.max(1, ...data.ordered);
  const distMax = Math.max(1, ...Object.values(data.totals));

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20 }}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Estadísticas</Text>
        <Text style={{ width: 20 }} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Asistencia semanal</Text>
        <Text style={styles.big}>{data.weekTotal}</Text>
        <Text style={styles.growth}>Datos de la semana actual</Text>
        <View style={styles.bars}>
          {data.ordered.map((v, i) => (
            <View key={i} style={styles.barCol}>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(4, (v / max) * 120),
                    backgroundColor: i === 6 ? colors.principal : colors.secundario,
                  },
                ]}
              />
              <Text style={styles.day}>{DAYS[i]}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.grid}>
        {DEMOGRAPHICS.map((d) => {
          const value = data.totals[d.key as keyof typeof data.totals];
          return (
            <View key={d.key} style={styles.mini}>
              <Text style={styles.miniLabel}>{d.label}</Text>
              <Text style={styles.miniValue}>{value}</Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${Math.round((value / distMax) * 100)}%` },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
      <Text style={styles.note}>Datos ilustrativos de la congregación</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fondo },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  back: { fontSize: 28, color: colors.profundo },
  title: { fontSize: 20, fontWeight: "800", color: colors.profundo },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
  },
  cardTitle: { fontWeight: "700", color: colors.profundo },
  big: { fontSize: 40, fontWeight: "800", color: colors.profundo },
  growth: { color: colors.principal, marginBottom: 16 },
  bars: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 150,
    gap: 8,
  },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  bar: { width: "100%", borderRadius: 10, marginBottom: 8 },
  day: { color: colors.muted, fontSize: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  mini: {
    width: "48%",
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 14,
  },
  miniLabel: { color: colors.muted, fontSize: 13 },
  miniValue: { fontSize: 24, fontWeight: "800", color: colors.profundo, marginVertical: 4 },
  track: {
    height: 8,
    backgroundColor: colors.suave,
    borderRadius: 999,
    overflow: "hidden",
  },
  fill: { height: "100%", backgroundColor: colors.principal },
  note: { color: colors.muted, textAlign: "center", marginTop: 16, fontSize: 12 },
});
