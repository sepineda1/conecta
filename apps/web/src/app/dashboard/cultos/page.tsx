"use client";

import { FormEvent, useEffect, useState } from "react";
import { DEMOGRAPHICS, can, emptyCounts, type Counts } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type Cult = {
  id: string;
  date: string;
  type: string;
  note: string;
  counts: Counts;
  total: number;
};

export default function CultosPage() {
  const [cults, setCults] = useState<Cult[]>([]);
  const [counts, setCounts] = useState<Counts>(emptyCounts());
  const [role, setRole] = useState("CONSULTA");
  const [msg, setMsg] = useState("");

  async function load() {
    const s = getSession();
    if (!s) return;
    setRole(s.user.role);
    setCults(await api<Cult[]>("/cults", { token: s.token }));
  }

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const s = getSession();
    if (!s) return;
    const fd = new FormData(e.currentTarget);
    await api("/cults", {
      method: "POST",
      token: s.token,
      body: JSON.stringify({
        date: fd.get("date"),
        type: fd.get("type"),
        note: fd.get("note") || "",
        counts,
      }),
    });
    setCounts(emptyCounts());
    e.currentTarget.reset();
    setMsg("Asistencia guardada");
    await load();
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const allow = can(role as never, "registerCult");

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Cultos</h1>
      {msg && <p className="muted">{msg}</p>}

      {allow && (
        <form className="card" onSubmit={onSubmit} style={{ marginBottom: 18 }}>
          <h2 style={{ marginTop: 0 }}>Nueva asistencia</h2>
          <div className="grid-2">
            <label className="label">
              Fecha
              <input
                className="input"
                type="date"
                name="date"
                required
                defaultValue={new Date().toISOString().slice(0, 10)}
              />
            </label>
            <label className="label">
              Tipo de culto
              <input
                className="input"
                name="type"
                required
                placeholder="Escuela dominical"
                defaultValue="Escuela dominical"
              />
            </label>
          </div>
          <div
            className="card"
            style={{
              background: "#0f172a",
              borderColor: "#1e3a8a",
              textAlign: "center",
              marginBottom: 14,
            }}
          >
            <div style={{ color: "#60a5fa" }}>Total de asistentes</div>
            <div style={{ fontSize: 48, fontWeight: 700, color: "#2563eb" }}>
              {total}
            </div>
          </div>
          <div className="grid-2">
            {DEMOGRAPHICS.map((d) => (
              <div key={d.key} className="card" style={{ padding: 14 }}>
                <div style={{ marginBottom: 10, fontWeight: 600 }}>{d.label}</div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() =>
                      setCounts((c) => ({
                        ...c,
                        [d.key]: Math.max(0, c[d.key as keyof Counts] - 1),
                      }))
                    }
                  >
                    −
                  </button>
                  <strong style={{ fontSize: 24, minWidth: 40, textAlign: "center" }}>
                    {counts[d.key as keyof Counts]}
                  </strong>
                  <button
                    type="button"
                    className="btn"
                    onClick={() =>
                      setCounts((c) => ({
                        ...c,
                        [d.key]: c[d.key as keyof Counts] + 1,
                      }))
                    }
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
          <label className="label" style={{ marginTop: 14 }}>
            Observaciones
            <textarea className="input" name="note" rows={3} />
          </label>
          <button className="btn" type="submit">
            Guardar asistencia
          </button>
        </form>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Historial</h2>
        <div style={{ display: "grid", gap: 10 }}>
          {cults.map((c) => (
            <div
              key={c.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                padding: "12px 0",
                borderBottom: "1px solid #262626",
              }}
            >
              <div>
                <div style={{ fontWeight: 600 }}>
                  {c.date} · {c.type}
                </div>
                <div className="muted" style={{ fontSize: 13 }}>
                  {DEMOGRAPHICS.map(
                    (d) => `${d.label}: ${c.counts[d.key as keyof Counts]}`
                  ).join(" · ")}
                </div>
              </div>
              <strong style={{ fontSize: 22 }}>{c.total}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
