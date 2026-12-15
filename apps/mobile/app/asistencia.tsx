import { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { DEMOGRAPHICS, can, emptyCounts, sumCounts, type Counts } from "@ipuc/shared/constants";
import { newId } from "@/lib/id";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

export default function AsistenciaScreen() {
  const { session, enqueue, sync } = useStore();
  const router = useRouter();
  const role = session?.user.role || "CONSULTA";
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState("Escuela dominical");
  const [note, setNote] = useState("");
  const [counts, setCounts] = useState<Counts>(emptyCounts());

  const total = useMemo(() => sumCounts(counts), [counts]);

  if (!can(role, "registerCult")) {
    return (
      <View style={styles.root}>
        <Text style={styles.title}>Sin permiso</Text>
        <Pressable onPress={() => router.back()}>
          <Text style={{ color: colors.secundario }}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  function bump(key: keyof Counts, delta: number) {
    setCounts((c) => ({ ...c, [key]: Math.max(0, c[key] + delta) }));
  }

  function save() {
    if (!type.trim()) {
      Alert.alert("Indica el tipo de culto");
      return;
    }
    enqueue({
      entity: "cult",
      action: "upsert",
      id: newId(),
      version: 0,
      data: { date, type: type.trim(), note, counts },
    });
    sync();
    Alert.alert("Guardado", "La asistencia se sincronizará al tener conexión.", [
      { text: "OK", onPress: () => router.back() },
    ]);
  }

  function reset() {
    setCounts(emptyCounts());
    setNote("");
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.back}>‹ Volver</Text>
        </Pressable>
        <Text style={styles.badge}>Demostración</Text>
      </View>
      <Text style={styles.title}>Nueva asistencia</Text>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Fecha del culto</Text>
          <TextInput style={styles.input} value={date} onChangeText={setDate} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Tipo de culto</Text>
          <TextInput style={styles.input} value={type} onChangeText={setType} />
        </View>
      </View>

      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>Total de asistentes</Text>
        <Text style={styles.totalValue}>{total}</Text>
        <Text style={styles.totalSub}>Personas en el culto</Text>
      </View>

      <View style={styles.grid}>
        {DEMOGRAPHICS.map((d) => {
          const key = d.key as keyof Counts;
          return (
            <View key={d.key} style={styles.counter}>
              <Text style={styles.counterLabel}>{d.label}</Text>
              <View style={styles.counterRow}>
                <Pressable style={styles.minus} onPress={() => bump(key, -1)}>
                  <Text style={styles.minusText}>−</Text>
                </Pressable>
                <Text style={styles.count}>{counts[key]}</Text>
                <Pressable style={styles.plus} onPress={() => bump(key, 1)}>
                  <Text style={styles.plusText}>+</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      <Text style={styles.label}>Observaciones</Text>
      <TextInput
        style={[styles.input, { minHeight: 80, textAlignVertical: "top" }]}
        multiline
        placeholder="Escribe una anotación si lo necesitas..."
        placeholderTextColor="#64748B"
        value={note}
        onChangeText={setNote}
      />

      <Pressable style={styles.save} onPress={save}>
        <Text style={styles.saveText}>✓ Finalizar asistencia</Text>
      </Pressable>
      <Pressable onPress={reset}>
        <Text style={styles.reset}>Reiniciar demostración ↓</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.dark },
  top: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  back: { color: colors.secundario, fontSize: 16 },
  badge: {
    color: colors.secundario,
    backgroundColor: "#1E293B",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: "hidden",
    fontSize: 12,
  },
  title: { color: "white", fontSize: 28, fontWeight: "800", marginBottom: 16 },
  row: { flexDirection: "row", gap: 10 },
  label: { color: "#94A3B8", marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: colors.cardDark,
    borderRadius: 14,
    padding: 14,
    color: "white",
    borderWidth: 1,
    borderColor: "#262626",
  },
  totalCard: {
    backgroundColor: "white",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
    marginVertical: 16,
  },
  totalLabel: { color: colors.principal, fontWeight: "600" },
  totalValue: { fontSize: 56, fontWeight: "800", color: colors.principal },
  totalSub: { color: colors.muted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  counter: {
    width: "48%",
    backgroundColor: colors.cardDark,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#262626",
  },
  counterLabel: { color: "#E2E8F0", marginBottom: 12, fontWeight: "600" },
  counterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  minus: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#262626",
    alignItems: "center",
    justifyContent: "center",
  },
  minusText: { color: "white", fontSize: 22 },
  plus: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.principal,
    alignItems: "center",
    justifyContent: "center",
  },
  plusText: { color: "white", fontSize: 22, fontWeight: "700" },
  count: { color: "white", fontSize: 28, fontWeight: "800", minWidth: 36, textAlign: "center" },
  save: {
    backgroundColor: "#262626",
    borderRadius: 16,
    padding: 18,
    alignItems: "center",
    marginTop: 18,
  },
  saveText: { color: "white", fontWeight: "700", fontSize: 16 },
  reset: {
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 16,
  },
});
