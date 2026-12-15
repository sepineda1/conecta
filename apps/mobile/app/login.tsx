import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useStore } from "@/lib/store";
import { colors } from "@/lib/theme";

export default function LoginScreen() {
  const { session, login } = useStore();
  const router = useRouter();
  const [username, setUsername] = useState("ujier");
  const [password, setPassword] = useState("ipuc2026demo");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (session) return <Redirect href="/(tabs)" />;

  async function onLogin() {
    setLoading(true);
    setError("");
    try {
      await login(username.trim(), password);
      router.replace("/(tabs)");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.root}
    >
      <View style={styles.card}>
        <View style={styles.logo}>
          <Text style={{ color: "white", fontSize: 22, fontWeight: "700" }}>✝</Text>
        </View>
        <Text style={styles.title}>IPUC Conecta</Text>
        <Text style={styles.sub}>Asistencias y REFAM · acceso sencillo</Text>

        <Text style={styles.label}>Usuario</Text>
        <TextInput
          style={styles.input}
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />
        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Pressable style={styles.btn} onPress={onLogin} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Ingresar</Text>
          )}
        </Pressable>
        <Text style={styles.hint}>
          Demo: admin / ujier / lider / consulta{"\n"}
          Contraseña: ipuc2026demo
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.fondo,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.principal,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  title: { fontSize: 28, fontWeight: "700", color: colors.profundo },
  sub: { color: colors.muted, marginBottom: 20, marginTop: 6 },
  label: { color: colors.muted, marginBottom: 6, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    backgroundColor: colors.fondo,
    color: colors.text,
  },
  btn: {
    backgroundColor: colors.principal,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    marginTop: 18,
  },
  btnText: { color: "white", fontWeight: "700", fontSize: 16 },
  error: { color: "#DC2626", marginTop: 10 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 16, lineHeight: 18 },
});
