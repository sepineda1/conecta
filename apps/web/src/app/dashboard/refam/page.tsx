"use client";

import { FormEvent, useEffect, useState } from "react";
import { can } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type Refam = {
  id: string;
  name: string;
  code: string;
  leaderName: string;
  helpers: string;
  location: string;
  active: boolean;
  friends: { id: string; name: string }[];
  friendCount: number;
};

type Friend = { id: string; name: string; refamId: string | null };

export default function RefamPage() {
  const [refams, setRefams] = useState<Refam[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [role, setRole] = useState("CONSULTA");
  const [selected, setSelected] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  async function load() {
    const s = getSession();
    if (!s) return;
    setRole(s.user.role);
    const [r, f] = await Promise.all([
      api<Refam[]>("/refams", { token: s.token }),
      api<Friend[]>("/friends", { token: s.token }),
    ]);
    setRefams(r);
    setFriends(f);
    if (!selected && r[0]) setSelected(r[0].id);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  async function createRefam(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    const fd = new FormData(e.currentTarget);
    const friendIds = fd.getAll("friends").map(String);
    await api("/refams", {
      method: "POST",
      token: s.token,
      body: JSON.stringify({
        name: fd.get("name"),
        code: fd.get("code") || "",
        leaderName: fd.get("leaderName"),
        helpers: fd.get("helpers") || "",
        location: fd.get("location") || "",
        friendIds,
      }),
    });
    e.currentTarget.reset();
    setMsg("REFAM creada");
    await load();
  }

  const current = refams.find((r) => r.id === selected);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>REFAM</h1>
      <p className="muted">
        Reuniones Familiares de Amistad — misma base de amigos que asistencias.
      </p>
      {msg && <p style={{ color: "#60a5fa" }}>{msg}</p>}

      {can(role as never, "createRefam") && (
        <form className="card" onSubmit={createRefam} style={{ marginBottom: 18 }}>
          <h2 style={{ marginTop: 0 }}>Crear REFAM</h2>
          <div className="grid-2">
            <label className="label">
              Nombre
              <input className="input" name="name" required />
            </label>
            <label className="label">
              Código
              <input className="input" name="code" placeholder="REFAM 003" />
            </label>
            <label className="label">
              Líder
              <input className="input" name="leaderName" required />
            </label>
            <label className="label">
              Encargados
              <input className="input" name="helpers" />
            </label>
          </div>
          <label className="label">
            Lugar
            <input className="input" name="location" />
          </label>
          <div style={{ marginBottom: 12 }}>
            <div className="muted" style={{ marginBottom: 8 }}>
              Asignar amigos existentes
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {friends.map((f) => (
                <label key={f.id} style={{ display: "flex", gap: 8 }}>
                  <input type="checkbox" name="friends" value={f.id} />
                  {f.name}
                </label>
              ))}
            </div>
          </div>
          <button className="btn">Crear REFAM</button>
        </form>
      )}

      <div className="grid-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Grupos</h2>
          {refams.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelected(r.id)}
              style={{
                width: "100%",
                textAlign: "left",
                background: selected === r.id ? "rgba(37,99,235,0.15)" : "transparent",
                border: "1px solid #262626",
                borderRadius: 12,
                color: "white",
                padding: 14,
                marginBottom: 8,
              }}
            >
              <div style={{ fontWeight: 600 }}>{r.name}</div>
              <div className="muted" style={{ fontSize: 13 }}>
                {r.code || "Sin código"} · {r.friendCount} amigos
              </div>
            </button>
          ))}
        </div>

        {current && (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: "white",
                      color: "#2563eb",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    ⌂
                  </div>
                  <div>
                    <h2 style={{ margin: 0 }}>{current.name}</h2>
                    <div className="muted">
                      {current.code || "REFAM"} · Ejemplo
                    </div>
                  </div>
                </div>
              </div>
              <span
                style={{
                  background: current.active ? "#14532d" : "#450a0a",
                  color: current.active ? "#86efac" : "#fca5a5",
                  borderRadius: 999,
                  padding: "6px 12px",
                  fontSize: 13,
                  height: "fit-content",
                }}
              >
                {current.active ? "Activa" : "Inactiva"}
              </span>
            </div>

            <div className="grid-2" style={{ marginTop: 16 }}>
              <div className="card" style={{ background: "#0f0f0f" }}>
                <div className="muted">Amigos asignados</div>
                <div style={{ fontSize: 32, fontWeight: 700 }}>
                  {current.friendCount}
                </div>
              </div>
              <div className="card" style={{ background: "#0f0f0f" }}>
                <div className="muted">Encargados</div>
                <div style={{ fontSize: 32, fontWeight: 700 }}>
                  {current.helpers
                    ? current.helpers.split(/\s+y\s+|,\s*/).filter(Boolean).length
                    : 0}
                </div>
              </div>
            </div>

            <p style={{ marginTop: 16 }}>
              <span className="muted">Líder de REFAM:</span> {current.leaderName}
            </p>
            <p>
              <span className="muted">Equipo encargado:</span>{" "}
              {current.helpers || "—"}
            </p>
            <p>
              <span className="muted">Lugar:</span> {current.location || "—"}
            </p>

            <h3>Amigos asignados</h3>
            {current.friends.map((f) => (
              <div
                key={f.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  padding: "12px 0",
                  borderTop: "1px solid #262626",
                }}
              >
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: "50%",
                      background: "#1e3a8a",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {f.name
                      .split(" ")
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join("")}
                  </div>
                  <span>{f.name}</span>
                </div>
                <span className="muted">›</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
