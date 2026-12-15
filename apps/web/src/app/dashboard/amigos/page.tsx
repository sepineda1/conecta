"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { can } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type Friend = {
  id: string;
  name: string;
  phone: string;
  notes: string;
  refamId: string | null;
  refam: { id: string; name: string; code: string } | null;
  visitCount: number;
};

type Cult = { id: string; date: string; type: string };
type Refam = { id: string; name: string };

export default function AmigosPage() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [cults, setCults] = useState<Cult[]>([]);
  const [refams, setRefams] = useState<Refam[]>([]);
  const [q, setQ] = useState("");
  const [role, setRole] = useState("CONSULTA");
  const [msg, setMsg] = useState("");

  async function load() {
    const s = getSession();
    if (!s) return;
    setRole(s.user.role);
    const [f, c, r] = await Promise.all([
      api<Friend[]>("/friends", { token: s.token }),
      api<Cult[]>("/cults", { token: s.token }),
      api<Refam[]>("/refams", { token: s.token }),
    ]);
    setFriends(f);
    setCults(c);
    setRefams(r);
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const filtered = useMemo(
    () =>
      friends.filter((f) => f.name.toLowerCase().includes(q.toLowerCase())),
    [friends, q]
  );

  async function createFriend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    const fd = new FormData(e.currentTarget);
    await api("/friends", {
      method: "POST",
      token: s.token,
      body: JSON.stringify({
        name: fd.get("name"),
        phone: fd.get("phone") || "",
        refamId: fd.get("refamId") || null,
      }),
    });
    e.currentTarget.reset();
    setMsg("Amigo registrado");
    await load();
  }

  async function registerVisit(friendId: string, cultId: string) {
    const s = getSession();
    if (!s || !cultId) return;
    try {
      await api("/visits", {
        method: "POST",
        token: s.token,
        body: JSON.stringify({ friendId, cultId }),
      });
      setMsg("Asistencia nominal registrada");
      await load();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Error");
    }
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Amigos</h1>
      <p className="muted">
        Base única compartida con el módulo REFAM. Un solo registro por persona.
      </p>
      {msg && <p style={{ color: "#60a5fa" }}>{msg}</p>}

      <input
        className="input"
        placeholder="Buscar por nombre"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        style={{ marginBottom: 16 }}
      />

      {can(role as never, "registerFriend") && (
        <form className="card" onSubmit={createFriend} style={{ marginBottom: 18 }}>
          <h2 style={{ marginTop: 0 }}>Registrar amigo</h2>
          <div className="grid-2">
            <label className="label">
              Nombre completo
              <input className="input" name="name" required />
            </label>
            <label className="label">
              Teléfono
              <input className="input" name="phone" />
            </label>
          </div>
          <label className="label">
            REFAM (opcional)
            <select className="input" name="refamId" defaultValue="">
              <option value="">Sin asignar</option>
              {refams.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn">Guardar amigo</button>
        </form>
      )}

      <div className="card">
        {filtered.map((f) => (
          <div
            key={f.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 16,
              padding: "14px 0",
              borderBottom: "1px solid #262626",
              alignItems: "center",
            }}
          >
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: "50%",
                  background: "#1e3a8a",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700,
                  color: "#93c5fd",
                }}
              >
                {f.name
                  .split(" ")
                  .slice(0, 2)
                  .map((p) => p[0])
                  .join("")}
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{f.name}</div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {f.visitCount} asistencias
                  {f.refam ? ` · ${f.refam.name}` : " · Sin REFAM"}
                </div>
              </div>
            </div>
            {can(role as never, "registerVisit") && (
              <div style={{ display: "flex", gap: 8 }}>
                <select
                  className="input"
                  style={{ marginTop: 0, minWidth: 180 }}
                  id={`cult-${f.id}`}
                  defaultValue={cults[0]?.id || ""}
                >
                  {cults.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.date} · {c.type}
                    </option>
                  ))}
                </select>
                <button
                  className="btn"
                  type="button"
                  onClick={() => {
                    const el = document.getElementById(
                      `cult-${f.id}`
                    ) as HTMLSelectElement;
                    registerVisit(f.id, el?.value);
                  }}
                >
                  Asistió
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
