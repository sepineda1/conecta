/**
 * Entrada de producción para Hostinger (un solo puerto).
 * Sirve Next.js (panel) + API Express en /api y /health.
 */
import { createServer } from "node:http";
import { parse } from "node:url";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import next from "next";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
process.env.NODE_ENV = process.env.NODE_ENV || "production";

const apiDir = path.join(__dirname, "apps", "api");
const webDir = path.join(__dirname, "apps", "web");
const dbPath = path.join(apiDir, "prisma", "dev.db");

// Normaliza SQLite relativo (Hostinger suele poner file:./prisma/dev.db)
const rawDb = process.env.DATABASE_URL || "";
if (!rawDb || rawDb.startsWith("file:./") || rawDb.startsWith("file:prisma")) {
  process.env.DATABASE_URL = `file:${dbPath}`;
}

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
