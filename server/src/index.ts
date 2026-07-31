import cors from "cors";
import express from "express";
import { fileURLToPath } from "node:url";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestId } from "./middleware/requestId.js";
import { requestLogger, logger } from "./logger.js";
import { flagsRouter } from "./routes/flags.js";
import { servicesRouter } from "./routes/services.js";
import { store } from "./store.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());
  app.use(requestId);
  app.use(requestLogger);

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", uptimeSeconds: Math.round(process.uptime()) });
  });

  app.use("/api/services", servicesRouter);
  app.use("/api/flags", flagsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: { message: "not found" } });
  });

  app.use(errorHandler);

  return app;
}

// Only boot the HTTP server when this file is run directly, not when it's
// imported (e.g. by tests importing createApp). Checking the entry point
// rather than NODE_ENV avoids relying on env vars being set before this
// module's top-level code runs, which ESM import hoisting can undermine.
const isMainModule = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];

if (isMainModule) {
  const app = createApp();
  const port = Number(process.env.PORT ?? 4000);

  // Keep the dashboard feeling alive without needing real health checks wired up.
  setInterval(() => store.refreshServiceStatuses(), 10_000);

  app.listen(port, () => {
    logger.info("server started", { port });
  });
}
