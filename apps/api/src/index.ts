import { createApiApp } from "./app.js";

const app = createApiApp();
const PORT = Number(process.env.PORT || 4000);

app.listen(PORT, () => {
  console.log(`IPUC Conecta API en http://localhost:${PORT}`);
});
