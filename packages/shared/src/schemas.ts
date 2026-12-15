import { z } from "zod";

export const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const cultSchema = z.object({
  id: z.string().uuid().optional(),
  date: z.string().min(1),
  type: z.string().min(1),
  note: z.string().optional().default(""),
  counts: z.object({
    caballeros: z.number().int().min(0).max(100000),
    damas: z.number().int().min(0).max(100000),
    jovenes: z.number().int().min(0).max(100000),
    adolescentes: z.number().int().min(0).max(100000),
    ninos: z.number().int().min(0).max(100000),
    amigos: z.number().int().min(0).max(100000),
  }),
  version: z.number().int().min(0).optional(),
});

export const friendSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  phone: z.string().optional().default(""),
  notes: z.string().optional().default(""),
  refamId: z.string().uuid().nullable().optional(),
  version: z.number().int().min(0).optional(),
});

export const refamSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1),
  code: z.string().optional().default(""),
  leaderName: z.string().min(1),
  helpers: z.string().optional().default(""),
  location: z.string().optional().default(""),
  active: z.boolean().optional().default(true),
  leaderUserId: z.string().uuid().nullable().optional(),
  friendIds: z.array(z.string().uuid()).optional().default([]),
  version: z.number().int().min(0).optional(),
});

export const visitSchema = z.object({
  id: z.string().uuid().optional(),
  cultId: z.string().uuid(),
  friendId: z.string().uuid(),
  version: z.number().int().min(0).optional(),
});

export const syncOpSchema = z.object({
  op: z.string().uuid(),
  entity: z.enum(["cult", "friend", "refam", "visit"]),
  action: z.enum(["upsert", "delete"]),
  id: z.string().uuid(),
  data: z.record(z.unknown()),
  version: z.number().int().min(0),
});

export const syncRequestSchema = z.object({
  operations: z.array(syncOpSchema).max(500),
});
