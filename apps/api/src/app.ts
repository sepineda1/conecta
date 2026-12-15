import express from "express";
import cors from "cors";
import routes from "./routes.js";

export function createApiApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "2mb" }));
  app.get("/health", (_req, res) =>
    res.json({ ok: true, service: "ipuc-conecta-api" })
  );
  app.use("/api", routes);
  return app;
}
