"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession, setSession, type Session } from "@/lib/api";

const NAV = [
  { href: "/dashboard", label: "Resumen", icon: "◆" },
  { href: "/dashboard/cultos", label: "Cultos", icon: "▣" },
  { href: "/dashboard/amigos", label: "Amigos", icon: "♡" },
  { href: "/dashboard/refam", label: "REFAM", icon: "⌂" },
  { href: "/dashboard/reportes", label: "Reportes", icon: "▤" },
  { href: "/dashboard/usuarios", label: "Usuarios", icon: "◎" },
  { href: "/dashboard/ajustes", label: "Ajustes", icon: "⚙" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setLocal] = useState<Session | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) router.replace("/login");
    else setLocal(s);
  }, [router]);

  if (!session) {
    return (
      <div style={{ padding: 40, color: "#94a3b8" }}>Cargando panel…</div>
    );
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside
        style={{
          width: 240,
          borderRight: "1px solid #262626",
          padding: "24px 16px",
          background: "#0a0a0a",
          position: "sticky",
          top: 0,
          height: "100vh",
        }}
      >
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 28 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "#2563eb",
              display: "grid",
              placeItems: "center",
              fontWeight: 700,
            }}
          >
            ✝
          </div>
          <div>
            <div style={{ fontWeight: 700 }}>IPUC Conecta</div>
            <div className="muted" style={{ fontSize: 12 }}>
              Panel administrativo
            </div>
          </div>
        </div>
        <nav style={{ display: "grid", gap: 6 }}>
          {NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                style={{
                  display: "flex",
                  gap: 10,
                  alignItems: "center",
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: active ? "rgba(37,99,235,0.18)" : "transparent",
                  color: active ? "#60a5fa" : "#94a3b8",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span style={{ width: 18 }}>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <button
          className="btn-ghost"
          style={{ marginTop: 28, width: "100%" }}
          onClick={() => {
            setSession(null);
            router.replace("/login");
          }}
        >
          Cerrar sesión
        </button>
      </aside>
      <div style={{ flex: 1, minWidth: 0 }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "18px 28px",
            borderBottom: "1px solid #262626",
          }}
        >
          <div className="muted" style={{ fontSize: 14 }}>
            {session.user.name} · {session.user.role}
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <span className="muted">🔔</span>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "#2563eb",
                display: "grid",
                placeItems: "center",
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              {session.user.name.slice(0, 1)}
            </div>
          </div>
        </header>
        <main style={{ padding: 28 }}>{children}</main>
      </div>
    </div>
  );
}
