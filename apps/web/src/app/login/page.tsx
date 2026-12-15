"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setSession } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      const data = await api<{
        token: string;
        user: { id: string; username: string; name: string; role: string };
      }>("/login", {
        method: "POST",
        body: JSON.stringify({
          username: fd.get("username"),
          password: fd.get("password"),
        }),
      });
      setSession(data);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background:
          "radial-gradient(ellipse at top, rgba(37,99,235,0.25), transparent 55%), #0a0a0a",
        padding: 24,
      }}
    >
      <form
        onSubmit={onSubmit}
        className="card"
        style={{ width: "100%", maxWidth: 420 }}
      >
        <div style={{ marginBottom: 24 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              background: "#2563eb",
              display: "grid",
              placeItems: "center",
              marginBottom: 14,
              fontSize: 22,
            }}
          >
            ✝
          </div>
          <h1 style={{ margin: 0, fontSize: 28 }}>IPUC Conecta</h1>
          <p className="muted" style={{ marginTop: 8 }}>
            Panel administrativo · Inicia sesión
          </p>
        </div>
        <label className="label">
          Usuario
          <input className="input" name="username" required defaultValue="admin" />
        </label>
        <label className="label">
          Contraseña
          <input
            className="input"
            name="password"
            type="password"
            required
            defaultValue="ipuc2026demo"
          />
        </label>
        {error && (
          <p style={{ color: "#f87171", marginTop: 0 }}>{error}</p>
        )}
        <button className="btn" style={{ width: "100%" }} disabled={loading}>
          {loading ? "Ingresando…" : "Ingresar"}
        </button>
        <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>
          Demo: admin / ujier / lider / consulta — contraseña{" "}
          <code>ipuc2026demo</code>
        </p>
      </form>
    </div>
  );
}
