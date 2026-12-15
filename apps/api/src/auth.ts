import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import type { Role } from "@ipuc/shared";
import { can, type PERMISSIONS } from "@ipuc/shared";
import { prisma } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "ipuc-conecta-dev-secret";

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: Role;
};

export function signToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, username: user.username, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    return res.status(401).json({ error: "Inicia sesión" });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      sub: string;
      username: string;
      name: string;
      role: Role;
    };
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) return res.status(401).json({ error: "Inicia sesión" });
    (req as Request & { user: AuthUser }).user = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role as Role,
    };
    next();
  } catch {
    return res.status(401).json({ error: "Inicia sesión" });
  }
}

export function requirePerm(permission: keyof typeof PERMISSIONS) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Request & { user: AuthUser }).user;
    if (!user || !can(user.role, permission)) {
      return res.status(403).json({ error: "Sin permiso" });
    }
    next();
  };
}

export async function refamScopeIds(user: AuthUser): Promise<string[] | null> {
  if (user.role === "ADMIN" || user.role === "UJIER" || user.role === "CONSULTA") {
    return null;
  }
  if (user.role === "LIDER_REFAM") {
    const groups = await prisma.refam.findMany({
      where: { leaderUserId: user.id },
      select: { id: true },
    });
    return groups.map((g) => g.id);
  }
  return [];
}
