# IPUC Conecta

Sistema de gestión de **asistencias** y **REFAM** (Reuniones Familiares de Amistad) para la Iglesia Pentecostal Unida de Colombia.

## Arquitectura

| App | Tecnología | URL |
|-----|------------|-----|
| API | Express + Prisma + SQLite + JWT | http://localhost:4000 |
| Panel web | Next.js 15 | http://localhost:3000 |
| App móvil | Expo SDK 52 (React Native) | Expo Go |

Monorepo `pnpm`: `apps/api`, `apps/web`, `apps/mobile`, `packages/shared`.

## Arranque rápido

```bash
pnpm install
pnpm setup
pnpm dev
```

App móvil (otra terminal):

```bash
pnpm dev:mobile
```

- Web: http://localhost:3000/login
- API: http://localhost:4000/health
- Móvil: Expo Go (misma red Wi-Fi). La API usa el host de Metro (`apps/mobile/lib/config.ts`).

## Usuarios demo

Contraseña: `ipuc2026demo`

| Usuario | Rol |
|---------|-----|
| admin | Administrador |
| ujier | Ujier |
| lider | Líder REFAM (solo Semillas de fe) |
| consulta | Solo lectura |

## Matriz de permisos

| Funcionalidad | Admin | Ujier | Líder REFAM | Consulta |
|---------------|:-----:|:-----:|:-----------:|:--------:|
| Registrar cultos | si | si | - | - |
| Registrar amigos | si | si | si | - |
| Asistencia nominal | si | si | - | - |
| Crear REFAM | si | - | si | - |
| Estadísticas / historial | si | si | si | si |
| Gestionar usuarios | si | - | - | - |

## Funcionalidades

- Contadores táctiles por demografía
- Base única de amigos compartida con REFAM
- Dashboard admin (resumen, cultos, amigos, REFAM, reportes, usuarios)
- Offline-first: cola local + reintentos al recuperar conexión / cada 30s

## Paleta

Azul profundo `#172554` · Principal `#2563EB` · Secundario `#60A5FA` · Suave `#DBEAFE` · Fondo `#F1F5F9`
