"use client";

import { COLORS, ROLE_LABELS } from "@ipuc/shared";
import { getSession } from "@/lib/api";
import { useEffect, useState } from "react";

export default function AjustesPage() {
  const [session, setSession] = useState(getSession());

  useEffect(() => {
    setSession(getSession());
  }, []);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Ajustes</h1>
      <div className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>Sesión</h2>
        <p>
          Usuario: <strong>{session?.user.username}</strong>
        </p>
        <p>
          Nombre: <strong>{session?.user.name}</strong>
        </p>
        <p>
          Rol:{" "}
          <strong>
            {ROLE_LABELS[session?.user.role as keyof typeof ROLE_LABELS] ||
              session?.user.role}
          </strong>
        </p>
      </div>
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Línea gráfica</h2>
        <p className="muted">
          Consistente en móvil y web. Paleta oficial IPUC Conecta.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {Object.entries(COLORS).map(([name, hex]) => (
            <div key={name} style={{ textAlign: "center" }}>
              <div
                style={{
                  width: 72,
                  height: 48,
                  borderRadius: 12,
                  background: hex,
                  border: "1px solid #333",
                }}
              />
              <div style={{ fontSize: 12, marginTop: 6 }}>{name}</div>
              <div className="muted" style={{ fontSize: 11 }}>
                {hex}
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 16, marginBottom: 0 }}>
          API: {process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"}
        </p>
      </div>
    </div>
  );
}
