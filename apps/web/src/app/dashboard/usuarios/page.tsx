"use client";

import { FormEvent, useEffect, useState } from "react";
import { ROLE_LABELS, ROLES, can } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type User = {
  id: string;
  username: string;
  name: string;
  role: string;
  createdAt: string;
};

export default function UsuariosPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [role, setRole] = useState("CONSULTA");
  const [msg, setMsg] = useState("");

  async function load() {
    const s = getSession();
    if (!s) return;
    setRole(s.user.role);
    if (!can(s.user.role as never, "manageUsers")) {
      setMsg("Solo el administrador puede gestionar usuarios.");
      return;
    }
    setUsers(await api<User[]>("/users", { token: s.token }));
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    const fd = new FormData(e.currentTarget);
    try {
      await api("/users", {
        method: "POST",
        token: s.token,
        body: JSON.stringify({
          username: fd.get("username"),
          password: fd.get("password"),
          name: fd.get("name"),
          role: fd.get("role"),
        }),
      });
      e.currentTarget.reset();
      setMsg("Usuario creado");
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Error");
    }
  }

  if (!can(role as never, "manageUsers")) {
    return (
      <div>
        <h1 style={{ marginTop: 0 }}>Usuarios</h1>
        <p className="muted">{msg || "Sin permiso"}</p>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Usuarios</h1>
      <p className="muted">Roles: Administrador, Ujier, Líder REFAM, Consulta.</p>
      {msg && <p style={{ color: "#60a5fa" }}>{msg}</p>}

      <form className="card" onSubmit={onSubmit} style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>Crear usuario</h2>
        <div className="grid-2">
          <label className="label">
            Nombre
            <input className="input" name="name" required />
          </label>
          <label className="label">
            Usuario
            <input className="input" name="username" required />
          </label>
          <label className="label">
            Contraseña
            <input className="input" name="password" type="password" required minLength={8} />
          </label>
          <label className="label">
            Rol
            <select className="input" name="role" defaultValue="UJIER">
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn">Crear</button>
      </form>

      <div className="card">
        {users.map((u) => (
          <div
            key={u.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "12px 0",
              borderBottom: "1px solid #262626",
            }}
          >
            <div>
              <div style={{ fontWeight: 600 }}>{u.name}</div>
              <div className="muted" style={{ fontSize: 13 }}>
                @{u.username}
              </div>
            </div>
            <span style={{ color: "#60a5fa" }}>
              {ROLE_LABELS[u.role as keyof typeof ROLE_LABELS] || u.role}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
