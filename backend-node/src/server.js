import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { connectDb } from "./db.js";
import { registerAuthRoutes } from "./auth.js";
import { registerAppRoutes } from "./routes.js";

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

registerAuthRoutes(app);
registerAppRoutes(app);

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
});

connectDb()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`Node API running on port ${config.port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
