import { useMemo } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { sumCounts } from "@ipuc/shared/constants";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

export default function HomeScreen() {
  const { session, records, status, sync, queue, logout } = useStore();
  const router = useRouter();

  const week = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - start.getDay());
    const iso = start.toISOString().slice(0, 10);
    const weekCults = records.cults.filter((c) => c.date >= iso);
    const total = weekCults.reduce((a, c) => a + (c.total || sumCounts(c.counts)), 0);
    return { total, count: weekCults.length };
  }, [records.cults]);

  const last = [...records.cults].sort((a, b) => b.date.localeCompare(a.date))[0];
  const pct = Math.min(100, Math.round((week.total / 400) * 100)) || 0;

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={styles.avatar}>
            <Text style={{ color: "white" }}>✝</Text>
          </View>
          <View>
            <Text style={styles.greet}>Bienvenido, hermano</Text>
            <Text style={styles.brand}>IPUC Conecta</Text>
          </View>
        </View>
        <Pressable onPress={() => sync()}>
          <Text style={{ fontSize: 20 }}>🔔</Text>
        </Pressable>
      </View>

      <Text style={styles.status}>{status}</Text>

      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroLabel}>Asistencias de esta semana</Text>
          <Text style={styles.heroValue}>{week.total}</Text>
          <Text style={styles.heroSub}>Personas registradas</Text>
        </View>
        <View style={styles.ring}>
          <Text style={styles.ringText}>{pct}%</Text>
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.mini, { flex: 1 }]}>
          <Text style={styles.miniIcon}>👥</Text>
          <Text style={styles.miniLabel}>Amigos</Text>
          <Text style={styles.miniValue}>{records.friends.length}</Text>
        </View>
        <View style={[styles.mini, { flex: 1 }]}>
          <Text style={styles.miniIcon}>⌂</Text>
          <Text style={styles.miniLabel}>REFAM</Text>
          <Text style={styles.miniValue}>
            {records.refams.filter((r) => r.active !== false).length}
          </Text>
        </View>
      </View>

      <Pressable
        style={styles.cta}
        onPress={() => router.push("/asistencia")}
      >
        <Text style={styles.ctaText}>+ Nueva asistencia</Text>
      </Pressable>

      {last && (
        <Pressable
          style={styles.last}
          onPress={() => router.push("/estadisticas")}
        >
          <View>
            <Text style={styles.lastTitle}>Último culto</Text>
            <Text style={styles.lastSub}>{last.type}</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={styles.lastValue}>
              {last.total || sumCounts(last.counts)}
            </Text>
            <Text style={{ color: colors.muted }}>›</Text>
          </View>
        </Pressable>
      )}

      <Text style={styles.meta}>
        {session?.user.name} · pendientes {queue.length}
      </Text>
      <Pressable
        style={styles.logout}
        onPress={async () => {
          try {
            await logout();
            router.replace("/login");
          } catch (e) {
            Alert.alert(
              "No se puede salir",
              e instanceof Error ? e.message : "Error"
            );
          }
        }}
      >
        <Text style={styles.logoutText}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fondo },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.principal,
    alignItems: "center",
    justifyContent: "center",
  },
  greet: { color: colors.muted, fontSize: 13 },
  brand: { color: colors.profundo, fontWeight: "700", fontSize: 18 },
  status: { color: colors.muted, fontSize: 12, marginBottom: 14 },
  hero: {
    backgroundColor: colors.suave,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  heroLabel: { color: colors.profundo, fontWeight: "600" },
  heroValue: { fontSize: 42, fontWeight: "800", color: colors.profundo },
  heroSub: { color: colors.muted },
  ring: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 6,
    borderColor: colors.principal,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.white,
  },
  ringText: { fontWeight: "800", color: colors.principal },
  row: { flexDirection: "row", gap: 12, marginBottom: 12 },
  mini: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
  },
  miniIcon: { marginBottom: 6 },
  miniLabel: { color: colors.muted },
  miniValue: { fontSize: 28, fontWeight: "800", color: colors.profundo },
  cta: {
    backgroundColor: colors.principal,
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    marginBottom: 12,
  },
  ctaText: { color: "white", fontWeight: "700", fontSize: 16 },
  last: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lastTitle: { fontWeight: "700", color: colors.profundo },
  lastSub: { color: colors.muted, marginTop: 4 },
  lastValue: { fontSize: 28, fontWeight: "800", color: colors.profundo },
  meta: { color: colors.muted, marginTop: 16, fontSize: 12 },
  logout: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    backgroundColor: colors.white,
  },
  logoutText: { color: colors.muted, fontWeight: "600" },
});
