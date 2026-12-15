export const ROLES = ["ADMIN", "UJIER", "LIDER_REFAM", "CONSULTA"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrador",
  UJIER: "Ujier",
  LIDER_REFAM: "Líder REFAM",
  CONSULTA: "Consulta",
};

export const DEMOGRAPHICS = [
  { key: "caballeros", label: "Caballeros" },
  { key: "damas", label: "Damas" },
  { key: "jovenes", label: "Jóvenes" },
  { key: "adolescentes", label: "Adolescentes" },
  { key: "ninos", label: "Niños" },
  { key: "amigos", label: "Amigos / visitas" },
] as const;

export type DemographicKey = (typeof DEMOGRAPHICS)[number]["key"];

export const COLORS = {
  profundo: "#172554",
  principal: "#2563EB",
  secundario: "#60A5FA",
  suave: "#DBEAFE",
  fondo: "#F1F5F9",
} as const;

export const PERMISSIONS = {
  registerCult: ["ADMIN", "UJIER"] as Role[],
  registerFriend: ["ADMIN", "UJIER", "LIDER_REFAM"] as Role[],
  registerVisit: ["ADMIN", "UJIER"] as Role[],
  createRefam: ["ADMIN", "LIDER_REFAM"] as Role[],
  manageUsers: ["ADMIN"] as Role[],
  viewStats: ["ADMIN", "UJIER", "LIDER_REFAM", "CONSULTA"] as Role[],
  viewHistory: ["ADMIN", "UJIER", "LIDER_REFAM", "CONSULTA"] as Role[],
};

export function can(role: Role, permission: keyof typeof PERMISSIONS): boolean {
  return PERMISSIONS[permission].includes(role);
}

export const emptyCounts = () => ({
  caballeros: 0,
  damas: 0,
  jovenes: 0,
  adolescentes: 0,
  ninos: 0,
  amigos: 0,
});

export type Counts = ReturnType<typeof emptyCounts>;

export function sumCounts(c: Counts): number {
  return (
    c.caballeros +
    c.damas +
    c.jovenes +
    c.adolescentes +
    c.ninos +
    c.amigos
  );
}

export type SyncOp = {
  op: string;
  entity: "cult" | "friend" | "refam" | "visit";
  action: "upsert" | "delete";
  id: string;
  data: Record<string, unknown>;
  version: number;
};
