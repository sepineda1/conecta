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

export default function AmigosScreen() {
  const { session, records, enqueue, sync } = useStore();
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const role = session?.user.role || "CONSULTA";

  const list = useMemo(
    () =>
      records.friends
        .filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [records.friends, q]
  );

  function addFriend() {
    if (!can(role, "registerFriend")) {
      Alert.alert("Sin permiso");
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) return;
    const dup = records.friends.some(
      (f) => f.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) {
      Alert.alert(
        "Nombre similar",
        "Ya existe un amigo con ese nombre. ¿Registrar de todos modos?",
        [
          { text: "Cancelar", style: "cancel" },
          { text: "Sí", onPress: () => saveFriend(trimmed) },
        ]
      );
      return;
    }
    saveFriend(trimmed);
  }

  function saveFriend(trimmed: string) {
    const id = newId();
    let refamId: string | null = null;
    if (role === "LIDER_REFAM") {
      const mine = records.refams.find((r) => r.leaderUserId === session?.user.id);
      refamId = mine?.id || null;
    }
    enqueue({
      entity: "friend",
      action: "upsert",
      id,
      version: 0,
      data: { name: trimmed, phone: "", notes: "", refamId },
    });
    setName("");
    sync();
  }

  function registerVisit(friendId: string) {
    if (!can(role, "registerVisit")) {
      Alert.alert("Sin permiso", "Solo ujieres y administradores registran asistencia nominal.");
      return;
    }
    const cult = [...records.cults].sort((a, b) => b.date.localeCompare(a.date))[0];
    if (!cult) {
      Alert.alert("Primero registra un culto");
      return;
    }
    if (
      records.visits.some((v) => v.friendId === friendId && v.cultId === cult.id)
    ) {
      Alert.alert("Ya registrado en el último culto");
      return;
    }
    enqueue({
      entity: "visit",
      action: "upsert",
      id: newId(),
      version: 0,
      data: { cultId: cult.id, friendId },
    });
    Alert.alert("Listo", `Asistencia nominal en ${cult.type}`);
    sync();
  }

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ padding: 20 }}>
      <Text style={styles.title}>Amigos</Text>
      <Text style={styles.sub}>Registro único compartido con REFAM</Text>
      <TextInput
        style={styles.input}
        placeholder="Buscar por nombre"
        placeholderTextColor={colors.muted}
        value={q}
        onChangeText={setQ}
      />

      {can(role, "registerFriend") && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Registrar amigo</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre completo"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
          />
          <Pressable style={styles.btn} onPress={addFriend}>
            <Text style={styles.btnText}>Guardar</Text>
          </Pressable>
        </View>
      )}

      {list.map((f) => {
        const visits = records.visits.filter((v) => v.friendId === f.id).length;
        const refam = records.refams.find((r) => r.id === f.refamId);
        return (
          <View key={f.id} style={styles.card}>
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View style={styles.av}>
                <Text style={{ color: colors.principal, fontWeight: "700" }}>
                  {f.name
                    .split(" ")
                    .slice(0, 2)
                    .map((p) => p[0])
                    .join("")}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{f.name}</Text>
                <Text style={styles.meta}>
                  {visits} asistencias
                  {refam ? ` · ${refam.name}` : " · Sin REFAM"}
                </Text>
              </View>
            </View>
            {can(role, "registerVisit") && (
              <Pressable
                style={[styles.btn, { marginTop: 12 }]}
                onPress={() => registerVisit(f.id)}
              >
                <Text style={styles.btnText}>Registrar asistencia</Text>
              </Pressable>
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.fondo },
  title: { fontSize: 28, fontWeight: "800", color: colors.profundo },
  sub: { color: colors.muted, marginBottom: 14 },
  input: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    color: colors.text,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
  },
  cardTitle: { fontWeight: "700", marginBottom: 8, color: colors.profundo },
  btn: {
    backgroundColor: colors.principal,
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
  btnText: { color: "white", fontWeight: "700" },
  av: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.suave,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontWeight: "700", color: colors.profundo },
  meta: { color: colors.muted, marginTop: 2, fontSize: 13 },
});
