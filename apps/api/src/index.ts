import express from "express";
import cors from "cors";
import routes from "./routes.js";

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.get("/health", (_req, res) => res.json({ ok: true, service: "ipuc-conecta-api" }));
app.use("/api", routes);

app.listen(PORT, () => {
  console.log(`IPUC Conecta API en http://localhost:${PORT}`);
});
