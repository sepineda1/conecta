import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.visit.deleteMany();
  await prisma.friend.deleteMany();
  await prisma.cult.deleteMany();
  await prisma.refam.deleteMany();
  await prisma.syncOperation.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("ipuc2026demo", 10);

  const admin = await prisma.user.create({
    data: {
      username: "admin",
      name: "Administrador IPUC",
      role: "ADMIN",
      passwordHash,
    },
  });
  await prisma.user.create({
    data: {
      username: "ujier",
      name: "Hermano Ujier",
      role: "UJIER",
      passwordHash,
    },
  });
  const lider = await prisma.user.create({
    data: {
      username: "lider",
      name: "David Rodríguez",
      role: "LIDER_REFAM",
      passwordHash,
    },
  });
  await prisma.user.create({
    data: {
      username: "consulta",
      name: "Consulta",
      role: "CONSULTA",
      passwordHash,
    },
  });

  const refam1 = await prisma.refam.create({
    data: {
      name: "Semillas de fe",
      code: "REFAM 001",
      leaderName: "David Rodríguez",
      helpers: "María Gómez y Juan Martínez",
      location: "Casa de David",
      active: true,
      leaderUserId: lider.id,
    },
  });
  const refam2 = await prisma.refam.create({
    data: {
      name: "Luz en el hogar",
      code: "REFAM 002",
      leaderName: "Ana Pérez",
      helpers: "Carlos Ruiz",
      location: "Barrio Centro",
      active: true,
    },
  });

  const friendNames = [
    ["Sebastián Pineda", refam1.id],
    ["Laura Martínez", refam1.id],
    ["Carlos Ramírez", refam1.id],
    ["María Gómez", refam1.id],
    ["Juan Martínez", refam1.id],
    ["Andrea López", refam1.id],
    ["Pedro Sánchez", refam2.id],
    ["Sofía Díaz", refam2.id],
    ["Luis Torres", null],
    ["Camila Rojas", null],
  ] as const;

  const friends = [];
  for (const [name, refamId] of friendNames) {
    friends.push(
      await prisma.friend.create({
        data: { name, refamId, phone: "" },
      })
    );
  }

  const cultTypes = [
    "Escuela dominical",
    "Culto de oración",
    "Culto evangelístico",
    "Culto de jóvenes",
  ];
  const now = new Date();
  const cults = [];
  for (let i = 0; i < 16; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() - i * 3);
    const date = d.toISOString().slice(0, 10);
    const base = 60 + (i % 5) * 12;
    cults.push(
      await prisma.cult.create({
        data: {
          date,
          type: cultTypes[i % cultTypes.length],
          note: i === 0 ? "Datos de demostración" : "",
          caballeros: 20 + (i % 7),
          damas: 24 + (i % 6),
          jovenes: 14 + (i % 5),
          adolescentes: 8 + (i % 4),
          ninos: 10 + (i % 3),
          amigos: 6 + (i % 4),
        },
      })
    );
  }

  // Boost recent week totals closer to mockup numbers
  await prisma.cult.update({
    where: { id: cults[0].id },
    data: {
      caballeros: 82,
      damas: 96,
      jovenes: 64,
      adolescentes: 32,
      ninos: 46,
      amigos: 28,
      type: "Escuela dominical",
    },
  });

  for (let i = 0; i < 8; i++) {
    await prisma.visit.create({
      data: {
        cultId: cults[i % 3].id,
        friendId: friends[i % friends.length].id,
      },
    });
  }

  console.log("Seed OK");
  console.log("Usuarios demo (contraseña: ipuc2026demo):");
  console.log("  admin / ujier / lider / consulta");
  console.log(`Admin id: ${admin.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
