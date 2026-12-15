"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DEMOGRAPHICS, sumCounts } from "@ipuc/shared";
import { api, getSession } from "@/lib/api";

type Stats = {
  totals: Record<string, number> & { total: number };
  weekTotal: number;
  friends: number;
  refams: number;
  cults: number;
  monthly: { month: string; value: number }[];
};

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

export default function ResumenPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const s = getSession();
    if (!s) return;
    api<Stats>("/stats", { token: s.token })
      .then(setStats)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p style={{ color: "#f87171" }}>{error}</p>;
  if (!stats) return <p className="muted">Cargando resumen…</p>;

  const chartData = stats.monthly.map((m) => ({
    name: MONTHS[Number(m.month.slice(5, 7)) - 1] || m.month,
    value: m.value,
  }));

  const distTotal = Math.max(1, stats.totals.total);
  const bars = DEMOGRAPHICS.map((d) => ({
    label: d.label,
    value: stats.totals[d.key] || 0,
    pct: Math.round(((stats.totals[d.key] || 0) / distTotal) * 100),
  })).sort((a, b) => b.value - a.value);

  const cards = [
    { label: "Asistencias", value: stats.totals.total, icon: "👥" },
    { label: "Amigos", value: stats.friends, icon: "♡" },
    { label: "REFAM activas", value: stats.refams, icon: "⌂" },
    { label: "Cultos", value: stats.cults, icon: "📅" },
  ];

  return (
    <div>
      <h1 style={{ margin: "0 0 6px", fontSize: 28 }}>Resumen general</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: 24 }}>
        Diciembre 2026 · Datos de la congregación
      </p>

      <div className="grid-4" style={{ marginBottom: 18 }}>
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="muted" style={{ fontSize: 14 }}>
              {c.icon} {c.label}
            </div>
            <div style={{ fontSize: 36, fontWeight: 700, marginTop: 8 }}>
              {c.value.toLocaleString("es-CO")}
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginBottom: 18 }}>
        <h2 style={{ marginTop: 0 }}>Crecimiento de asistencias</h2>
        <div style={{ width: "100%", height: 280 }}>
          <ResponsiveContainer>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="blueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#262626" strokeDasharray="4 4" />
              <XAxis dataKey="name" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip
                contentStyle={{
                  background: "#141414",
                  border: "1px solid #262626",
                  borderRadius: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#2563eb"
                strokeWidth={3}
                fill="url(#blueFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Distribución de asistentes</h2>
        <div style={{ display: "grid", gap: 14 }}>
          {bars.map((b) => (
            <div key={b.label}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 6,
                  fontSize: 14,
                }}
              >
                <span>{b.label}</span>
                <span className="muted">{b.pct}%</span>
              </div>
              <div
                style={{
                  height: 10,
                  borderRadius: 999,
                  background: "#1f2937",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${b.pct}%`,
                    height: "100%",
                    background: "#2563eb",
                    borderRadius: 999,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13, marginBottom: 0, marginTop: 16 }}>
          Semana actual: {stats.weekTotal} · Total histórico:{" "}
          {sumCounts({
            caballeros: stats.totals.caballeros,
            damas: stats.totals.damas,
            jovenes: stats.totals.jovenes,
            adolescentes: stats.totals.adolescentes,
            ninos: stats.totals.ninos,
            amigos: stats.totals.amigos,
          })}
        </p>
      </div>
    </div>
  );
}
