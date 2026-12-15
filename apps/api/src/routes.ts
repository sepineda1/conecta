import { Router } from "express";
import bcrypt from "bcryptjs";
import {
  can,
  cultSchema,
  friendSchema,
  loginSchema,
  refamSchema,
  ROLES,
  sumCounts,
  syncRequestSchema,
  visitSchema,
  type Counts,
  type Role,
} from "@ipuc/shared";
import { prisma } from "./db.js";
import {
  authMiddleware,
  refamScopeIds,
  requirePerm,
  signToken,
  type AuthUser,
} from "./auth.js";
import type { Request } from "express";

const router = Router();

function user(req: Request): AuthUser {
  return (req as Request & { user: AuthUser }).user;
}

function cultCounts(c: {
  caballeros: number;
  damas: number;
  jovenes: number;
  adolescentes: number;
  ninos: number;
  amigos: number;
}): Counts {
  return {
    caballeros: c.caballeros,
    damas: c.damas,
    jovenes: c.jovenes,
    adolescentes: c.adolescentes,
    ninos: c.ninos,
    amigos: c.amigos,
  };
}

function serializeCult(c: Awaited<ReturnType<typeof prisma.cult.findFirst>> & object) {
  if (!c) return null;
  const counts = cultCounts(c);
  return {
    id: c.id,
    date: c.date,
    type: c.type,
    note: c.note,
    counts,
    total: sumCounts(counts),
    version: c.version,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const found = await prisma.user.findUnique({
    where: { username: parsed.data.username },
  });
  if (!found || !(await bcrypt.compare(parsed.data.password, found.passwordHash))) {
    return res.status(401).json({ error: "Credenciales incorrectas" });
  }
  const authUser: AuthUser = {
    id: found.id,
    username: found.username,
    name: found.name,
    role: found.role as Role,
  };
  return res.json({
    token: signToken(authUser),
    user: authUser,
  });
});

router.get("/me", authMiddleware, async (req, res) => {
  res.json({ user: user(req) });
});

router.get("/stats", authMiddleware, requirePerm("viewStats"), async (req, res) => {
  const u = user(req);
  const scope = await refamScopeIds(u);

  const cults = await prisma.cult.findMany({ orderBy: { date: "asc" } });
  const friends =
    scope === null
      ? await prisma.friend.findMany()
      : await prisma.friend.findMany({ where: { refamId: { in: scope } } });
  const refams =
    scope === null
      ? await prisma.refam.findMany()
      : await prisma.refam.findMany({ where: { id: { in: scope } } });

  const totals = cults.reduce(
    (acc, c) => {
      const counts = cultCounts(c);
      acc.total += sumCounts(counts);
      acc.caballeros += counts.caballeros;
      acc.damas += counts.damas;
      acc.jovenes += counts.jovenes;
      acc.adolescentes += counts.adolescentes;
      acc.ninos += counts.ninos;
      acc.amigos += counts.amigos;
      return acc;
    },
    {
      total: 0,
      caballeros: 0,
      damas: 0,
      jovenes: 0,
      adolescentes: 0,
      ninos: 0,
      amigos: 0,
    }
  );

  const byMonth: Record<string, number> = {};
  for (const c of cults) {
    const key = c.date.slice(0, 7);
    byMonth[key] = (byMonth[key] || 0) + sumCounts(cultCounts(c));
  }

  const weekStart = new Date();
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const weekIso = weekStart.toISOString().slice(0, 10);
  const weekCults = cults.filter((c) => c.date >= weekIso);
  const weekTotal = weekCults.reduce((a, c) => a + sumCounts(cultCounts(c)), 0);

  const weekday = [0, 0, 0, 0, 0, 0, 0];
  for (const c of weekCults) {
    const d = new Date(c.date + "T12:00:00");
    weekday[d.getDay()] += sumCounts(cultCounts(c));
  }

  res.json({
    totals,
    weekTotal,
    weekday: [weekday[1], weekday[2], weekday[3], weekday[4], weekday[5], weekday[6], weekday[0]],
    friends: friends.length,
    refams: refams.filter((r) => r.active).length,
    cults: cults.length,
    monthly: Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, value]) => ({ month, value })),
    lastCult: serializeCult(cults[cults.length - 1] || null),
  });
});

router.get("/cults", authMiddleware, requirePerm("viewHistory"), async (_req, res) => {
  const cults = await prisma.cult.findMany({ orderBy: { date: "desc" } });
  res.json(cults.map((c) => serializeCult(c)));
});

router.post("/cults", authMiddleware, requirePerm("registerCult"), async (req, res) => {
  const parsed = cultSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const { date, type, note, counts } = parsed.data;
  const cult = await prisma.cult.create({
    data: { date, type, note: note || "", ...counts },
  });
  res.status(201).json(serializeCult(cult));
});

router.get("/friends", authMiddleware, requirePerm("viewHistory"), async (req, res) => {
  const u = user(req);
  const scope = await refamScopeIds(u);
  const friends = await prisma.friend.findMany({
    where: scope === null ? undefined : { refamId: { in: scope } },
    include: {
      refam: { select: { id: true, name: true, code: true } },
      visits: { select: { id: true, cultId: true } },
    },
    orderBy: { name: "asc" },
  });
  res.json(
    friends.map((f) => ({
      id: f.id,
      name: f.name,
      phone: f.phone,
      notes: f.notes,
      refamId: f.refamId,
      refam: f.refam,
      visitCount: f.visits.length,
      version: f.version,
    }))
  );
});

router.post("/friends", authMiddleware, requirePerm("registerFriend"), async (req, res) => {
  const parsed = friendSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const u = user(req);
  let refamId = parsed.data.refamId ?? null;
  if (u.role === "LIDER_REFAM") {
    const scope = await refamScopeIds(u);
    if (!scope?.length) return res.status(403).json({ error: "Sin REFAM asignada" });
    if (refamId && !scope.includes(refamId)) {
      return res.status(403).json({ error: "Solo tu REFAM" });
    }
    refamId = refamId || scope[0];
  }
  const friend = await prisma.friend.create({
    data: {
      name: parsed.data.name.trim(),
      phone: parsed.data.phone || "",
      notes: parsed.data.notes || "",
      refamId,
    },
  });
  res.status(201).json(friend);
});

router.patch("/friends/:id", authMiddleware, requirePerm("registerFriend"), async (req, res) => {
  const parsed = friendSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const u = user(req);
  const existing = await prisma.friend.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: "No encontrado" });
  if (u.role === "LIDER_REFAM") {
    const scope = await refamScopeIds(u);
    if (!existing.refamId || !scope?.includes(existing.refamId)) {
      return res.status(403).json({ error: "Solo tu REFAM" });
    }
  }
  const friend = await prisma.friend.update({
    where: { id: req.params.id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      ...(parsed.data.refamId !== undefined ? { refamId: parsed.data.refamId } : {}),
      version: { increment: 1 },
    },
  });
  res.json(friend);
});

router.get("/refams", authMiddleware, requirePerm("viewHistory"), async (req, res) => {
  const u = user(req);
  const scope = await refamScopeIds(u);
  const refams = await prisma.refam.findMany({
    where: scope === null ? undefined : { id: { in: scope } },
    include: {
      friends: { select: { id: true, name: true }, orderBy: { name: "asc" } },
      _count: { select: { friends: true } },
    },
    orderBy: { name: "asc" },
  });
  res.json(
    refams.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      leaderName: r.leaderName,
      helpers: r.helpers,
      location: r.location,
      active: r.active,
      leaderUserId: r.leaderUserId,
      friends: r.friends,
      friendCount: r._count.friends,
      version: r.version,
    }))
  );
});

router.post("/refams", authMiddleware, requirePerm("createRefam"), async (req, res) => {
  const parsed = refamSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const u = user(req);
  const leaderUserId =
    u.role === "LIDER_REFAM" ? u.id : parsed.data.leaderUserId ?? null;

  const refam = await prisma.$transaction(async (tx) => {
    const created = await tx.refam.create({
      data: {
        name: parsed.data.name.trim(),
        code: parsed.data.code || "",
        leaderName: parsed.data.leaderName.trim(),
        helpers: parsed.data.helpers || "",
        location: parsed.data.location || "",
        active: parsed.data.active ?? true,
        leaderUserId,
      },
    });
    if (parsed.data.friendIds?.length) {
      await tx.friend.updateMany({
        where: { id: { in: parsed.data.friendIds } },
        data: { refamId: created.id },
      });
    }
    return created;
  });
  res.status(201).json(refam);
});

router.patch("/refams/:id", authMiddleware, requirePerm("createRefam"), async (req, res) => {
  const parsed = refamSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const u = user(req);
  const existing = await prisma.refam.findUnique({ where: { id: req.params.id } });
  if (!existing) return res.status(404).json({ error: "No encontrado" });
  if (u.role === "LIDER_REFAM" && existing.leaderUserId !== u.id) {
    return res.status(403).json({ error: "Solo tu REFAM" });
  }
  const refam = await prisma.$transaction(async (tx) => {
    const updated = await tx.refam.update({
      where: { id: req.params.id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
        ...(parsed.data.code !== undefined ? { code: parsed.data.code } : {}),
        ...(parsed.data.leaderName !== undefined
          ? { leaderName: parsed.data.leaderName.trim() }
          : {}),
        ...(parsed.data.helpers !== undefined ? { helpers: parsed.data.helpers } : {}),
        ...(parsed.data.location !== undefined ? { location: parsed.data.location } : {}),
        ...(parsed.data.active !== undefined ? { active: parsed.data.active } : {}),
        ...(u.role === "ADMIN" && parsed.data.leaderUserId !== undefined
          ? { leaderUserId: parsed.data.leaderUserId }
          : {}),
        version: { increment: 1 },
      },
    });
    if (parsed.data.friendIds) {
      await tx.friend.updateMany({
        where: { refamId: updated.id, id: { notIn: parsed.data.friendIds } },
        data: { refamId: null },
      });
      await tx.friend.updateMany({
        where: { id: { in: parsed.data.friendIds } },
        data: { refamId: updated.id },
      });
    }
    return updated;
  });
  res.json(refam);
});

router.post("/visits", authMiddleware, requirePerm("registerVisit"), async (req, res) => {
  const parsed = visitSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });
  const cult = await prisma.cult.findUnique({ where: { id: parsed.data.cultId } });
  const friend = await prisma.friend.findUnique({ where: { id: parsed.data.friendId } });
  if (!cult || !friend) return res.status(400).json({ error: "Culto o amigo inválido" });
  try {
    const visit = await prisma.visit.create({
      data: { cultId: parsed.data.cultId, friendId: parsed.data.friendId },
    });
    res.status(201).json(visit);
  } catch {
    res.status(409).json({ error: "Ya registrado en este culto" });
  }
});

router.get("/visits", authMiddleware, requirePerm("viewHistory"), async (req, res) => {
  const u = user(req);
  const scope = await refamScopeIds(u);
  const visits = await prisma.visit.findMany({
    where:
      scope === null
        ? undefined
        : { friend: { refamId: { in: scope } } },
    include: {
      friend: { select: { id: true, name: true } },
      cult: { select: { id: true, date: true, type: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json(visits);
});

router.get("/users", authMiddleware, requirePerm("manageUsers"), async (_req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, username: true, name: true, role: true, createdAt: true },
    orderBy: { name: "asc" },
  });
  res.json(users);
});

router.post("/users", authMiddleware, requirePerm("manageUsers"), async (req, res) => {
  const { username, password, name, role } = req.body || {};
  if (!username || !password || !name || !ROLES.includes(role)) {
    return res.status(400).json({ error: "Datos inválidos" });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: "Contraseña mínimo 8 caracteres" });
  }
  try {
    const created = await prisma.user.create({
      data: {
        username: String(username).trim(),
        name: String(name).trim(),
        role,
        passwordHash: await bcrypt.hash(String(password), 10),
      },
      select: { id: true, username: true, name: true, role: true },
    });
    res.status(201).json(created);
  } catch {
    res.status(409).json({ error: "Usuario ya existe" });
  }
});

router.get("/records", authMiddleware, async (req, res) => {
  const u = user(req);
  const scope = await refamScopeIds(u);
  const [cults, friends, refams, visits] = await Promise.all([
    can(u.role, "viewHistory")
      ? prisma.cult.findMany()
      : Promise.resolve([]),
    prisma.friend.findMany({
      where: scope === null ? undefined : { refamId: { in: scope } },
    }),
    prisma.refam.findMany({
      where: scope === null ? undefined : { id: { in: scope } },
      include: { friends: { select: { id: true } } },
    }),
    prisma.visit.findMany({
      where:
        scope === null
          ? undefined
          : { friend: { refamId: { in: scope } } },
    }),
  ]);

  res.json({
    cults: cults.map((c) => serializeCult(c)),
    friends: friends.map((f) => ({
      id: f.id,
      name: f.name,
      phone: f.phone,
      notes: f.notes,
      refamId: f.refamId,
      version: f.version,
    })),
    refams: refams.map((r) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      leaderName: r.leaderName,
      helpers: r.helpers,
      location: r.location,
      active: r.active,
      leaderUserId: r.leaderUserId,
      friendIds: r.friends.map((f) => f.id),
      version: r.version,
    })),
    visits: visits.map((v) => ({
      id: v.id,
      cultId: v.cultId,
      friendId: v.friendId,
      version: v.version,
    })),
  });
});

router.post("/sync", authMiddleware, async (req, res) => {
  const u = user(req);
  const parsed = syncRequestSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Datos inválidos" });

  const accepted: string[] = [];
  const conflicts: { op: string; reason: string }[] = [];

  for (const op of parsed.data.operations) {
    try {
      const already = await prisma.syncOperation.findUnique({ where: { id: op.op } });
      if (already) {
        accepted.push(op.op);
        continue;
      }

      if (op.entity === "cult") {
        if (!can(u.role, "registerCult")) throw new Error("Sin permiso");
        const data = cultSchema.parse(op.data);
        const existing = await prisma.cult.findUnique({ where: { id: op.id } });
        if ((existing?.version ?? 0) !== op.version) throw new Error("Conflicto de versión");
        if (op.action === "delete" && existing) {
          await prisma.cult.delete({ where: { id: op.id } });
        } else {
          await prisma.cult.upsert({
            where: { id: op.id },
            create: {
              id: op.id,
              date: data.date,
              type: data.type,
              note: data.note || "",
              ...data.counts,
              version: op.version + 1,
            },
            update: {
              date: data.date,
              type: data.type,
              note: data.note || "",
              ...data.counts,
              version: op.version + 1,
            },
          });
        }
      }

      if (op.entity === "friend") {
        if (!can(u.role, "registerFriend")) throw new Error("Sin permiso");
        const data = friendSchema.parse(op.data);
        const existing = await prisma.friend.findUnique({ where: { id: op.id } });
        if ((existing?.version ?? 0) !== op.version) throw new Error("Conflicto de versión");
        if (u.role === "LIDER_REFAM") {
          const scope = await refamScopeIds(u);
          const targetRefam = data.refamId ?? existing?.refamId ?? scope?.[0] ?? null;
          if (!targetRefam || !scope?.includes(targetRefam)) {
            throw new Error("Solo tu REFAM");
          }
          data.refamId = targetRefam;
        }
        if (op.action === "delete" && existing) {
          await prisma.friend.delete({ where: { id: op.id } });
        } else {
          await prisma.friend.upsert({
            where: { id: op.id },
            create: {
              id: op.id,
              name: data.name.trim(),
              phone: data.phone || "",
              notes: data.notes || "",
              refamId: data.refamId ?? null,
              version: op.version + 1,
            },
            update: {
              name: data.name.trim(),
              phone: data.phone || "",
              notes: data.notes || "",
              refamId: data.refamId ?? null,
              version: op.version + 1,
            },
          });
        }
      }

      if (op.entity === "refam") {
        if (!can(u.role, "createRefam")) throw new Error("Sin permiso");
        const data = refamSchema.parse(op.data);
        const existing = await prisma.refam.findUnique({ where: { id: op.id } });
        if ((existing?.version ?? 0) !== op.version) throw new Error("Conflicto de versión");
        if (u.role === "LIDER_REFAM" && existing && existing.leaderUserId !== u.id) {
          throw new Error("Solo tu REFAM");
        }
        const leaderUserId =
          u.role === "LIDER_REFAM" ? u.id : data.leaderUserId ?? existing?.leaderUserId ?? null;
        if (op.action === "delete" && existing && u.role === "ADMIN") {
          await prisma.refam.delete({ where: { id: op.id } });
        } else {
          await prisma.refam.upsert({
            where: { id: op.id },
            create: {
              id: op.id,
              name: data.name.trim(),
              code: data.code || "",
              leaderName: data.leaderName.trim(),
              helpers: data.helpers || "",
              location: data.location || "",
              active: data.active ?? true,
              leaderUserId,
              version: op.version + 1,
            },
            update: {
              name: data.name.trim(),
              code: data.code || "",
              leaderName: data.leaderName.trim(),
              helpers: data.helpers || "",
              location: data.location || "",
              active: data.active ?? true,
              leaderUserId,
              version: op.version + 1,
            },
          });
          if (data.friendIds) {
            await prisma.friend.updateMany({
              where: { refamId: op.id, id: { notIn: data.friendIds } },
              data: { refamId: null },
            });
            await prisma.friend.updateMany({
              where: { id: { in: data.friendIds } },
              data: { refamId: op.id },
            });
          }
        }
      }

      if (op.entity === "visit") {
        if (!can(u.role, "registerVisit")) throw new Error("Sin permiso");
        const data = visitSchema.parse(op.data);
        const existing = await prisma.visit.findUnique({ where: { id: op.id } });
        if ((existing?.version ?? 0) !== op.version) throw new Error("Conflicto de versión");
        if (op.action === "delete" && existing) {
          await prisma.visit.delete({ where: { id: op.id } });
        } else {
          await prisma.visit.upsert({
            where: { id: op.id },
            create: {
              id: op.id,
              cultId: data.cultId,
              friendId: data.friendId,
              version: op.version + 1,
            },
            update: {
              cultId: data.cultId,
              friendId: data.friendId,
              version: op.version + 1,
            },
          });
        }
      }

      await prisma.syncOperation.create({ data: { id: op.op } });
      accepted.push(op.op);
    } catch (e) {
      conflicts.push({
        op: op.op,
        reason: e instanceof Error ? e.message : "Error de sincronización",
      });
    }
  }

  res.json({ accepted, conflicts });
});

export default router;
