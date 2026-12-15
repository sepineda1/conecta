"use client";

import { useEffect, useState } from "react";
import { DEMOGRAPHICS } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type Stats = {
  totals: Record<string, number> & { total: number };
  weekday: number[];
  weekTotal: number;
  monthly: { month: string; value: number }[];
};

const DAYS = ["L", "M", "M", "J", "V", "S", "D"];

export default function ReportesPage() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) return;
    api<Stats>("/stats", { token: s.token }).then(setStats);
  }, []);

  if (!stats) return <p className="muted">Cargando reportes…</p>;

  const maxDay = Math.max(1, ...stats.weekday);

  return (
    <div>
      <h1 style={{ marginTop: 0 }}>Reportes</h1>
      <p className="muted">Estadísticas de asistencia semanal y distribución.</p>

      <div className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>Asistencia semanal</h2>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{stats.weekTotal}</div>
        <p className="muted">Personas registradas esta semana</p>
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            gap: 10,
            height: 180,
            marginTop: 20,
          }}
        >
          {stats.weekday.map((v, i) => (
            <div key={i} style={{ flex: 1, textAlign: "center" }}>
              <div
                style={{
                  height: `${(v / maxDay) * 140}px`,
                  minHeight: v > 0 ? 8 : 2,
                  background: i === 6 ? "#2563eb" : "#60a5fa",
                  borderRadius: 10,
                  marginBottom: 8,
                }}
              />
              <div className="muted">{DAYS[i]}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Distribución histórica</h2>
        <div className="grid-2">
          {DEMOGRAPHICS.map((d) => (
            <div key={d.key} className="card" style={{ background: "#0f0f0f" }}>
              <div className="muted">{d.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>
                {stats.totals[d.key] || 0}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
