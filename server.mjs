/**
 * Entrada de producción para Hostinger (un solo puerto).
 * Sirve Next.js (panel) + API Express en /api y /health.
 */
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { parse } from "node:url";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import next from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
process.env.NODE_ENV = process.env.NODE_ENV || "production";

const apiDir = path.join(__dirname, "apps", "api");
const webDir = path.join(__dirname, "apps", "web");
// Prisma 6 resuelve las rutas SQLite relativas desde el directorio del schema,
// no desde apps/api. Conserva exactamente esa semántica también en producción.
const rawDb = process.env.DATABASE_URL || "file:./dev.db";
if (rawDb.startsWith("file:") && rawDb !== "file::memory:") {
  const sqlitePath = rawDb.slice(5);
  process.env.DATABASE_URL = `file:${path.resolve(apiDir, "prisma", sqlitePath)}`;
}

// El paquete compartido exporta fuentes TypeScript. Registra el loader antes
// de importar la API, incluso cuando Hostinger ejecuta `node server.mjs`.
const apiRequire = createRequire(path.join(apiDir, "package.json"));
const { register } = await import(pathToFileURL(apiRequire.resolve("tsx/esm/api")).href);
register();

const apiModulePath = pathToFileURL(path.join(apiDir, "dist", "app.js")).href;
const { createApiApp } = await import(apiModulePath);
const apiApp = createApiApp();

const nextApp = next({
  dev: false,
  dir: webDir,
});
const handle = nextApp.getRequestHandler();
await nextApp.prepare();

createServer((req, res) => {
  const parsedUrl = parse(req.url || "/", true);
  const pathname = parsedUrl.pathname || "/";

  if (pathname === "/health" || pathname.startsWith("/api")) {
    return apiApp(req, res);
  }

  return handle(req, res, parsedUrl);
}).listen(port, () => {
  console.log(`IPUC Conecta listo en puerto ${port}`);
});
