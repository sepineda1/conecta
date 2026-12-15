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
import { can } from "@ipuc/shared/constants";
import { newId } from "@/lib/id";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

export default function RefamScreen() {
  const { session, records, enqueue, sync } = useStore();
  const role = session?.user.role || "CONSULTA";
  const [selected, setSelected] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    code: "",
    leaderName: "",
    helpers: "",
    location: "",
  });

  const groups = useMemo(() => {
    if (role === "LIDER_REFAM") {
      return records.refams.filter((r) => r.leaderUserId === session?.user.id);
    }
    return records.refams;
  }, [records.refams, role, session?.user.id]);

  const current = groups.find((g) => g.id === (selected || groups[0]?.id));

  function create() {
    if (!can(role, "createRefam")) {
      Alert.alert("Sin permiso");
      return;
    }
    if (!form.name.trim() || !form.leaderName.trim()) {
      Alert.alert("Completa nombre y líder");
      return;
    }
    const id = newId();
    enqueue({
      entity: "refam",
      action: "upsert",
      id,
      version: 0,
      data: {
        ...form,
        active: true,
        leaderUserId: role === "LIDER_REFAM" ? session?.user.id : null,
        friendIds: [],
      },
    });
    setForm({ name: "", code: "", leaderName: "", helpers: "", location: "" });
    setSelected(id);
    sync();
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>REFAM</Text>
      <Text style={styles.sub}>
        Reuniones Familiares de Amistad · misma base de amigos
      </Text>

      {can(role, "createRefam") && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Crear REFAM</Text>
          {(
            [
              ["name", "Nombre"],
              ["code", "Código"],
              ["leaderName", "Líder"],
              ["helpers", "Encargados"],
              ["location", "Lugar"],
            ] as const
          ).map(([key, label]) => (
            <TextInput
              key={key}
              style={styles.input}
              placeholder={label}
              placeholderTextColor={colors.muted}
              value={form[key]}
              onChangeText={(t) => setForm((f) => ({ ...f, [key]: t }))}
            />
          ))}
          <Pressable style={styles.btn} onPress={create}>
            <Text style={styles.btnText}>Crear</Text>
          </Pressable>
        </View>
      )}

      {groups.map((g) => (
        <Pressable
          key={g.id}
          style={[
            styles.card,
            current?.id === g.id && { borderColor: colors.principal, borderWidth: 2 },
          ]}
          onPress={() => setSelected(g.id)}
        >
          <Text style={styles.name}>{g.name}</Text>
          <Text style={styles.meta}>
            {g.code || "Sin código"} · {g.friendIds?.length || 0} amigos
          </Text>
        </Pressable>
      ))}

      {current && (
        <View style={[styles.card, { backgroundColor: colors.dark }]}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={{ color: "white", fontWeight: "800", fontSize: 20 }}>
                {current.name}
              </Text>
              <Text style={{ color: "#94A3B8" }}>
                {current.code || "REFAM"} · ficha
              </Text>
            </View>
            <View style={styles.badge}>
              <Text style={{ color: "#86EFAC", fontWeight: "700" }}>
                {current.active !== false ? "Activa" : "Inactiva"}
              </Text>
            </View>
          </View>
          <View style={styles.metrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Amigos asignados</Text>
              <Text style={styles.metricValue}>
                {current.friendIds?.length ||
                  records.friends.filter((f) => f.refamId === current.id).length}
              </Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Encargados</Text>
              <Text style={styles.metricValue}>
                {current.helpers
                  ? current.helpers.split(/\s+y\s+|,\s*/).filter(Boolean).length
                  : 0}
              </Text>
            </View>
          </View>
          <Text style={styles.darkMeta}>Líder: {current.leaderName}</Text>
          <Text style={styles.darkMeta}>
            Equipo: {current.helpers || "—"}
          </Text>
          {records.friends
            .filter((f) => f.refamId === current.id)
            .map((f) => {
              const visits = records.visits.filter((v) => v.friendId === f.id).length;
              return (
                <View key={f.id} style={styles.friendRow}>
                  <View style={styles.av}>
                    <Text style={{ color: colors.secundario, fontWeight: "700" }}>
                      {f.name
                        .split(" ")
                        .slice(0, 2)
                        .map((p) => p[0])
                        .join("")}
                    </Text>
                  </View>
                  <View>
                    <Text style={{ color: "white", fontWeight: "600" }}>{f.name}</Text>
                    <Text style={{ color: "#94A3B8", fontSize: 12 }}>
                      {visits} asistencias
                    </Text>
                  </View>
                </View>
              );
            })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fondo },
  title: { fontSize: 28, fontWeight: "800", color: colors.profundo },
  sub: { color: colors.muted, marginBottom: 14 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: { fontWeight: "700", marginBottom: 8, color: colors.profundo },
  input: {
    backgroundColor: colors.fondo,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    color: colors.text,
  },
  btn: {
    backgroundColor: colors.principal,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    marginTop: 4,
  },
  btnText: { color: "white", fontWeight: "700" },
  name: { fontWeight: "700", color: colors.profundo },
  meta: { color: colors.muted, marginTop: 4 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  badge: {
    backgroundColor: "#14532D",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  metrics: { flexDirection: "row", gap: 10, marginTop: 16 },
  metric: {
    flex: 1,
    backgroundColor: "#171717",
    borderRadius: 14,
    padding: 14,
  },
  metricLabel: { color: "#94A3B8", fontSize: 12 },
  metricValue: { color: "white", fontSize: 28, fontWeight: "800", marginTop: 4 },
  darkMeta: { color: "#CBD5E1", marginTop: 10 },
  friendRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#262626",
    marginTop: 8,
  },
  av: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#1E3A8A",
    alignItems: "center",
    justifyContent: "center",
  },
});
