import "dotenv/config";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import prisma from "./prisma/prisma.js";
import { startHexTracking } from "./services/hex.js";
import { startBriefingScheduler } from "./services/aiResults.js";
import { swaggerUi, swaggerSpec } from "./swagger.js";
import gmailRoutes from "./routes/gmailRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import sidebarRoutes from "./modules/sidebar/sidebar.routes.js";

const app = express();
app.disable("x-powered-by");
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  });
  next();
});

app.use(cors({
  origin: process.env.REDIRECT_URI || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
}));
app.use(express.json({ limit: "24kb" }));
app.get("/healthz", (_req, res) => res.sendStatus(200));
app.get("/readyz", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.sendStatus(200);
  } catch {
    res.sendStatus(503);
  }
});

app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
}, gmailRoutes, aiRoutes, analyticsRoutes, sidebarRoutes);
app.use("/api", (_req, res) => res.status(404).json({ error: "API route not found." }));
if (process.env.NODE_ENV !== "production") app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

const site = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
if (existsSync(site)) {
  app.use("/assets", express.static(site + "assets", { maxAge: "1y", immutable: true }));
  app.use(express.static(site));
  app.get("/{*path}", (_req, res) => res.sendFile(site + "index.html"));
}

if (process.env.RUN_AI_WORKER !== "false") {
  startBriefingScheduler();
  startHexTracking();
}
const server = app.listen(Number(process.env.PORT || 5000), process.env.HOST || "127.0.0.1", () => {
  console.log("MailLens is listening", server.address());
});
process.once("SIGTERM", () => server.close(() => void prisma.$disconnect()));
